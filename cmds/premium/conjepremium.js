import db from '#db';
import { redeem } from '../../lib/premium.js';

const attempts = new Map();
const fmt = (ts) => new Date(ts).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];

export default {
  command: ['conjepremium', 'canjepremium', 'redeempremium'],
  category: 'premium',
  description: 'Canjear un token premium.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    const token = String(args[0] || '').trim();
    if (!token) return msg.reply(`❀ Escribe tu token.\n> Ejemplo » *${usedPrefix + command} tu_token*`);
    const now = Date.now();
    const a = attempts.get(msg.sender) || { n: 0, until: 0 };
    if (a.until > now) return msg.reply('ꕥ Demasiados intentos fallidos. Espera unos minutos y prueba de nuevo.');
    const r = redeem(msg.sender, token);
    if (!r.ok) {
      if (r.reason === 'permanent') return msg.reply('✎ Ya tienes premium permanente, tu token no se gastó.');
      a.n += 1;
      if (a.n >= 5) { a.n = 0; a.until = now + 10 * 60 * 1000; }
      attempts.set(msg.sender, a);
      return msg.reply('ꕥ Token inválido o ya usado.');
    }
    attempts.delete(msg.sender);
    const when = r.until === null ? '*permanente*' : `hasta el *${fmt(r.until)}*`;
    await msg.reply(`⿻ ㅤ ✿ ㅤ *Premium* ㅤ 性\n> ₊·✿ Estado » *Activado ✓*\n> ₊·❀ Duración » ${when}\n\n> Mira tus beneficios con *${usedPrefix}premium*`);
    if (r.by && r.by !== msg.sender) {
      try {
        await sock.sendMessage(r.by, { text: `✿ *${nameOf(msg.sender)}* canjeó el token *${token}* y ahora es premium (${r.until === null ? 'permanente' : 'hasta el ' + fmt(r.until)}).` });
      } catch {}
    }
  },
};
