import database from '../../core/system/database.js';

export default {
  command: ['reseteconomy', 'reseteco', 'resetallcoins'],
  category: 'owner',
  description: 'Reiniciar toda la economía.',

  run: async ({ msg, sock }) => {
    try {
      const owners = global.owner || [];


      if (!((owners || global.owner || []).map(n => String(n).replace(/\D/g, "")).includes(String(msg.sender || "").split("@")[0].replace(/\D/g, "")))) {
        return msg.reply('《✧》 Solo el owner puede usar este comando.');
      }

      const db = database.db;

      const result = db.prepare(
        'UPDATE chat_users SET coins = 0, bank = 0'
      ).run();

      await sock.sendMessage(
        msg.chat,
        {
          text:
`🫗۫᷒ᰰ⃘ׅ᷒  ۟　\`💰 𝕰𝖈𝖔𝖓𝖔𝖒í𝖆\`　ׅ　ᩡ

𖹭  ׄ  ְ ❖ *Acción*
> Economía reiniciada

𖹭  ׄ  ְ ❖ *Resultado*
> Todas las coins y bancos fueron eliminados.

𖹭  ׄ  ְ ❖ *Usuarios afectados*
> ${result.changes}`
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
