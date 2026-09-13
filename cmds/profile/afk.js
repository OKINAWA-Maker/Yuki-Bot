import db from '#db';

export default {
  command: ['afk'],
  category: 'profile',
  description: 'Activar el modo ausente (AFK).',

  run: async ({ msg, sock, args }) => {
    const ahora = Date.now();
    const motivo = args.join(' ');

    db.setChatUser(msg.chat, msg.sender, 'afk', ahora);
    db.setChatUser(msg.chat, msg.sender, 'afkReason', motivo);

    const userData = db.getUser(msg.sender);
    const nombre = userData?.name || 'Usuario';

    return await sock.reply(
      msg.chat,
      `ꕥ El Usuario *${nombre}* estará AFK.\n` +
      `> ○ Motivo » *${motivo || 'Sin Especificar!'}*`,
      msg
    );
  }
};
