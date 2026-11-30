import fs from 'fs'
import path from 'path'

const RATIO_IMAGE_COMPLETADO = path.resolve('assets/fun/ratio_completado.jpg')
const RATIO_IMAGE_FALLIDO = path.resolve('assets/fun/ratio_fallido.jpg')
const RATIO_THRESHOLD = 3
const RATIO_TIMEOUT_MS = 50 * 1000
const pendingRatios = global.__ratioPending ?? (global.__ratioPending = new Map())

async function enviarFallido(pending) {
  const caption = `✦ Ratio fallido ✦\n@${pending.issuer.split('@')[0]} no pudo hacerle ratio a @${pending.target.split('@')[0]}`
  const sock = global.sock

  try {
    await sock.sendMessage(pending.chat, {
      image: fs.readFileSync(RATIO_IMAGE_FALLIDO),
      caption,
      mentions: [pending.issuer, pending.target]
    })
  } catch {
    await sock.sendMessage(pending.chat, { text: caption, mentions: [pending.issuer, pending.target] })
  }
}

async function enviarCompletado(pending) {
  const caption = `✦ Ratio completado ✦\n@${pending.issuer.split('@')[0]} le hizo ratio a @${pending.target.split('@')[0]}`
  const sock = global.sock

  try {
    await sock.sendMessage(pending.chat, {
      image: fs.readFileSync(RATIO_IMAGE_COMPLETADO),
      caption,
      mentions: [pending.issuer, pending.target]
    })
  } catch {
    await sock.sendMessage(pending.chat, { text: caption, mentions: [pending.issuer, pending.target] })
  }
}

global.__ratioHandleReaction = async function (targetKey, reactorId, hasReaction) {
  const msgId = targetKey?.id
  if (!msgId || !reactorId) return
  const pending = pendingRatios.get(msgId)
  if (!pending || pending.completed) return

  if (!hasReaction) {
    pending.reactors.delete(reactorId)
    return
  }

  pending.reactors.add(reactorId)

  if (pending.reactors.size >= pending.threshold) {
    pending.completed = true
    clearTimeout(pending.timer)
    pendingRatios.delete(msgId)
    await enviarCompletado(pending)
  }
}

export default {
  command: ['ratio'],
  category: 'fun',
  description: 'Intenta hacer ratio al mensaje citado; se confirma al juntar reacciones.',

  run: async ({ msg, sock }) => {
    if (!msg.quoted?.key) {
      await msg.reply('⚠️ Debes responder al mensaje que quieres hacerle *ratio*.')
      return
    }

    const issuer = msg.sender
    const target = msg.quoted.sender

    if (!target) {
      await msg.reply('No pude identificar al autor del mensaje citado.')
      return
    }

    if (target === issuer) {
      await msg.reply('No te puedes hacer ratio a ti mismo.')
      return
    }

    const text = `✦ Ratio en curso ✦\n@${issuer.split('@')[0]} le quiere hacer ratio a @${target.split('@')[0]}\n\nReacciona a este mensaje para ayudar (${RATIO_THRESHOLD} reacciones para completarlo)`

    const sent = await sock.sendMessage(
      msg.chat,
      { text, mentions: [issuer, target] },
      { quoted: msg }
    )

    const pending = {
      chat: msg.chat,
      issuer,
      target,
      threshold: RATIO_THRESHOLD,
      reactors: new Set(),
      completed: false,
      timer: null
    }

    pending.timer = setTimeout(async () => {
      if (pending.completed) return
      pending.completed = true
      pendingRatios.delete(sent.key.id)
      await enviarFallido(pending)
    }, RATIO_TIMEOUT_MS)

    pendingRatios.set(sent.key.id, pending)
  }
}
