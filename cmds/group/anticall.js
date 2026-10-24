import { isAnticall, setAnticall } from '#system/anticall'

const contextInfo = {
  isForwarded: true,
  forwardingScore: 1,
  forwardedNewsletterMessageInfo: {
    newsletterJid: '120363426952208607@newsletter',
    newsletterName: 'Lugar De Lynx',
    serverMessageId: '0'
  }
}

export default {
  command: ['anticall'],
  category: 'group',
  description: 'Expulsar a quien inicie una llamada en el grupo.',
  isAdmin: true,
  botAdmin: true,
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (!msg.isGroup) return msg.reply('✩ Solo funciona en grupos.')

    const send = (text) =>
      sock.sendMessage(msg.chat, { text, contextInfo }, { quoted: msg })

    const opt = (args[0] || '').toLowerCase()
    const on = isAnticall(msg.chat)

    if (opt === 'on' || opt === 'activar') {
      if (on) return send('Anticall ya está activado')
      setAnticall(msg.chat, true)
      return send('Anticall activado')
    }
    if (opt === 'off' || opt === 'desactivar') {
      if (!on) return send('Anticall ya está desactivado')
      setAnticall(msg.chat, false)
      return send('Anticall desactivado')
    }
    return send(`Anticall: ${on ? 'activado' : 'desactivado'}\nUso: ${usedPrefix + command} on / off`)
  }
}
