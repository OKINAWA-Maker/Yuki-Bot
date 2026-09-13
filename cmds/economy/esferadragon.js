import db from '#db';
import { generarEsferaBuffer, generarColeccionBuffer } from '../../lib/esferaImage.js';

const PRECIO_CAPSULA = 5000;
const MAX_CAPSULAS = 20;

export default {
  command: ['esferadragon', 'capsula', 'dbz'],
  category: 'economy',
  description: 'Compra cápsulas para obtener esferas del dragón.',

  run: async ({ msg, sock, usedPrefix, command, args }) => {
    const chat = db.getChat(msg.chat);
    if (chat.adminonly || !chat.economy) {
      return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
    }

    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    const settings = db.getSettings(botId);
    const monedas = settings.currency;

    const cantidad = parseInt(args[0]) || 1;

    if (cantidad <= 0 || cantidad > MAX_CAPSULAS) {
      return msg.reply(`ꕥ Puedes comprar entre *1* y *${MAX_CAPSULAS}* cápsulas a la vez.\n> Ejemplo: *${usedPrefix + command} 3*`);
    }

    db.setCreate('chat_users', [msg.chat, msg.sender], 'coins', 0);
    db.setCreate('chat_users', [msg.chat, msg.sender], 'esferas', []);

    const user = db.getChatUser(msg.chat, msg.sender);
    const costoTotal = PRECIO_CAPSULA * cantidad;

    if ((user.coins || 0) < costoTotal) {
      return msg.reply(`ꕥ No tienes suficientes *${monedas}* para comprar *${cantidad}* cápsula${cantidad > 1 ? 's' : ''}.\n> Costo › *¥${costoTotal.toLocaleString()} ${monedas}*\n> Tienes › *¥${(user.coins || 0).toLocaleString()} ${monedas}*`);
    }

    const esferasActuales = Array.isArray(user.esferas) ? [...user.esferas] : [];
    const nuevasEsferas = [];

    for (let i = 0; i < cantidad; i++) {
      const esfera = Math.floor(Math.random() * 7) + 1;
      esferasActuales.push(esfera);
      nuevasEsferas.push(esfera);
    }

    db.setChatUser(msg.chat, msg.sender, 'coins', (user.coins || 0) - costoTotal);
    db.setChatUser(msg.chat, msg.sender, 'esferas', esferasActuales);

    const unicas = [...new Set(esferasActuales)];
    const resultado = nuevasEsferas.map(n => `⭐${n}`).join(' ');

    let mensaje = `ꕥ Abriste *${cantidad}* cápsula${cantidad > 1 ? 's' : ''} y obtuviste:\n${resultado}\n\n`;
    mensaje += `✎ Esferas únicas › *${unicas.length}/7*\n`;
    mensaje += `⛁ Coins restantes › *¥${((user.coins || 0) - costoTotal).toLocaleString()} ${monedas}*`;

    if (unicas.length === 7) {
      mensaje += `\n\n✿ ¡Tienes las *7 esferas*! Usa *${usedPrefix}shenron* para invocar al dragón.`;
    }

    const imagen = cantidad === 1
      ? generarEsferaBuffer(nuevasEsferas[0])
      : generarColeccionBuffer(unicas);

    await sock.sendMessage(msg.chat, { image: imagen, caption: mensaje }, { quoted: msg });
  }
};
