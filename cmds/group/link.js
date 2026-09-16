export default {
  command: ['link'],
  category: 'group',
  description: 'Obtener el enlace del grupo.',
  botAdmin: true,

  run: async ({ msg, sock, usedPrefix, command }) => {
    try {
      const code = await sock.groupInviteCode(msg.chat)
      const link = `https://chat.whatsapp.com/${code}`

      const teks = `ㅤ    ꒰  ㅤ ✿ ㅤ *Gɾσυρ LᎥnk* ㅤ ⫏⫏  ꒱
ㅤ    ⿻ ㅤ 性 ㅤ Enlace del grupo ㅤ ✿

> ₊· ⫏⫏ ㅤ Solicitado por › @${msg.sender.split('@')[0]}

ㅤ    ꒰  ㅤ ✿ ㅤ *LᎥnk* ㅤ ⫏⫏  ꒱
ㅤ    ⿻ ㅤ 性 ㅤ Enlace ㅤ ✿

> ₊· ⫏⫏ ㅤ ${link}`

      let groupPicture = null

      try {
        groupPicture = await sock.profilePictureUrl(msg.chat, 'image')
      } catch {}

      if (groupPicture) {
        await sock.sendMessage(
          msg.chat,
          {
            image: { url: groupPicture },
            caption: teks,
            mentions: [msg.sender]
          },
          { quoted: msg }
        )
      } else {
        await sock.reply(
          msg.chat,
          teks,
          msg,
          { mentions: [msg.sender] }
        )
      }

    } catch (e) {
      await msg.reply(
        `> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`
      )
    }
  },
}
