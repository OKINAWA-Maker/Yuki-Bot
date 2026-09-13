import db from '#db';
import { generarShenronBuffer } from '../../lib/esferaImage.js';

const BASE_MIN = 50000;
const BASE_MAX = 70000;
const INCREMENTO_POR_INVOCACION = 30000;

export default {
  command: ['shenron', 'invocar'],
  category: 'economy',
  description: 'Invoca a Shenron si tienes las 7 esferas del dragón.',

  run: async ({ msg, sock, usedPrefix, command }) => {
    db.setCreate('chat_users', [msg.chat, msg.sender], 'esferas', []);
    db.setCreate('chat_users', [msg.chat, msg.sender], 'coins', 0);
    db.setCreate('chat_users', [msg.chat, msg.sender], 'shenronCount', 0);

    const user = db.getChatUser(msg.chat, msg.sender);
    const esferas = (() => { try { const e = typeof user.esferas === 'string' ? JSON.parse(user.esferas) : user.esferas; return Array.isArray(e) ? e : []; } catch { return []; } })();
    const unicas = [...new Set(esferas)];

    if (unicas.length < 7) {
      return msg.reply(`ꕥ Necesitas las *7 esferas* diferentes para invocar a Shenron.\n> Usa *${usedPrefix}esferas* para ver cuáles te faltan.`);
    }

    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    const settings = db.getSettings(botId);
    const monedas = settings.currency;

    // Consume las 7 esferas (quita solo una de cada número, conserva sobrantes)
    const restantes = [...esferas];
    for (let n = 1; n <= 7; n++) {
      const idx = restantes.indexOf(n);
      if (idx !== -1) restantes.splice(idx, 1);
    }
    db.setChatUser(msg.chat, msg.sender, 'esferas', restantes);

    const shenronCount = (user.shenronCount || 0) + 1;
    db.setChatUser(msg.chat, msg.sender, 'shenronCount', shenronCount);

    const bonoEscalado = (shenronCount - 1) * INCREMENTO_POR_INVOCACION;
    const min = BASE_MIN + bonoEscalado;
    const max = BASE_MAX + bonoEscalado;
    const recompensa = Math.floor(Math.random() * (max - min + 1)) + min;

    db.setChatUser(msg.chat, msg.sender, 'coins', (user.coins || 0) + recompensa);

    const caption = `ꕥ *Las esferas brillan y el cielo se oscurece...*\n\n"Mortal, tu deseo ha sido concedido."`;

    const imagen = generarShenronBuffer({ recompensa, monedas, shenronCount });

    await sock.sendMessage(msg.chat, { image: imagen, caption }, { quoted: msg });
  }
};
