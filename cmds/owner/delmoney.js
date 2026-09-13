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
          '《✧》 Menciona al usuario, responde a su mensaje y coloca la cantidad.\n\nEjemplo:\n.delmoney @usuario 1000'
        );
      }

      const cantidad = Number(args.find(x => !isNaN(x)));

      if (!cantidad || cantidad <= 0) {
        return msg.reply('《✧》 Ingresa una cantidad válida.');
      }

      const user = db.getChatUser(msg.chat, mention);

      if (!user) {
        return msg.reply('《✧》 No se encontró el usuario.');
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
`🫗۫᷒ᰰ⃘ׅ᷒  ۟　\`💰 𝕰𝖈𝖔𝖓𝖔𝖒í𝖆\`　ׅ　ᩡ

𖹭  ׄ  ְ ❖ *Acción*
> Coins eliminadas

𖹭  ׄ  ְ ❖ *Usuario*
> @${mention.split('@')[0]}

𖹭  ׄ  ְ ❖ *Cantidad eliminada*
> -${cantidad.toLocaleString()} ${currency}`,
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
