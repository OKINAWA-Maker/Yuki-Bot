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
        `[ ✰ ]  *𝚄𝗇𝗆𝗎Ɨ𝖾*\\n\\n` +
        `> ₊·✤ E𝗋ꭇoꭇ » *Este comando solo funciona en grupos.*\\n\\n` +
        `> Hasumi`
      );
    }

    const targetId = getTarget(msg);
    if (!targetId) {
      return msg.reply(
        `[ ✰ ]  *𝚄𝗇𝗆𝗎Ɨ𝖾*\\n\\n` +
        `> ₊·✤ U𝗌𝗈 » *Responde a un mensaje o menciona a alguien.*\\n` +
        `> ₊·❀ Eȷ𝖾𝗆𝗉𝗅𝗈 » *.unmute @5xx...*\\n\\n` +
        `> Hasumi`
      );
    }

    const metadata =
      await sock.groupMetadata(msg.chat).catch(() => null);

    if (!metadata) {
      return msg.reply(
        `[ ✰ ]  *𝚄𝗇𝗆𝗎Ɨ𝖾*\\n\\n` +
        `> ₊·✤ E𝗋ꭇoꭇ » *No pude leer la información del grupo.*\\n\\n` +
        `> Hasumi`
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
        `[ ✰ ]  *𝚄s𝗎𝗮ꭇⲓ𝗈  𝗇𝗈  𝖾𝗇𝖼𝗈𝗇Ɨꭇɑ𝖽𝗈.*\\n\\n` +
        `@${targetId.split('@')[0]}  𝗇𝗈  𝗉𝖾ꭇƗ𝖾𝗇𝖾𝖼𝖾  𝖺  𝖾sƗ𝖾  𝗀ꭇ𝗎𝗉o.\\n\\n` +
        `> Hasumi`,
        { mentions: [targetId] }
      );
    }

    const user = db.getChatUser(
      msg.chat,
      targetId
    );

    if (!user) {
      return msg.reply(
        `[ ✰ ]  *𝚄s𝗎𝗮ꭇⲓ𝗈  𝗌𝗂𝗇  𝖽𝖺Ɨ𝗈𝗌.*\\n\\n` +
        `@${targetId.split('@')[0]}  𝗇𝗈  Ɨⲓ𝖾𝗇𝖾  𝖽𝖺Ɨ𝗈𝗌  ꭇ𝖾𝗀𝗂sƗꭇ𝖺𝖽𝗈s  𝖾𝗇  𝖾𝗌Ɨ𝖾  𝗀ꭇ𝗎𝗉o.\\n\\n` +
        `> Hasumi`,
        { mentions: [targetId] }
      );
    }

    const stats = parseStats(user);
    if (stats.mute !== true) {
      return sock.reply(
        msg.chat,
        `[ ✰ ]  *𝚄s𝗎𝗮ꭇⲓ𝗈  𝗇𝗈  𝗌𝖾  𝖾𝗇𝖼𝗎𝖾𝗇Ɨꭇɑ  𝗆𝗎Ɨ𝖾𝖺𝖽𝗈.*\\n\\n` +
        `@${targetId.split('@')[0]}  𝗇𝗈  Ɨⲓ𝖾𝗇𝖾  𝗎𝗇  𝗆𝗎Ɨ𝖾  𝖺𝖼Ɨ𝗂𝗏𝗈.\\n\\n` +
        `> Hasumi`,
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
          `[ ✰ ]  *𝚄s𝗎𝗮ꭇⲓ𝗈  𝖽𝖾𝗌𝗆𝗎Ɨ𝖾𝖺𝖽𝗈  𝖼oꭇꭇ𝖾𝖼Ɨ𝖺𝗆𝖾𝗇Ɨ𝖾.*\\n\\n` +
          `@${targetId.split('@')[0]}  𝗒𝖺  𝗉𝗎𝖾𝖽𝖾  𝖾𝗇𝗏ⲓɑꭇ  𝗆𝖾𝗇𝗌𝖺ȷ𝖾𝗌  𝗇𝗎𝖾𝗏ɑ𝗆𝖾𝗇Ɨ𝖾.\\n\\n` +
          `> ₊·✤ EsƗ𝖺𝖽𝗈 » *M𝗎Ɨ𝖾 𝖾𝗅𝗂𝗆𝗂𝗇𝖺𝖽𝗈*\\n` +
          `> ₊·❀ A𝖼𝖼𝗂ó𝗇 » *Puede volver a participar normalmente.*\\n\\n` +
          `> Hasumi`,
        mentions: [targetId]
      },
      { quoted: msg }
    );
  }
};

