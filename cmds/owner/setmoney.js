export default {
  command: ['setmoney', 'setcoins'],
  category: 'owner',
  description: 'Establecer la cantidad de coins de un usuario.',

  run: async ({ msg, sock, args, db, botSettings }) => {
    try {
      const owner = global.owner || []

      const isOwner = (owner || global.owner || []).map(n => String(n).replace(/\D/g, "")).includes(String(msg.sender || "").split("@")[0].replace(/\D/g, ""));

      // Usuario objetivo: mención o mensaje citado
      const targetJid = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.quoted?.participant || msg.key?.participant || null;
      const targetNumber = targetJid ? String(targetJid).split('@')[0].replace(/\D/g, '') : null;

      if (!isOwner) {
        return msg.reply('《✧》 Este comando solo puede usarlo el owner.')
      }

      const mention =
        msg.mentionedJid?.[0] ||
        msg.quoted?.sender ||
        msg.quoted?.participant ||
        msg.message?.extendedTextMessage?.contextInfo?.participant ||
        msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.key?.participant

      if (!mention) {
        return msg.reply(
          '《✧》 Menciona al usuario, responde a su mensaje y coloca la cantidad.\n\nEjemplo:\n.setmoney @usuario 999999'
        )
      }

      const cantidad = Number(args.find(x => !isNaN(x)))

      if (isNaN(cantidad) || cantidad < 0) {
        return msg.reply('《✧》 Ingresa una cantidad válida.')
      }

      const user = db.getChatUser(msg.chat, mention)

      if (!user) {
        return msg.reply('《✧》 No se encontró el usuario.')
      }

      db.setChatUser(
        msg.chat,
        mention,
        'coins',
        cantidad
      )

      const currency = botSettings?.currency || 'coins'

      await sock.sendMessage(
        msg.chat,
        {
          text:
`🫗۫᷒ᰰ⃘ׅ᷒  ۟　\`💰 𝕰𝖈𝖔𝖓𝖔𝖒í𝖆\`　ׅ　ᩡ

𖹭  ׄ  ְ ❖ *Acción*
> Balance actualizado

𖹭  ׄ  ְ ❖ *Usuario*
> @${mention.split('@')[0]}

𖹭  ׄ  ְ ❖ *Cantidad establecida*
> ${cantidad.toLocaleString()} ${currency}`,
          mentions: [mention]
        },
        {
          quoted: msg
        }
      )

    } catch (e) {
      console.log(e)
      msg.reply(`《✧》 Error.\n${e.message}`)
    }
  }
}
