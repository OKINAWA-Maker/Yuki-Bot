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

const base = (j) => String(j || '').split(':')[0].split('@')[0]

export default {
  command: ['anticall'],
  category: 'group',
  description: 'En grupo: expulsa a quien inicie una llamada. En privado (owner): rechaza todas las llamadas al bot.',
  run: async ({ msg, sock, args, usedPrefix, command, isOwner }) => {
    const send = (text) =>
      sock.sendMessage(msg.chat, { text, contextInfo }, { quoted: msg })

    const owners = [].concat(global.owner || []).map(n => String(n).replace(/\D/g, '')).filter(Boolean)
    const senderBase = base(msg.sender)
    const esOwner = !!isOwner || msg.fromMe || owners.includes(senderBase)

    // En grupo: solo admins (o el owner); en privado: solo el owner
    let clave
    if (msg.isGroup) {
      const meta = await sock.groupMetadata(msg.chat).catch(() => null)
      const yo = meta?.participants?.find(x =>
        [x.id, x.lid, x.phoneNumber].some(i => i && base(i) === senderBase)
      )
      if (!esOwner && !yo?.admin) return msg.reply('✩ Solo los admins pueden usar este comando.')
      clave = msg.chat
    } else {
      if (!esOwner) return
      clave = 'priv:' + base(sock.user?.id)
    }

    const opt = (args[0] || '').toLowerCase()
    const on = isAnticall(clave)
    const donde = msg.isGroup ? '' : ' (todas las llamadas al bot)'

    if (opt === 'on' || opt === 'activar') {
      if (on) return send('Anticall ya está activado' + donde)
      setAnticall(clave, true)
      return send('Anticall activado' + donde)
    }
    if (opt === 'off' || opt === 'desactivar') {
      if (!on) return send('Anticall ya está desactivado' + donde)
      setAnticall(clave, false)
      return send('Anticall desactivado' + donde)
    }
    return send(`Anticall${donde}: ${on ? 'activado' : 'desactivado'}\nUso: ${usedPrefix + command} on / off`)
  }
}
