export default {
  command: ['autoadmin'],
  category: 'owner',
  description: 'Da administrador al owner o moderador que ejecuta el comando',
  owner: true,
  group: true,
  botAdmin: true,

  run: async ({ msg, sock, isBotAdmins, isAdmin }) => {
    try {
      const chatId = msg.chat
      const sender = msg.sender
      const senderBase = sender.split('@')[0]

      const ownerNumbers = (global.owner || [])
        .map(num => String(num).replace(/\D/g, ''))

      const isOwner = ownerNumbers.includes(senderBase)

      if (!isOwner && !isAdmin) {
        return await sock.sendMessage(chatId, {
          text: 'Este comando solo lo puede usar el owner o los moderadores'
        }, { quoted: msg })
      }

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
        text: `《✧》 *AUTΟADMIN*\n\n> @${senderBase} ahora es administrador`,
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
