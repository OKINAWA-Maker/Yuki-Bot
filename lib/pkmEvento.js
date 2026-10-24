import Jimp from 'jimp';
import db from '#db';
import { getPokemon, getUserData, save, card, imageOf, norm, MAX_ID } from './pokemon.js';

const G = globalThis;
const eventos = (G.__pkmEventos ||= new Map());
const seen = (G.__pkmEventoSeen ||= new Set());
const iniciando = new Set();

const CHANCE = 0.1;
const TIEMPO = 60 * 1000;
const BORRAR_DESPUES = 60 * 1000;
const PREMIO_MIN = 100000;
const PREMIO_MAX = 300000;
const PERDIDA = 50000;
const FAMOSOS = [25, 6, 150, 149, 94, 133, 448, 143, 658, 384];

const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];
const moneda = (sock) => db.getSettings(sock.user.id.split(':')[0] + '@s.whatsapp.net')?.currency || 'coins';

function unwrap(message) {
  let m = message;
  while (m && (m.ephemeralMessage || m.viewOnceMessage || m.viewOnceMessageV2)) {
    m = (m.ephemeralMessage || m.viewOnceMessage || m.viewOnceMessageV2).message;
  }
  return m;
}

function jidOf(m) {
  let jid = String(m.key.participant || '');
  if (jid.endsWith('@lid') && String(m.key.participantAlt || '').endsWith('@s.whatsapp.net')) jid = m.key.participantAlt;
  return jid.replace(/:\d+@/, '@');
}

async function silueta(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Imagen ${res.status}`);
  const img = await Jimp.read(Buffer.from(await res.arrayBuffer()));
  img.scan(0, 0, img.bitmap.width, img.bitmap.height, function (x, y, idx) {
    this.bitmap.data[idx] = 0;
    this.bitmap.data[idx + 1] = 0;
    this.bitmap.data[idx + 2] = 0;
  });
  img.pixelate(Math.max(6, Math.round(img.bitmap.width / 26)));
  const bg = new Jimp(img.bitmap.width, img.bitmap.height, 0xf5f5f5ff);
  bg.composite(img, 0, 0);
  return bg.quality(85).getBufferAsync(Jimp.MIME_JPEG);
}

// Manda un mensaje y guarda su clave para borrarlo después
async function mandar(ev, content, opts) {
  const sent = await ev.sock.sendMessage(ev.chat, content, opts);
  if (sent?.key) ev.keys.push(sent.key);
  return sent;
}

async function enviar(ev, p, shiny, title, cuerpo, mentions = []) {
  const caption = card(p, { title, shiny, level: 1 }) + `\n\n${cuerpo}`;
  try {
    await mandar(ev, { image: { url: imageOf(p, shiny) }, caption, mentions });
  } catch {
    await mandar(ev, { text: caption, mentions });
  }
}

// Borra todos los mensajes del bot de este evento 1 minuto después
function borrarLuego(ev) {
  const { sock, chat } = ev;
  const keys = [...ev.keys];
  setTimeout(async () => {
    for (const key of keys) {
      try { await sock.sendMessage(chat, { delete: key }); } catch {}
      await new Promise((r) => setTimeout(r, 400));
    }
  }, BORRAR_DESPUES);
}

export const eventoActivo = (chat) => eventos.has(chat) || iniciando.has(chat);

export async function tryStartEvento({ sock, msg, chat }) {
  if (eventoActivo(chat)) return false;
  const forzado = G.__pkmEventoForzado === true;
  if (!forzado && Math.random() >= CHANCE) return false;
  G.__pkmEventoForzado = false;
  iniciando.add(chat);
  try {
    let p = null;
    for (let i = 0; i < 5 && !p; i++) {
      const c = await getPokemon(Math.floor(Math.random() * MAX_ID) + 1);
      if (c.image) p = c;
    }
    if (!p) throw new Error('Sin Pokémon con imagen');
    const buf = await silueta(p.image);
    const caption = ` ⿻ ㅤ ✿ ㅤ *¡EVENTO POKÉMON!* ㅤ 性\n\n${forzado ? 'Un *owner* generó un evento.' : '¡Ha aparecido un evento sorpresa!'}\n\n❀ *¿Quién es este Pokémon?*\n> Cita este mensaje y escribe el nombre del Pokémon.\n> Puede participar *cualquiera*, pero cada persona tiene *una sola oportunidad*.\n> Si fallas, pierdes *¥${PERDIDA.toLocaleString()}*.\n> El evento caduca en *1 minuto*.`;
    const ev = { p, sock, chat, ids: [], keys: [], jugadores: new Set(), terminado: false, timer: null };
    const sent = await mandar(ev, { image: buf, caption }, { quoted: msg });
    ev.ids = [sent?.key?.id].filter(Boolean);
    ev.timer = setTimeout(async () => {
      if (eventos.get(chat) !== ev || ev.terminado) return;
      ev.terminado = true;
      eventos.delete(chat);
      try { await mandar(ev, { text: `⏰ *Se acabó el tiempo.* Nadie lo adivinó. Era *${p.name}*.` }); } catch {}
      borrarLuego(ev);
    }, TIEMPO);
    eventos.set(chat, ev);
    return true;
  } catch (e) {
    console.error('Error evento pokémon:', e.message);
    if (forzado) G.__pkmEventoForzado = true;
    return false;
  } finally {
    iniciando.delete(chat);
  }
}

export async function onEventoMessage(sock, m, chat) {
  const ev = eventos.get(chat);
  if (!ev || ev.terminado || !m?.message || m.key?.fromMe) return;
  const body = unwrap(m.message);
  const texto = String(body?.conversation || body?.extendedTextMessage?.text || '').trim();
  const qid = body?.extendedTextMessage?.contextInfo?.stanzaId;
  if (!texto || !qid || !ev.ids.includes(qid)) return;
  if (seen.has(m.key.id)) return;
  seen.add(m.key.id);
  if (seen.size > 500) seen.delete(seen.values().next().value);
  const sender = jidOf(m);
  if (!sender) return;
  if (ev.jugadores.has(sender)) {
    await mandar(ev, { text: `ꕥ *${nameOf(sender)}*, ya usaste tu oportunidad en este evento.`, mentions: [sender] }, { quoted: m });
    return;
  }
  ev.jugadores.add(sender);
  const { p } = ev;
  const cur = moneda(sock);
  const coins = db.getChatUser(chat, sender)?.coins || 0;
  const ok = [p.name, p.enName].filter(Boolean).some((n) => norm(n) === norm(texto));
  if (!ok) {
    const perdido = Math.min(coins, PERDIDA);
    db.setChatUser(chat, sender, 'coins', coins - perdido);
    await mandar(ev, { text: `❌ *${nameOf(sender)}* falló y perdió *¥${perdido.toLocaleString()} ${cur}*.`, mentions: [sender] }, { quoted: m });
    return;
  }
  if (ev.terminado) return;
  ev.terminado = true;
  clearTimeout(ev.timer);
  eventos.delete(chat);
  try {
    await premiar(ev, sender, coins, cur);
  } finally {
    borrarLuego(ev);
  }
}

async function premiar(ev, sender, coins, cur) {
  const { chat, p } = ev;
  if (Math.random() < 0.6) {
    const premio = PREMIO_MIN + Math.floor(Math.random() * ((PREMIO_MAX - PREMIO_MIN) / 5000 + 1)) * 5000;
    db.setChatUser(chat, sender, 'coins', coins + premio);
    return enviar(ev, p, false, '¡Era ese Pokémon!', `✅ *¡${nameOf(sender)} lo adivinó!*\n⛁ Premio » *¥${premio.toLocaleString()} ${cur}*`, [sender]);
  }
  try {
    let poke = p;
    let shiny = false;
    if (p.shinyImage && Math.random() < 0.5) shiny = true;
    else poke = await getPokemon(FAMOSOS[Math.floor(Math.random() * FAMOSOS.length)]);
    getUserData(sender).pokemon.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: poke.id, name: poke.name, level: 1, xp: 0, shiny, at: Date.now() });
    save();
    await enviar(ev, poke, shiny, '¡Premio del evento!', `✅ *¡${nameOf(sender)} lo adivinó!* Era *${p.name}*.\n🎁 Premio » *${shiny ? 'Shiny ' : ''}${poke.name}*`, [sender]);
  } catch {
    db.setChatUser(chat, sender, 'coins', coins + PREMIO_MIN);
    await enviar(ev, p, false, '¡Era ese Pokémon!', `✅ *¡${nameOf(sender)} lo adivinó!*\n⛁ Premio » *¥${PREMIO_MIN.toLocaleString()} ${cur}*`, [sender]);
  }
}
