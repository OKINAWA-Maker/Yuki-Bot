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
        '✩ Solo funciona en grupos.'
      );
    }

    const targetId = getTarget(msg);
    if (!targetId) {
      return msg.reply(
        '✩ Responde a un mensaje o menciona a alguien.\n' +
        '✿ Ej: *.unmute @5xx...*'
      );
    }

    const metadata =
      await sock.groupMetadata(msg.chat).catch(() => null);

    if (!metadata) {
      return msg.reply(
        '✩ No pude leer el grupo.'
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
        `✩ @${targetId.split('@')[0]}\n` +
        '✿ No pertenece a este grupo.',
        { mentions: [targetId] }
      );
    }

    const user = db.getChatUser(
      msg.chat,
      targetId
    );

    if (!user) {
      return msg.reply(
        `✩ @${targetId.split('@')[0]}\n` +
        '✿ No hay datos registrados.',
        { mentions: [targetId] }
      );
    }

    const stats = parseStats(user);
    if (stats.mute !== true) {
      return sock.reply(
        msg.chat,
        `✩ @${targetId.split('@')[0]}\n` +
        '✿ No está silenciado.',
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
          `✩ @${targetId.split('@')[0]}\n` +
          '✿ Silencio retirado.\n' +
          '➤ Ya puede volver a enviar mensajes.',
        mentions: [targetId]
      },
      { quoted: msg }
    );
  }
};

