import db from '#db';

export default {
  command: ['set'],
  category: 'socket',
  description: 'Mostrar las opciones de configuración del bot.',

  run: async ({ msg, sock, usedPrefix }) => {
    const idBot = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    const config = db.getSettings(idBot) || {};

    const owners = [
      idBot,
      config.owner,
      ...(global.owner || []).map(num =>
        String(num).replace(/\D/g, '') + '@s.whatsapp.net'
      )
    ].filter(Boolean);

    if (!owners.includes(msg.sender)) {
      return msg.reply(global.mess.socket);
    }

    const p = usedPrefix || '.';

    const text = `
╭━━〔 ✿ *PANEL DE CONFIGURACIÓN* 〕
┃
┃ ❀ *PERSONALIZACIÓN*
┃
┃ ◦ ${p}setbanner
┃   └ Cambiar banner del menú
┃
┃ ◦ ${p}seticon
┃   └ Cambiar icono del bot
┃
┃ ◦ ${p}setname
┃   └ Cambiar nombre corto y largo
┃
┃ ◦ ${p}setusername
┃   └ Cambiar nombre de WhatsApp
┃
┃ ◦ ${p}setstatus
┃   └ Cambiar estado del bot
┃
┃ ❀ *CONFIGURACIÓN*
┃
┃ ◦ ${p}setprefix
┃   └ Cambiar prefijos
┃
┃ ◦ ${p}setchannel
┃   └ Configurar canal
┃
┃ ◦ ${p}setcurrency
┃   └ Cambiar moneda
┃
┃ ◦ ${p}setlink
┃   └ Cambiar enlace del bot
┃
┃ ◦ ${p}setowner
┃   └ Asignar propietario
┃
╰━━━━━━━━━━━━━━━━━━

> Usa cada comando con sus argumentos o responde a una imagen cuando corresponda.
`.trim();

    return sock.sendMessage(msg.chat, { text }, { quoted: msg });
  }
};
