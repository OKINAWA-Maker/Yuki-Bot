import fetch from 'node-fetch';
import axios from 'axios';
import db from '#db';

const TTL = 20 * 60 * 1000;
const MAX_MSGS = 10;
const MAX_USERS = 100;
const GREET = '¡Holaaa! ¿En qué te puedo ayudar? Puedes citar este mensaje sin prefijo durante 20 minutos, o llamarme con mi comando.';
const GREETING = /^(h?o+la+|holi+|hey+|buenas|buen[oa]s (d[ií]as|tardes|noches)|hi|hello)\W*$/i;

const history = new Map();
const live = new Map();
const hooked = new WeakSet();
let lastPrefix = '.';

const isBad = t => !t || typeof t !== 'string' || !t.trim() || t.trim().toLowerCase().startsWith('error');
const whoIs = m => String(m?.key?.participant || m?.key?.remoteJid || m?.sender || '').split(':')[0].split('@')[0];
const react = (m, e) => Promise.resolve().then(() => m.react(e)).catch(() => {});

function remember(id, role, text) {
  const h = history.get(id) || [];
  h.push({ r: role, t: text.slice(0, 500) });
  while (h.length > MAX_MSGS) h.shift();
  history.delete(id);
  history.set(id, h);
  while (history.size > MAX_USERS) history.delete(history.keys().next().value);
}

function track(id) {
  const now = Date.now();
  live.set(id, now);
  for (const [k, t] of live) if (now - t > TTL) live.delete(k);
}

function transcript(id) {
  let s = (history.get(id) || []).map(x => `${x.r === 'u' ? 'Usuario' : 'Hasumi'}: ${x.t}`).join('\n');
  if (s.length > 3000) s = s.slice(-3000);
  return s + '\nHasumi:';
}

const promptFor = name => `Eres Hasumi, la asistente virtual de este bot de WhatsApp. Eres dulce, amable y cercana, pero sin exagerar ni actuar como un personaje de rol: habla natural, como una amiga simpática. Responde siempre en español, de forma breve y clara (máximo 3 párrafos cortos). Puedes usar algún emoji de vez en cuando, sin abusar. ${name ? `Estás hablando con ${name}; usa su nombre solo a veces.` : ''} Si te preguntan quién eres, di que eres Hasumi, la asistente del bot. Nunca menciones Gemini, Google, OpenAI ni que eres un modelo de lenguaje.`;

async function askAI(id, name) {
  const prompt = promptFor(name);
  const text = transcript(id);
  const attempt = async fn => {
    try { const r = await fn(); return isBad(r) ? null : String(r).trim(); } catch { return null; }
  };
  let out = await attempt(async () => {
    const { data } = await axios.get('https://api.alyacore.xyz/ai/chatgpt', { params: { text: `${prompt}\n\n${text}`, key: 'Duarte-zz12' }, timeout: 60000 });
    return data?.status ? data.result : null;
  });
  if (!out) out = await attempt(async () => {
    const r = await axios.post('https://ai.siputzx.my.id', { content: text, user: id, prompt, model: 'gemini' });
    return r.data?.result;
  });
  if (!out) out = await attempt(async () => {
    const r = await fetch(`${global.APIs.yuki.url}/ai/gptprompt?text=${encodeURIComponent(text)}&prompt=${encodeURIComponent(prompt)}&key=${global.APIs.yuki.key}`);
    const j = await r.json();
    return j?.result?.text ?? j?.result ?? j?.results ?? null;
  });
  if (!out) out = await attempt(async () => {
    const r = await fetch(`${global.APIs.delirius.url}/ia/gptprompt?text=${encodeURIComponent(text)}&prompt=${encodeURIComponent(prompt)}`);
    const j = await r.json();
    return j?.status ? j?.data : null;
  });
  return out;
}

async function answer(sock, chat, quoted, id, name, text) {
  let reply;
  if (!text || GREETING.test(text)) {
    reply = GREET;
  } else {
    remember(id, 'u', text);
    reply = await askAI(id, name);
    if (!reply) {
      history.get(id)?.pop();
      return sock.sendMessage(chat, { text: '《✧》 No se pudo obtener una *respuesta* válida, intenta de nuevo.' }, { quoted });
    }
    reply = reply.slice(0, 1800);
    remember(id, 'h', reply);
  }
  const sent = await sock.sendMessage(chat, { text: reply }, { quoted });
  if (sent?.key?.id) track(sent.key.id);
  return sent;
}

function hook(sock) {
  if (!sock?.ev || hooked.has(sock)) return;
  hooked.add(sock);
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const m of messages) {
      try {
        if (!m?.message || m.key.fromMe) continue;
        const ctx = m.message.extendedTextMessage?.contextInfo;
        const t0 = live.get(ctx?.stanzaId);
        if (!t0 || Date.now() - t0 > TTL) continue;
        const text = (m.message.conversation || m.message.extendedTextMessage?.text || '').trim();
        if (!text || text.startsWith(lastPrefix) || /^[.!#\/]/.test(text)) continue;
        const chat = m.key.remoteJid;
        if (sock.sendPresenceUpdate) sock.sendPresenceUpdate('composing', chat).catch(() => {});
        await answer(sock, chat, m, whoIs(m), m.pushName || '', text);
      } catch {}
    }
  });
}

export default {
  command: ['hasumi'],
  category: 'utils',
  description: 'Conversa con Hasumi, la asistente del bot.',
  run: async ({ msg, sock, args, usedPrefix }) => {
    if (usedPrefix) lastPrefix = usedPrefix;
    hook(sock);
    const text = args.join(' ').trim();
    const id = whoIs(msg);
    if (/^(reset|reiniciar|olvidar|borrar)$/i.test(text)) {
      history.delete(id);
      return msg.reply('《✧》 Listo, ya olvidé nuestra conversación.');
    }
    const name = db.getUser(msg.sender)?.name || msg.pushName || '';
    try {
      await react(msg, '🕒');
      await answer(sock, msg.chat, msg, id, name, text);
      await react(msg, '✔️');
    } catch (e) {
      await msg.reply(`《✧》 Ocurrió un error: *${e.message}*`);
    }
  },
};
