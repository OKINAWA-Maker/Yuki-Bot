export default {
  command: ['randomkick', 'rkick'],
  category: 'group',
  description: 'Selecciona y expulsa aleatoriamente a un usuario.',
  isAdmin: true,
  botAdmin: true,

  run: async ({ msg, sock, groupMetadata, participants }) => {
    try {
      const chatId = msg.chat

      const botId = sock.decodeJid(sock.user.id)

      const ownerGroup =
        groupMetadata?.owner ||
        chatId.split('-')[0] + '@s.whatsapp.net'

      const ownerNumbers = (global.owner || [])
        .map(n => String(n).replace(/\D/g, ''))
        .filter(Boolean)

      const botBase = botId.split('@')[0].replace(/\D/g, '')
      const ownerBotJids = ownerNumbers.map(
        n => n + '@s.whatsapp.net'
      )

      // Usuarios válidos para ser seleccionados
      const available = participants.filter(p => {
        if (!p?.id) return false

        const jid = p.id
        const base = jid.split('@')[0].replace(/\D/g, '')

        // Nunca seleccionar al bot
        if (jid === botId || base === botBase) return false

        // Nunca seleccionar al propietario del grupo
        if (
          jid === ownerGroup ||
          jid.split('@')[0] === ownerGroup.split('@')[0]
        ) return false

        // Nunca seleccionar propietarios del bot
        if (ownerBotJids.includes(jid)) return false

        // Nunca seleccionar administradores
        if (
          p.admin === 'admin' ||
          p.admin === 'superadmin'
        ) return false

        return true
      })

      if (!available.length) {
        return msg.reply(
          '《✧》 No hay usuarios disponibles para seleccionar.'
        )
      }

      // Elegir usuario aleatoriamente
      const target =
        available[Math.floor(Math.random() * available.length)]

      const targetJid = target.id
      const targetBase = targetJid.split('@')[0]

      // Mensaje único que se irá editando
      const sent = await sock.sendMessage(chatId, {
        text: `《✧》 RANDOM KICK\n\nSeleccionando usuario...`
      })

      // Barra de carga rápida
      const steps = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]

      for (const percent of steps) {
        const bars = Math.floor(percent / 5)
        const empty = 20 - bars

        const progress =
          '█'.repeat(bars) +
          '░'.repeat(empty)

        await new Promise(resolve => setTimeout(resolve, 250))

        // ✅ CORRECTO: "edit" va DENTRO del objeto de contenido,
        // no en el objeto de opciones.
        await sock.sendMessage(chatId, {
          text:
            `《✧》 RANDOM KICK\n\n` +
            `Seleccionando usuario\n` +
            `${progress} ${percent}%`,
          edit: sent.key
        })
      }

      // Usuario seleccionado
      await sock.sendMessage(chatId, {
        text:
          `《✧》 RANDOM KICK\n\n` +
          `Usuario seleccionado\n\n` +
          `> @${targetBase}\n\n` +
          `Expulsando usuario...`,
        mentions: [targetJid],
        edit: sent.key
      })

      await new Promise(resolve => setTimeout(resolve, 500))

      // Expulsión REAL
      await sock.groupParticipantsUpdate(
        chatId,
        [targetJid],
        'remove'
      )

      // Mensaje final
      await sock.sendMessage(chatId, {
        text:
          `《✧》 RANDOM KICK\n\n` +
          `Usuario expulsado\n\n` +
          `> @${targetBase}`,
        mentions: [targetJid],
        edit: sent.key
      })

    } catch (e) {
      console.log(e)

      try {
        await msg.reply(
          `《✧》 No se pudo completar el RANDOM KICK.\n` +
          `> ${e.message}`
        )
      } catch {}
    }
  }
}

