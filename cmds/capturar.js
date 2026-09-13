import db from '#db'

const SUCCESS_CHANCE = 0.4

export default {
  command: ['capturar', 'atrapar'],
  category: 'fun',
  description: 'Intenta capturar al sospechoso con recompensa activa.',
  run: async ({ msg, sock }) => {
    const chat = db.getChat(msg.chat) || {}
    let bounty = null
    try { bounty = JSON.parse(chat.bounty || '{}') } catch { bounty = null }

    if (!bounty || !bounty.targetId || !bounty.expiresAt || bounty.expiresAt < Date.now()) {
      return msg.reply('《✧》No hay ninguna recompensa activa en este momento.')
    }

    if (msg.sender === bounty.targetId) {
      return msg.reply('《✧》No puedes capturarte a ti mismo.')
    }

    const attempted = Array.isArray(bounty.attempted) ? bounty.attempted : []
    if (attempted.includes(msg.sender)) {
      return msg.reply('《✧》Ya intentaste atrapar a este maleante, espera a que aparezca uno nuevo.')
    }

    const success = Math.random() < SUCCESS_CHANCE

    if (!success) {
      attempted.push(msg.sender)
      bounty.attempted = attempted
      db.setChat(msg.chat, 'bounty', JSON.stringify(bounty))
      return msg.reply('《✧》Fallaste la captura. No podrás volver a intentarlo con este mismo maleante.')
    }

    db.setChat(msg.chat, 'bounty', '{}')

    const chatUser = db.getChatUser(msg.chat, msg.sender)
    const newCoins = (Number(chatUser?.coins) || 0) + bounty.reward
    db.setChatUser(msg.chat, msg.sender, 'coins', newCoins)

    const targetUser = db.getUser(bounty.targetId)
    const targetName = targetUser?.name || `@${bounty.targetId.split('@')[0]}`

    await sock.reply(
      msg.chat,
      `*「✿」¡Capturado!*\n✦ @${msg.sender.split('@')[0]} atrapó a *${targetName}*\n✦ Ganó › *${bounty.reward} coins*`,
      msg,
      { mentions: [msg.sender, bounty.targetId] }
    )
  }
}
