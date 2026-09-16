import { createCanvas, loadImage } from '@napi-rs/canvas'
import path from 'path'
import db from '#db'

const TEMPLATE_PATH = path.join(process.cwd(), 'assets', 'wanted-template.jpg')
const WANTED_COOLDOWN_MS = 5 * 60 * 1000
const BOUNTY_DURATION_MS = 60 * 1000

function detectPhotoBox(ctx, width, height) {
  const data = ctx.getImageData(0, 0, width, height).data
  const marginX = Math.floor(width * 0.1)
  const marginY = Math.floor(height * 0.15)
  let minX = width, minY = height, maxX = 0, maxY = 0
  const step = 2
  for (let y = marginY; y < height - marginY; y += step) {
    for (let x = marginX; x < width - marginX; x += step) {
      const i = (y * width + x) * 4
      const r = data[i], g = data[i + 1], b = data[i + 2]
      if (r > 235 && g > 235 && b > 235) {
        if (x < minX) minX = x
        if (y < minY) minY = y
        if (x > maxX) maxX = x
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    const size = Math.floor(Math.min(width, height) * 0.45)
    return { x: Math.floor((width - size) / 2), y: Math.floor(height * 0.25), width: size, height: size }
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

function drawCover(ctx, img, x, y, w, h) {
  const imgRatio = img.width / img.height
  const boxRatio = w / h
  let sx, sy, sw, sh
  if (imgRatio > boxRatio) {
    sh = img.height; sw = sh * boxRatio; sx = (img.width - sw) / 2; sy = 0
  } else {
    sw = img.width; sh = sw / boxRatio; sx = 0; sy = (img.height - sh) / 2
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function samplePaperColor(ctx, width, height) {
  const samples = [
    [Math.floor(width * 0.05), Math.floor(height * 0.5)],
    [Math.floor(width * 0.95), Math.floor(height * 0.3)],
    [Math.floor(width * 0.1), Math.floor(height * 0.9)]
  ]
  let r = 0, g = 0, b = 0
  for (const [x, y] of samples) {
    const d = ctx.getImageData(x, y, 1, 1).data
    r += d[0]; g += d[1]; b += d[2]
  }
  const n = samples.length
  return `rgb(${Math.floor(r / n)}, ${Math.floor(g / n)}, ${Math.floor(b / n)})`
}

function formatTime(ms) {
  const totalSec = Math.ceil(ms / 1000)
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${min}m ${sec}s`
}

export default {
  command: ['wanted', 'sebusca'],
  category: 'fun',
  description: 'Genera un cartel de "Se busca" con recompensa.',
  run: async ({ msg, sock }) => {
    try {
      db.setCreate('chat_users', [msg.chat, msg.sender], 'lastWanted', 0)
      const senderData = db.getChatUser(msg.chat, msg.sender)
      const now = Date.now()
      const lastWanted = Number(senderData?.lastWanted || 0)
      const elapsed = now - lastWanted

      if (lastWanted > 0 && elapsed < WANTED_COOLDOWN_MS) {
        const remaining = WANTED_COOLDOWN_MS - elapsed
        return msg.reply(`《✧》Debes esperar *${formatTime(remaining)}* antes de crear otra recompensa.`)
      }

      const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net'
      if (targetId === botId) {
        return msg.reply('《✧》No puedes poner precio a tu propio bot.')
      }

      let photoInput
      const quoted = msg.quoted
      if (quoted && quoted.type === 'imageMessage') {
        photoInput = await quoted.download()
      } else {
        photoInput = await sock.profilePictureUrl(targetId, 'image')
          .catch(() => 'https://cdn.hasumi-wabot.my.id/files/2PVh.jpeg')
      }

      const user = db.getUser(targetId)
      const name = user?.name || `@${targetId.split('@')[0]}`
      const reward = 1000

      const template = await loadImage(TEMPLATE_PATH)
      const outWidth = 700
      const outHeight = Math.floor(outWidth * 1.85)
      const canvas = createCanvas(outWidth, outHeight)
      const ctx = canvas.getContext('2d')

      const tmpCanvas = createCanvas(template.width, template.height)
      const tmpCtx = tmpCanvas.getContext('2d')
      tmpCtx.drawImage(template, 0, 0)
      const paperColor = samplePaperColor(tmpCtx, template.width, template.height)

      ctx.fillStyle = paperColor
      ctx.fillRect(0, 0, outWidth, outHeight)

      const scale = outWidth / template.width
      const drawW = outWidth
      const drawH = template.height * scale
      const offsetY = Math.floor((outHeight - drawH) / 2)
      ctx.drawImage(template, 0, offsetY, drawW, drawH)

      const regionCanvas = createCanvas(drawW, drawH)
      const regionCtx = regionCanvas.getContext('2d')
      regionCtx.drawImage(canvas, 0, offsetY, drawW, drawH, 0, 0, drawW, drawH)
      const localBox = detectPhotoBox(regionCtx, drawW, drawH)

      const box = {
        x: localBox.x,
        y: localBox.y + offsetY,
        width: localBox.width,
        height: localBox.height
      }

      const photo = await loadImage(photoInput)
      ctx.save()
      ctx.beginPath()
      ctx.rect(box.x, box.y, box.width, box.height)
      ctx.clip()
      drawCover(ctx, photo, box.x, box.y, box.width, box.height)
      ctx.restore()

      const buffer = canvas.toBuffer('image/png')

      const createdAt = now
      const bounty = {
        targetId,
        reward,
        createdAt,
        expiresAt: createdAt + BOUNTY_DURATION_MS,
        attempted: []
      }

      db.setCreate('chats', msg.chat, 'bounty', '{}')
      db.setChat(msg.chat, 'bounty', JSON.stringify(bounty))
      db.setChatUser(msg.chat, msg.sender, 'lastWanted', now)

      await sock.sendMessage(msg.chat, {
        image: buffer,
        caption: `*「✿」SE BUSCA*\n✦ Sospechoso › *${name}*\n✦ Recompensa › *${reward} coins*\n\n➜ Usa *.capturar* para intentar atraparlo. ¡Tienes 60 segundos!`
      }, { quoted: msg, mentions: [targetId] })

      setTimeout(async () => {
        try {
          const chat = db.getChat(msg.chat) || {}
          let current = null
          try { current = JSON.parse(chat.bounty || '{}') } catch { current = null }

          if (current && current.createdAt === createdAt) {
            db.setChat(msg.chat, 'bounty', '{}')
            await sock.sendMessage(msg.chat, {
              text: `《✧》El maleante *${name}* logró escapar. ¡Nadie cobró la recompensa!`
            })
          }
        } catch (e) {
          console.error(e)
        }
      }, BOUNTY_DURATION_MS)

    } catch (e) {
      console.error(e)
      await msg.reply(`> Error ejecutando *.wanted*.\n> ${e.message}`)
    }
  }
}
