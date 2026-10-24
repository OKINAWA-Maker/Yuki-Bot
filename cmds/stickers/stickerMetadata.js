import db from '#db';
export const getStickerMetadata = async (msg, sock, botId) => {
  let grupo = 'Chat privado';

  if (msg.chat?.endsWith('@g.us')) {
    try {
      const metadata = await sock.groupMetadata(msg.chat);
      grupo = metadata?.subject || 'Grupo sin nombre';
    } catch {
      grupo = 'Grupo sin nombre';
    }
  }

  const pedido = msg.pushName || msg.sender?.split('@')[0] || 'Usuario';

  const fecha = new Intl.DateTimeFormat('es-NI', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric'
  }).format(new Date());

  const bot = db.getSettings(botId) || {};
  const nombreBot = bot.botname || bot.namebot || 'Bot';

  const packname = `₊· ✿ Gꭇ𝗎𝗉𝗈 » ${grupo}
₊· ✤ Pᧉ𝖽ı𝗱𝗈 » ${pedido}
₊· ꕥ Fᧉ𝖼𝗁⍺ » ${fecha}
₊· ✥ B𝗈ƚ » ${nombreBot}`;

  return {
    packname,
    author: msg.pushName || msg.sender?.split('@')[0] || 'Usuario'
  };
};
