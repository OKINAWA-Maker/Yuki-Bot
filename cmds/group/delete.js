export default {
  command: ['delete', 'del'],
  category: 'group',
  description: 'Eliminar un mensaje del grupo.',
  isAdmin: true,
  botAdmin: true,

  run: async ({ msg, sock }) => {
    if (!msg.isGroup) return;

    if (!msg.quoted?.key) {
      await sock.sendMessage(
        msg.chat,
        {
          text: '*₊·✿* *Responde* al *mensaje* que deseas *eliminar.*',
          contextInfo: {
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: '120363426952208607@newsletter',
              serverMessageId: '0',
              newsletterName: 'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐'
            }
          }
        },
        { quoted: msg }
      );
      return;
    }

    try {
      await sock.sendMessage(msg.chat, {
        delete: msg.quoted.key
      });
    } catch {}
  }
};
