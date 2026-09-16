import database from '../../core/system/database.js';

export default {
  command: ['reseteconomy', 'reseteco', 'resetallcoins'],
  category: 'owner',
  description: 'Reiniciar toda la economía.',

  run: async ({ msg, sock }) => {
    try {
      const owners = global.owner || [];

      if (!((owners || global.owner || []).map(n => String(n).replace(/\D/g, "")).includes(String(msg.sender || "").split("@")[0].replace(/\D/g, "")))) {
        return msg.reply(
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖠𝖼𝖼𝖾𝗌𝗈* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖤𝖼𝗈𝗇𝗈𝗆í𝖺* ㅤ性

₊·❀ *𝖯𝖾𝗋𝗆𝗂𝗌𝗈*
> Solo el owner puede usar este comando`
        );
      }

      const db = database.db;

      const result = db.prepare(
        'UPDATE chat_users SET coins = 0, bank = 0'
      ).run();

      await sock.sendMessage(
        msg.chat,
        {
          text:
`✰ ── ⋆ ── ✰

[ ✰ ] *𝖤𝖼𝗈𝗇𝗈𝗆í𝖺 𝗋𝖾𝗂𝗇𝗂𝖼𝗂𝖺𝖽𝖺*

₊·✤ *𝖠𝖼𝖼𝗂ó𝗇:*
> Economía reiniciada

₊·❀ *𝖱𝖾𝗌𝗎𝗅𝗍𝖺𝖽𝗈:*
> Todas las coins y bancos fueron eliminados

₊·✤ *𝖴𝗌𝗎𝖺𝗋𝗂𝗈𝗌 𝖺𝖿𝖾𝖼𝗍𝖺𝖽𝗈𝗌:*
> \`${result.changes}\`

✰ ── ⋆ ── ✰`
        },
        {
          quoted: msg
        }
      );

    } catch (e) {
      console.log(e);
      msg.reply(
`ㅤ    ꒰ ㅤ✤ ㅤ*𝖤𝗋𝗋𝗈𝗋* ㅤ⫏⫏  ꒱
ㅤ    ⿻ ㅤ✿ ㅤ*𝖱𝖾𝗌𝖾𝗍 𝖾𝖼𝗈𝗇𝗈𝗆í𝖺* ㅤ性

₊·❀ *𝖣𝖾𝗍𝖺𝗅𝗅𝖾*
> \`${e.message}\``
      );
    }
  }
};
