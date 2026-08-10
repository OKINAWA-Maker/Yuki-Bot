import db from '#db';

function getTarget(msg) {
  return msg.mentionedJid?.[0] || msg.quoted?.sender || null;
}

function getLimit(msg) {
  let args = [...(msg.body || '').trim().split(/\s+/)];
  args.shift();

  const number = [...args].reverse().find(arg => /^\d+$/.test(arg));

  if (!number) return null;

  const limit = parseInt(number, 10);

  if (!Number.isFinite(limit) || limit < 1) return null;

  return limit;
}

function getStats(user) {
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

export async function before({
  msg,
  sock,
  groupMetadata,
  isAdmins,
  isBotAdmins
}) {
  if (!msg.isGroup) return;
  if (!msg.text) return;
  if (msg.isBot) return;

  if (!groupMetadata) return;

  const botId =
    sock.user?.id?.split(':')[0] +
    '@s.whatsapp.net';

  const chat =
    db.getChat(msg.chat) || {};

  const settings =
    db.getSettings(botId) || {};

  const primaryBotId =
    chat.primaryBot;

  if (
    primaryBotId &&
    primaryBotId !== botId
  ) return;

  if (settings.self) return;

  const user =
    db.getChatUser(
      msg.chat,
      msg.sender
    );

  if (!user) return;

  const stats =
    getStats(user);

  if (stats.mute !== true) return;

  if (isAdmins) return;

  if (!isBotAdmins) return;

  const limit =
    Number(stats.muteLimit) || 0;

  let count =
    Number(stats.muteCount) || 0;

  count++;

  stats.muteCount =
    count;

  try {
    await sock.sendMessage(
      msg.chat,
      {
        delete: {
          remoteJid: msg.chat,
          fromMe: false,
          id: msg.key.id,
          participant:
            msg.key.participant ||
            msg.sender
        }
      }
    );
  } catch {}

  /*
   * Mute infinito:
   * si el límite es 0, el usuario
   * permanece muteado indefinidamente.
   */
  if (limit === 0) {
    db.setChatUser(
      msg.chat,
      msg.sender,
      'stats',
      stats
    );

    return;
  }

  /*
   * Si alcanzó el límite,
   * se elimina el mute y se expulsa.
   */
  if (count >= limit) {
    stats.mute = false;
    stats.muteCount = 0;
    stats.muteLimit = 0;
    stats.muteSince = null;

    db.setChatUser(
      msg.chat,
      msg.sender,
      'stats',
      stats
    );

    try {
      await sock.groupParticipantsUpdate(
        msg.chat,
        [msg.sender],
        'remove'
      );

      await sock.sendMessage(
        msg.chat,
        {
          text:
            '❀ *MUTE FINALIZADO*\n\n' +
            `✩ *Usuario ›* @${msg.sender.split('@')[0]}\n` +
            `✿ *Mensajes permitidos ›* ${limit}\n` +
            '✿ *Mensajes enviados ›* Límite alcanzado\n\n' +
            '➤ El usuario fue expulsado automáticamente por superar el límite de mensajes del mute.',
          mentions: [
            msg.sender
          ]
        }
      );
    } catch (error) {
      stats.mute = true;
      stats.muteCount =
        count;

      db.setChatUser(
        msg.chat,
        msg.sender,
        'stats',
        stats
      );
    }

    return;
  }

  db.setChatUser(
    msg.chat,
    msg.sender,
    'stats',
    stats
  );
}

export default {
  command: ['mute'],

  category: 'group',

  description:
    'Silenciar a un usuario y expulsarlo al alcanzar el límite de mensajes.',

  isAdmin: true,

  botAdmin: true,

  run: async ({
    msg,
    sock,
    args,
    usedPrefix,
    command
  }) => {
    if (!msg.isGroup) {
      return msg.reply(
        '❀ *SOLICITUD DENEGADA*\n\n' +
        '✩ *Motivo ›* Este comando solo funciona en grupos.'
      );
    }

    const targetId =
      msg.mentionedJid?.[0] ||
      msg.quoted?.sender ||
      null;

    if (!targetId) {
      return msg.reply(
        '❀ *SOLICITUD INCOMPLETA*\n\n' +
        '✩ *Usuario ›* No especificado\n\n' +
        `✿ *Uso ›* Responde a un mensaje con *${usedPrefix + command}*\n` +
        `✿ *Uso ›* Responde a un mensaje con *${usedPrefix + command} 3*\n` +
        `✿ *Uso ›* También puedes usar *${usedPrefix + command} @usuario*\n` +
        `✿ *Uso ›* También puedes usar *${usedPrefix + command} @usuario 7*`
      );
    }

    const limit =
      getLimit(msg);

    /*
     * Si no se indica número,
     * el mute será infinito.
     */
    const infinite =
      limit === null;

    const finalLimit =
      infinite ? 0 : limit;

    const metadata =
      await sock.groupMetadata(
        msg.chat
      ).catch(() => null);

    if (!metadata) {
      return msg.reply(
        '❀ *SOLICITUD DENEGADA*\n\n' +
        '✩ *Motivo ›* No pude obtener la información del grupo.'
      );
    }

    const target =
      metadata.participants.find(
        p =>
          p.id === targetId ||
          p.lid === targetId ||
          p.phoneNumber === targetId
      );

    if (!target) {
      return msg.reply(
        '❀ *SOLICITUD DENEGADA*\n\n' +
        `✩ *Usuario ›* @${targetId.split('@')[0]}\n` +
        '✿ *Motivo ›* El usuario no pertenece a este grupo.',
        {
          mentions: [
            targetId
          ]
        }
      );
    }

    const botJid =
      sock.user?.id?.split(':')[0] +
      '@s.whatsapp.net';

    if (
      targetId === botJid ||
      target.id === botJid
    ) {
      return msg.reply(
        '❀ *SOLICITUD DENEGADA*\n\n' +
        '✩ No puedes aplicar mute al propio bot.'
      );
    }

    const targetIsAdmin =
      target.admin === 'admin' ||
      target.admin === 'superadmin';

    if (targetIsAdmin) {
      return sock.reply(
        msg.chat,
        '❀ *SOLICITUD DENEGADA*\n\n' +
        `✩ *Usuario ›* @${targetId.split('@')[0]}\n` +
        '✿ *Motivo ›* El usuario es Administrador del grupo.',
        msg,
        {
          mentions: [
            targetId
          ]
        }
      );
    }

    const user =
      db.getChatUser(
        msg.chat,
        targetId
      );

    const stats =
      getStats(user);

    stats.mute =
      true;

    stats.muteLimit =
      finalLimit;

    stats.muteCount =
      0;

    stats.muteSince =
      Date.now();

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
          '❀ *MUTE ACTIVADO*\n\n' +
          `✩ *Usuario ›* @${targetId.split('@')[0]}\n` +
          `✿ *Límite ›* ${
            infinite
              ? '∞ (infinito)'
              : `${finalLimit} mensaje${finalLimit === 1 ? '' : 's'}`
          }\n` +
          '✿ *Contador ›* 0\n\n' +
          '➤ Los mensajes enviados por este usuario serán eliminados automáticamente.\n' +
          (
            infinite
              ? '➤ El mute permanecerá activo indefinidamente hasta usar *unmute*.\n\n'
              : `➤ Al alcanzar ${finalLimit} mensaje${finalLimit === 1 ? '' : 's'}, será expulsado del grupo.\n\n`
          ) +
          `♡ *Para quitar el mute ›* ${usedPrefix}unmute @usuario`,
        mentions: [
          targetId
        ]
      },
      {
        quoted: msg
      }
    );
  }
};
