export default {
  command: ['autoadmin'],
  category: 'owner',
  description: 'Da administrador permanente a quien ejecuta el comando',
  group: true,
  botAdmin: true,

  run: async ({ msg, sock, isBotAdmins, isOwner }) => {
    if (!isOwner) return msg.reply('《✧》 Este comando es solo para los *owners* del bot.')
    try {
      const chatId = msg.chat
      const sender = msg.sender
      const senderBase = sender.split('@')[0]

      if (!isBotAdmins) {
        return await sock.sendMessage(chatId, {
          text: '《✧》 Necesito ser administrador para hacer esto'
        }, { quoted: msg })
      }

      const metadata = await sock.groupMetadata(chatId)

      const participant = metadata.participants.find(
        p => p.id === sender
      )

      if (!participant) {
        return await sock.sendMessage(chatId, {
          text: '《✧》 No pude encontrar tu usuario en el grupo'
        }, { quoted: msg })
      }

      if (
        participant.admin === 'admin' ||
        participant.admin === 'superadmin'
      ) {
        return await sock.sendMessage(chatId, {
          text: '《✧》 Ya tienes administrador'
        }, { quoted: msg })
      }

      await sock.groupParticipantsUpdate(
        chatId,
        [sender],
        'promote'
      )

      await sock.sendMessage(chatId, {
        text: `✿ *AUTOADMIN*\n\n> @${senderBase} ahora es *administrador*`,
        contextInfo: { isForwarded: true, forwardedNewsletterMessageInfo: { newsletterJid: '120363426952208607@newsletter', serverMessageId: '0', newsletterName: 'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐' } },
        mentions: [sender]
      }, { quoted: msg })

    } catch (error) {
      console.error('Error en autoadmin:', error)

      await sock.sendMessage(msg.chat, {
        text: '《✧》 No pude darte administrador'
      }, { quoted: msg })
    }
  }
}
