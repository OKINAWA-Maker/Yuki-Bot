import fs from 'fs';
import path from 'path';

const FILE = path.join(process.cwd(), 'storage', 'timeouts.json');
const MIN_MS = 1000;
const MAX_MS = 30 * 24 * 60 * 60 * 1000;

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; }
}
function save(list) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(list, null, 2));
}

function parseTime(args) {
  for (const a of [...args].reverse()) {
    const m = /^(\d+)(s|m|min|h|d)$/i.exec(a);
    if (!m) continue;
    const n = parseInt(m[1], 10);
    const u = m[2].toLowerCase();
    const mult = u === 'd' ? 86400000 : u === 'h' ? 3600000 : (u === 'm' || u === 'min') ? 60000 : 1000;
    return n * mult;
  }
  return null;
}

function fmt(ms) {
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return [d && `${d} d`, h && `${h} h`, m && `${m} min`, s && `${s} s`].filter(Boolean).join(' ') || '0 s';
}

const base = (j) => String(j || '').split(':')[0].split('@')[0];

async function readd(sock, e) {
  const tag = `@${base(e.addJid)}`;
  const res = await sock.groupParticipantsUpdate(e.chat, [e.addJid], 'add');
  const st = String(res?.[0]?.status);

  if (st === '200' || st === '409') {
    await sock.sendMessage(e.chat, {
      text: `[ ✰ ]  Terminó el timeout.\n\n${tag} fue agregado de nuevo al grupo.`,
      mentions: [e.addJid]
    });
    return;
  }

  // No se pudo agregar (privacidad, etc.): mandamos el link de invitación
  let sent = false;
  try {
    const code = await sock.groupInviteCode(e.chat);
    await sock.sendMessage(e.addJid, {
      text: `Ya terminó tu timeout. Puedes volver al grupo con este enlace:\nhttps://chat.whatsapp.com/${code}`
    });
    sent = true;
  } catch {}
  await sock.sendMessage(e.chat, {
    text: `[ ✰ ]  Terminó el timeout de ${tag}.\n\nNo pude agregarlo directamente (código ${st}).` +
      (sent ? ' Le envié el enlace de invitación por privado.' : ' Tendrás que invitarlo manualmente.'),
    mentions: [e.addJid]
  });
}

let busy = false;
async function checkAll() {
  if (busy) return;
  const sock = global.sock;
  if (!sock?.user) return;
  busy = true;
  try {
    const now = Date.now();
    for (const e of load().filter(x => x.until <= now)) {
      let done = true;
      try {
        await readd(sock, e);
      } catch (err) {
        e.tries = (e.tries || 0) + 1;
        done = e.tries >= 5;
        if (!done) save(load().map(x => (x.chat === e.chat && x.addJid === e.addJid ? { ...x, tries: e.tries } : x)));
      }
      if (done) save(load().filter(x => !(x.chat === e.chat && x.addJid === e.addJid)));
    }
  } finally {
    busy = false;
  }
}

clearInterval(global.__timeoutTimer);
global.__timeoutTimer = setInterval(checkAll, 3000);
global.__timeoutTimer.unref?.();

export default {
  command: ['timeout'],
  category: 'group',
  description: 'Sacar a alguien del grupo por un tiempo y volver a agregarlo.',
  isAdmin: true,
  botAdmin: true,
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (!msg.isGroup) return msg.reply('✩ Solo funciona en grupos.');

    if ((args[0] || '').toLowerCase() === 'list') {
      const mine = load().filter(e => e.chat === msg.chat);
      if (!mine.length) return msg.reply('✩ No hay timeouts pendientes.');
      const lines = mine.map(e => `> @${base(e.addJid)} » vuelve en ${fmt(Math.max(0, e.until - Date.now()))}`);
      return msg.reply(`[ ✰ ]  Timeouts pendientes:\n\n${lines.join('\n')}`, { mentions: mine.map(e => e.addJid) });
    }

    const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || null;
    if (!targetId) {
      return msg.reply(
        '✩ Responde a un mensaje o menciona a alguien.\n' +
        `✿ Ej: *${usedPrefix + command} @usuario 30s*\n` +
        '✿ Tiempos: *30s*, *2m*, *1h*, *1d*\n' +
        `✿ Ver pendientes: *${usedPrefix + command} list*`
      );
    }

    const ms = parseTime(args);
    if (!ms) return msg.reply(`✩ Indica el tiempo. Ej: *${usedPrefix + command} @usuario 30s* (usa s, m, h o d)`);
    if (ms < MIN_MS || ms > MAX_MS) return msg.reply('✩ El tiempo debe estar entre 1 segundo y 30 días.');

    const metadata = await sock.groupMetadata(msg.chat).catch(() => null);
    if (!metadata) return msg.reply('✩ No pude leer el grupo.');

    const target = metadata.participants.find(p =>
      p.id === targetId || p.lid === targetId || p.phoneNumber === targetId
    );
    if (!target) return msg.reply('✩ Esa persona no está en el grupo.');

    const botBases = [base(sock.user?.id), base(sock.user?.lid)].filter(Boolean);
    const ids = [target.id, target.lid, target.phoneNumber].filter(Boolean);
    if (ids.some(i => botBases.includes(base(i)))) return msg.reply('✩ No puedo sacarme a mí mismo.');
    if (target.admin === 'admin' || target.admin === 'superadmin') return msg.reply('✩ No puedo sacar a un admin.');

    const addJid = target.phoneNumber || target.id;

    try {
      await sock.groupParticipantsUpdate(msg.chat, [target.id], 'remove');
    } catch (e) {
      return msg.reply(`✩ No pude sacarlo: ${e.message}`);
    }

    const list = load().filter(e => !(e.chat === msg.chat && e.addJid === addJid));
    list.push({ chat: msg.chat, addJid, ids, until: Date.now() + ms });
    save(list);

    return msg.reply(
      `[ ✰ ]  Timeout aplicado.\n\n@${base(addJid)} volverá al grupo en ${fmt(ms)}.`,
      { mentions: [addJid] }
    );
  }
};
