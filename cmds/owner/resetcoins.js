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
        return msg.reply(
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖠𝖼𝖼𝖾𝗌𝗈* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖢𝗈𝗂𝗇𝗌* ㅤ性

₊·❀ *𝖯𝖾𝗋𝗆𝗂𝗌𝗈*
> Solo el owner puede usar este comando`
        );
      }

      const mention =
        msg.mentionedJid?.[0] ||
        msg.quoted?.sender ||
        msg.quoted?.participant ||
        msg.message?.extendedTextMessage?.contextInfo?.participant ||
        msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.key?.participant;

      if (!mention) {
        return msg.reply(
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖱𝖾𝗌𝖾𝗍 𝖽𝖾 𝖼𝗈𝗂𝗇𝗌* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖴𝗌𝗈 𝖽𝖾𝗅 𝖼𝗈𝗆𝖺𝗇𝖽𝗈* ㅤ性

₊·❀ Menciona al usuario o responde a su mensaje

₊·✤ *𝖤𝗃𝖾𝗆𝗉𝗅𝗈*
> \`.resetcoins @usuario\``
        );
      }

      const user = db.getChatUser(msg.chat, mention);

      if (!user) {
        return msg.reply(
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖱𝖾𝗌𝖾𝗍 𝖽𝖾 𝖼𝗈𝗂𝗇𝗌* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖴𝗌𝗎𝖺𝗋𝗂𝗈* ㅤ性

₊·❀ No se encontró el usuario`
        );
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
`✰ ── ⋆ ── ✰

[ ✰ ] *𝖢𝗈𝗂𝗇𝗌 𝗋𝖾𝗂𝗇𝗂𝖼𝗂𝖺𝖽𝖺𝗌*

₊·✤ *𝖠𝖼𝖼𝗂ó𝗇:*
> Economía reiniciada

₊·❀ *𝖴𝗌𝗎𝖺𝗋𝗂𝗈:*
> @${mention.split('@')[0]}

₊·✤ *𝖢𝖺𝗇𝗍𝗂𝖽𝖺𝖽 𝖺𝖼𝗍𝗎𝖺𝗅:*
> \`0\`

✰ ── ⋆ ── ✰`,
          mentions: [mention]
        },
        {
          quoted: msg
        }
      );

    } catch (e) {
      console.log(e);
      msg.reply(
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖤𝗋𝗋𝗈𝗋* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖱𝖾𝗌𝖾𝗍 𝖽𝖾 𝖼𝗈𝗂𝗇𝗌* ㅤ性

₊·❀ *𝖣𝖾𝗍𝖺𝗅𝗅𝖾*
> \`${e.message}\``
      );
    }
  }
};
