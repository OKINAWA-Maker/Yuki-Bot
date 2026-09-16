import database from '../../core/system/database.js';

export default {
  command: ['delmoney', 'delcoins', 'removemoney'],
  category: 'owner',
  description: 'Quitar coins a un usuario.',

  run: async ({ msg, sock, args }) => {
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
ㅤ    ⿻ ㅤ✿ ㅤ*𝖤𝖼𝗈𝗇𝗈𝗆í𝖺* ㅤ性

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
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖰𝗎𝗂𝗍𝖺𝗋 𝖼𝗈𝗂𝗇𝗌* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖴𝗌𝗈 𝖽𝖾𝗅 𝖼𝗈𝗆𝖺𝗇𝖽𝗈* ㅤ性

₊·❀ Menciona al usuario, responde a su mensaje y coloca la cantidad

₊·✤ *𝖤𝗃𝖾𝗆𝗉𝗅𝗈*
> \`.delmoney @usuario 1000\``
        );
      }

      const cantidad = Number(args.find(x => !isNaN(x)));

      if (!cantidad || cantidad <= 0) {
        return msg.reply(
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖰𝗎𝗂𝗍𝖺𝗋 𝖼𝗈𝗂𝗇𝗌* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖢𝖺𝗇𝗍𝗂𝖽𝖺𝖽* ㅤ性

₊·❀ Ingresa una cantidad válida`
        );
      }

      const user = db.getChatUser(msg.chat, mention);

      if (!user) {
        return msg.reply(
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖰𝗎𝗂𝗍𝖺𝗋 𝖼𝗈𝗂𝗇𝗌* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖴𝗌𝗎𝖺𝗋𝗂𝗈* ㅤ性

₊·❀ No se encontró el usuario`
        );
      }

      const nuevasCoins = Math.max(0, (user.coins || 0) - cantidad);

      db.setChatUser(
        msg.chat,
        mention,
        'coins',
        nuevasCoins
      );

      const settings = db.getSettings(msg.chat) || {};
      const currency = settings.currency || 'coins';

      await sock.sendMessage(
        msg.chat,
        {
          text:
`✰ ── ⋆ ── ✰

[ ✰ ] *𝖤𝖼𝗈𝗇𝗈𝗆í𝖺 𝖺𝖼𝗍𝗎𝖺𝗅𝗂𝗓𝖺𝖽𝖺*

₊·✤ *𝖠𝖼𝖼𝗂ó𝗇:*
> Coins eliminadas

₊·❀ *𝖴𝗌𝗎𝖺𝗋𝗂𝗈:*
> @${mention.split('@')[0]}

₊·✤ *𝖢𝖺𝗇𝗍𝗂𝖽𝖺𝖽 𝖾𝗅𝗂𝗆𝗂𝗇𝖺𝖽𝖺:*
> \`-${cantidad.toLocaleString()} ${currency}\`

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
ㅤ    ⿻ ㅤ✿ ㅤ*𝖰𝗎𝗂𝗍𝖺𝗋 𝖼𝗈𝗂𝗇𝗌* ㅤ性

₊·❀ *𝖣𝖾𝗍𝖺𝗅𝗅𝖾*
> \`${e.message}\``
      );
    }
  }
};
