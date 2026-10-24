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
  if (!msg.message) return;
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
            `[ ✰ ]  𝚄s𝗎𝗮ꭇⲓ𝗈  𝗆𝗎Ɨ𝖾𝖺𝗱𝗈  𝖼oꭇꭇ𝖾𝖼Ɨ𝗮𝗆𝖾𝗇Ɨ𝖾.\n\n` +
          `@${targetId.split('@')[0]}  𝗒𝖺  𝗇𝗈  𝗉o𝖽ꭇɑ  𝖾𝗇𝗏ⲓɑꭇ  𝗆𝖾𝗇𝗌𝖺ȷ𝖾𝗌  𝖾𝗇  𝖾sƗ𝖾  𝗀ꭇ𝗎𝗉o.\n\n` +
          `${infinite
            ? `> ₊·✤ M𝗈𝖽𝗈 » I𝗇𝖿𝗂𝗇ⲓƗo\n> ₊·❀ A𝖼𝖼ⲓó𝗇 » Usa .unmute para quitarlo.`
            : `> ₊·✤ Lⲓ𝗆ⲓƗ𝖾 » ${finalLimit} 𝗆𝖾𝗇𝗌𝖺ȷ𝖾${finalLimit === 1 ? '' : 's'}\n> ₊·❀ A𝖼𝖼ⲓó𝗇 » Al enviar ${finalLimit} 𝗆𝖾𝗇𝗌𝖺ȷ𝖾${finalLimit === 1 ? '' : 's'}, será expulsado.`}` ,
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
        '✩ Solo funciona en grupos.'
      );
    }

    const targetId =
      msg.mentionedJid?.[0] ||
      msg.quoted?.sender ||
      null;

    if (!targetId) {
      return msg.reply(
        '✩ Responde a un mensaje o menciona a alguien.\n' +
        `✿ Ej: *${usedPrefix + command} @5xx... 7*`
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
        '✩ No pude leer el grupo.'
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
        `✩ @${targetId.split('@')[0]} no está en el grupo.`,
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
        '✩ No puedo mutearme a mí mismo.'
      );
    }

    const targetIsAdmin =
      target.admin === 'admin' ||
      target.admin === 'superadmin';

    if (targetIsAdmin) {
      return sock.reply(
        msg.chat,
        `✩ @${targetId.split('@')[0]} es Admin.`,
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

    const currentStats =
      getStats(user);

    if (currentStats.mute) {
      return sock.sendMessage(
        msg.chat,
        {
          text:
            `[ ✰ ]  𝚄s𝗎𝗮ꭇⲓ𝗈  𝗒𝖺  𝖾𝗌Ɨɑ  𝗆𝗎Ɨ𝖾𝖺𝖽𝗈.\\n\\n` +
            `@${targetId.split('@')[0]}  𝗒𝖺  𝗇𝗈  𝗉𝗎𝖾𝖽𝖾  𝖾𝗇𝗏ⲓɑꭇ  𝗆𝖾𝗇𝗌𝖺ȷ𝖾𝗌  𝖾𝗇  𝖾𝗌Ɨ𝖾  𝗀ꭇ𝗎𝗉𝗈.`
          ,
          mentions: [
            targetId
          ]
        },
        {
          quoted: msg
        }
      );
    }

    const stats =
      currentStats;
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
          `[ ✰ ]  *𝚄s𝗎𝗮ꭇⲓ𝗈  𝗆𝗎Ɨ𝖾𝖺𝖽𝗈  𝖼oꭇꭇ𝖾𝖼Ɨ𝗮𝗆𝖾𝗇Ɨ𝖾.*\n\n` +
          `@${targetId.split('@')[0]}  𝗒ɑ  𝗇𝗈  𝗉𝗈𝖽ꭇɑ  𝖾𝗇𝗏ⲓɑꭇ  𝗆𝖾𝗇𝗌ɑȷ𝖾𝗌  𝖾𝗇  𝖾sƗ𝖾  𝗀ꭇ𝗎𝗉𝗈.`,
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

