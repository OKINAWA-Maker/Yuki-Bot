import db from '#db';

function getTarget(msg) {
  return msg.mentionedJid?.[0] || msg.quoted?.sender || null;
}

function parseStats(user) {
  if (!user) return {};

  let stats = user.stats;

  if (typeof stats === 'string') {
    try {
      stats = JSON.parse(stats);
    } catch {
      stats = {};
    }
  }

  return stats && typeof stats === 'object' ? stats : {};
}

export default {
  command: ['unmute'],
  category: 'group',
  description: 'Quitar el silencio a un miembro del grupo.',
  isAdmin: true,

  run: async ({ msg, sock }) => {
    if (!msg.isGroup) {
      return msg.reply(
        '❀ *SOLICITUD DENEGADA*\n\n' +
        '✩ *Motivo ›* Este comando solo puede utilizarse en grupos.'
      );
    }

    const targetId = getTarget(msg);

    if (!targetId) {
      return msg.reply(
        '❀ *SOLICITUD INCOMPLETA*\n\n' +
        '✩ *Usuario ›* No especificado\n\n' +
        '✿ *Uso ›* Responde a un mensaje con *.unmute*\n' +
        '✿ *Uso ›* También puedes usar *.unmute @usuario*'
      );
    }

    const metadata =
      await sock.groupMetadata(msg.chat).catch(() => null);

    if (!metadata) {
      return msg.reply(
        '❀ *SOLICITUD DENEGADA*\n\n' +
        '✩ *Motivo ›* No pude obtener la información del grupo.'
      );
    }

    const target = metadata.participants.find(
      p =>
        p.id === targetId ||
        p.lid === targetId ||
        p.phoneNumber === targetId
    );

    if (!target) {
      return msg.reply(
        '❀ *SOLICITUD DENEGADA*\n\n' +
        '✩ *Usuario ›* No encontrado\n' +
        '✿ *Motivo ›* El usuario no pertenece a este grupo.'
      );
    }

    const user = db.getChatUser(
      msg.chat,
      targetId
    );

    if (!user) {
      return msg.reply(
        '❀ *SOLICITUD DENEGADA*\n\n' +
        '✩ *Usuario ›* @' + targetId.split('@')[0] + '\n' +
        '✿ *Motivo ›* No existe información registrada para este usuario.',
        { mentions: [targetId] }
      );
    }

    const stats = parseStats(user);

    if (stats.mute !== true) {
      return sock.reply(
        msg.chat,
        '❀ *SOLICITUD YA PROCESADA*\n\n' +
        `✩ *Usuario ›* @${targetId.split('@')[0]}\n` +
        '✿ *Estado ›* El usuario no se encuentra silenciado.',
        msg,
        { mentions: [targetId] }
      );
    }

    // Eliminar completamente el estado del mute.
    stats.mute = false;
    stats.muteCount = 0;
    stats.muteSince = null;
    stats.lastMuteAction = 0;

    db.setChatUser(
      msg.chat,
      targetId,
      'stats',
      stats
    );

    await sock.sendMessage(
      msg.chat,
      {
        text:
          '❀ *SOLICITUD RECIBIDA*\n\n' +
          `✩ *Usuario ›* @${targetId.split('@')[0]}\n` +
          '✿ *Estado ›* Silencio retirado\n' +
          '✿ *Acción ›* El usuario puede volver a enviar mensajes.\n\n' +
          '➤ *INFORMACIÓN DEL UNMUTE*\n\n' +
          '♡ *Administrador ›* Solicitud autorizada\n' +
          '★ *Sistema ›* Moderación automática\n' +
          '❐ *Tipo ›* Unmute permanente',
        mentions: [targetId]
      },
      { quoted: msg }
    );
  }
};
