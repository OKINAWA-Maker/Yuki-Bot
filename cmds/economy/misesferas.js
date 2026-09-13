import db from '#db';
import { generarColeccionBuffer } from '../../lib/esferaImage.js';

export default {
  command: ['misesferas', 'esferas'],
  category: 'economy',
  description: 'Muestra tus esferas del dragón acumuladas.',

  run: async ({ msg, sock, usedPrefix, command }) => {
    db.setCreate('chat_users', [msg.chat, msg.sender], 'esferas', []);
    const user = db.getChatUser(msg.chat, msg.sender);
    const esferas = (() => { try { const e = typeof user.esferas === 'string' ? JSON.parse(user.esferas) : user.esferas; return Array.isArray(e) ? e : []; } catch { return []; } })();

    if (esferas.length === 0) {
      return msg.reply(`ꕥ No tienes ninguna esfera todavía.\n> Compra cápsulas con *${usedPrefix}esferadragon*`);
    }

    const unicas = [...new Set(esferas)].sort((a, b) => a - b);
    const faltantes = [1, 2, 3, 4, 5, 6, 7].filter(n => !unicas.includes(n));

    let texto = `ꕥ *Esferas del Dragón*\n\n`;
    texto += `✎ Total cápsulas abiertas › *${esferas.length}*\n`;
    texto += `♤ Únicas › *${unicas.length}/7*\n`;

    if (faltantes.length > 0) {
      texto += `☆ Te faltan › ${faltantes.map(n => `⭐${n}`).join(' ')}`;
    } else {
      texto += `\n✿ ¡Tienes las *7*! Usa *${usedPrefix}shenron* para invocar al dragón.`;
    }

    const imagen = generarColeccionBuffer(unicas);

    await sock.sendMessage(msg.chat, { image: imagen, caption: texto }, { quoted: msg });
  }
};
