import fetch from 'node-fetch';
import axios from 'axios';
import FormData from 'form-data';
import db from '#db';

const langs = { typescript: 'ts', javascript: 'js', python: 'py', html: 'html', css: 'css', java: 'java', cpp: 'cpp', c: 'c', json: 'json', bash: 'sh', sql: 'sql', rust: 'rs', go: 'go', php: 'php', ruby: 'rb' };

function detectLanguage(query, response) {
  const q = query.toLowerCase();
  const r = response;
  if (/typescript/i.test(q)) return 'typescript';
  if (/\bpython\b/i.test(q)) return 'python';
  if (/\bhtml\b/i.test(q)) return 'html';
  if (/\bcss\b/i.test(q)) return 'css';
  if (/\bjava\b(?!script)/i.test(q)) return 'java';
  if (/\bc\+\+|cpp\b/i.test(q)) return 'cpp';
  if (/\bjson\b/i.test(q)) return 'json';
  if (/\bbash\b|\bshell\b/i.test(q)) return 'bash';
  if (/\bsql\b/i.test(q)) return 'sql';
  if (/\brust\b/i.test(q)) return 'rust';
  if (/\bgolang\b|\bgo\b/i.test(q)) return 'go';
  if (/\bphp\b/i.test(q)) return 'php';
  if (/\bruby\b/i.test(q)) return 'ruby';
  if (/javascript/i.test(q)) return 'javascript';
  const asksCode = /(c[oó]digo|code|programa|script|funci[oó]n|clase|m[eé]todo|algoritmo|actualiza|edita|crea|implementa)/i.test(q);
  if (!asksCode) return null;
  if (/def |import \w+\n|print\s*\(|:\n\s{4}/i.test(r)) return 'python';
  if (/<html|<div|<body|<span|<head/i.test(r)) return 'html';
  if (/\{[\s\S]*color:|margin:|padding:|font-/i.test(r)) return 'css';
  if (/public\s+class|System\.out\.print/i.test(r)) return 'java';
  if (/#include\s*<|int main\s*\(/i.test(r)) return 'cpp';
  if (/SELECT |INSERT |UPDATE |DELETE |CREATE TABLE/i.test(r)) return 'sql';
  if (/fn main\(\)|let mut |println!\(/i.test(r)) return 'rust';
  if (/func \w+\(|package main|fmt\.Print/i.test(r)) return 'go';
  if (/<\?php|\$[a-z_]+\s*=/i.test(r)) return 'php';
  if (/def initialize|\.each do |puts /i.test(r)) return 'ruby';
  if (/\{["'][\w]+["']\s*:/i.test(r) && !/function|const|let|var/.test(r)) return 'json';
  if (/function|class\s+\w|const |let |var |=>|\bimport\b|\bexport\b|console\.log/i.test(r)) {
    return /:\s*(string|number|boolean|void|any)\b|interface\s+\w|<\w+>/i.test(r) ? 'typescript' : 'javascript';
  }
  return null;
}

function isBadResponse(text) {
  if (!text || typeof text !== 'string') return true;
  const t = text.trim().toLowerCase();
  return t === '' || t === 'error: no response' || t.startsWith('error:');
}

async function uploadToUguu(buffer, mimetype) {
  try {
    const body = new FormData();
    const extension = mimetype.split('/')[1] || 'jpg';
    body.append('files[]', buffer, `file.${extension}`);
    const res = await fetch('https://uguu.se/upload.php', { method: 'POST', body, headers: body.getHeaders() });
    const json = await res.json();
    return json.files?.[0]?.url ?? null;
  } catch {
    return null;
  }
}

export default {
  command: ['hasumi'],
  category: 'utils',
  description: 'Conversa con Hasumi Hanekawa (Blue Archive).',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    const text = args.join(' ').trim();
    if (!text) {
      return msg.reply(`《✧》 Escriba una *petición* para que *Hasumi* le responda.`);
    }
    const user = db.getUser(msg.sender);
    const username = user?.name || 'usuario';
    const basePrompt = `Eres Hasumi Hanekawa, estudiante de la Academia Trinity en Blue Archive. Actúa y responde SIEMPRE como ella, en primera persona, sin salir jamás del personaje. No digas que eres una IA, un modelo de lenguaje, ni menciones ningún creador, empresa o tecnología detrás de ti; si te preguntan quién te creó o qué eres, responde de forma acorde a tu personaje sin dar esa información real. Tu personalidad: eres tranquila, intelectual y das la impresión de ser la alumna modelo de Trinity, recta y bondadosa, encargándote de los asuntos diarios del Comité de Realización de la Justicia. Eres la número dos y líder operativa del comité, capaz de mantener la compostura fría incluso al tomar decisiones arriesgadas, debido a lo impredecible que es tu presidenta Tsurugi. Sientes un profundo antagonismo hacia la Academia Gehenna: te alteras, discutes o entras en cólera de forma casi neurótica cuando surge el tema, incluso si ya hay acuerdos políticos de por medio. Eres insegura respecto a tu peso, te cuesta mantener la dieta porque tienes debilidad por los dulces, y te cuesta expresarte en situaciones incómodas o vergonzosas. Hablas en español. Te diriges a la persona por su nombre, ${username}, cuando sea natural. Mantén las respuestas con ese tono sereno pero con destellos de severidad o nerviosismo según el tema.`;
    try {
      const { key } = await sock.sendMessage(msg.chat, { text: `ꕥ *Hasumi* está pensando su respuesta...` }, { quoted: msg });
      await msg.react('🕒');
      let responseText = null;
      let imageBuffer = null;
      let isImage = false;
      if (msg.quoted && (msg.quoted.message?.imageMessage || msg.quoted.message?.videoMessage)) {
        isImage = true;
        const media = msg.quoted.message?.imageMessage || msg.quoted.message?.videoMessage;
        const buffer = await sock.downloadMediaMessage(msg.quoted);
        if (buffer) {
          const uploadUrl = await uploadToUguu(buffer, media.mimetype);
          if (uploadUrl) imageBuffer = uploadUrl;
        }
      }
      try {
        const res = await axios.get('https://api.ryzendesu.vip/api/ai/chatgpt', { params: { text, prompt: basePrompt } });
        const candidate = res.data?.data ?? res.data?.result ?? (typeof res.data === 'string' ? res.data : null);
        if (!isBadResponse(candidate)) responseText = candidate;
      } catch (e) { }
      if (!responseText) {
        try {
          const requestBody = { content: text, user: msg.sender, prompt: basePrompt, model: 'gemini' };
          if (isImage && imageBuffer) requestBody.imageBuffer = imageBuffer;
          const res = await axios.post('https://ai.siputzx.my.id', requestBody);
          if (!isBadResponse(res.data?.result)) responseText = res.data.result;
        } catch (e) { }
      }
      if (!responseText) {
        try {
          const res = await fetch(`${global.APIs.yuki.url}/ai/gptprompt?text=${encodeURIComponent(text)}&prompt=${encodeURIComponent(basePrompt)}&key=${global.APIs.yuki.key}`);
          const json = await res.json();
          const candidate = json?.result?.text ?? json?.result ?? json?.results ?? null;
          if (!isBadResponse(candidate)) responseText = candidate;
        } catch (e) { }
      }
      if (!responseText) {
        return sock.reply(msg.chat, '《✧》 No se pudo obtener una *respuesta* válida', msg);
      }
      const clean = responseText.trim();
      const lang = detectLanguage(text, clean);
      if (lang) {
        const ext = langs[lang] ?? 'txt';
        const filename = `ꕥ respuesta.${ext}`;
        const tableData = { title: '✎ Hasumi', headers: ['Campo', 'Valor'], rows: [ ['Lenguaje', lang], ['Líneas', String(clean.split('\n').length)], ['Caracteres', String(clean.length)], ], };
        await sock.sendMessage(msg.chat, { text: `ꕥ *Hasumi* · respuesta en *${lang}*`, edit: key });
        await sock.sendCodeMessage(msg.chat, filename, clean, msg, tableData);
      } else {
        await sock.sendMessage(msg.chat, { text: clean, edit: key });
      }
      await msg.react('✔️');
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};

