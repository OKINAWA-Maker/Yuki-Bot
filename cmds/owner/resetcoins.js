import database from '../../core/system/database.js';

export default {
  command: ['resetcoins'],
  category: 'owner',
  description: 'Reiniciar las coins de un usuario.',

  run: async ({ msg, sock }) => {
    try {
      const db = database;

      const owner = global.owner || [];
      const isOwner = (owner || global.owner || []).map(n => String(n).replace(/\D/g, "")).includes(String(msg.sender || "").split("@")[0].replace(/\D/g, ""));

      // Usuario objetivo: mención o mensaje citado
      const targetJid = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.quoted?.participant || msg.key?.participant || null;
      const targetNumber = targetJid ? String(targetJid).split('@')[0].replace(/\D/g, '') : null;

      if (!isOwner) {
        return msg.reply('《✧》 Este comando solo puede usarlo el owner.');
      }

      const mention =
        msg.mentionedJid?.[0] ||
        msg.quoted?.sender ||
        msg.quoted?.participant ||
        msg.message?.extendedTextMessage?.contextInfo?.participant ||
        msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.key?.participant;

      if (!mention) {
        return msg.reply(
          '《✧》 Menciona al usuario o responde a su mensaje.\n\nEjemplo:\n.resetcoins @usuario'
        );
      }

      const user = db.getChatUser(msg.chat, mention);

      if (!user) {
        return msg.reply('《✧》 No se encontró el usuario.');
      }

      db.setChatUser(
        msg.chat,
        mention,
        'coins',
        0
      );

      await sock.sendMessage(
        msg.chat,
        {
          text:
`🫗۫᷒ᰰ⃘ׅ᷒  ۟　\`💰 𝕰𝖈𝖔𝖓𝖔𝖒í𝖆\`　ׅ　ᩡ

𖹭  ׄ  ְ ❖ *Acción*
> Economía reiniciada

𖹭  ׄ  ְ ❖ *Usuario*
> @${mention.split('@')[0]}

𖹭  ׄ  ְ ❖ *Cantidad actual*
> 0`,
          mentions: [mention]
        },
        {
          quoted: msg
        }
      );

    } catch (e) {
      console.log(e);
      msg.reply(`《✧》 Error.\n${e.message}`);
    }
  }
};
