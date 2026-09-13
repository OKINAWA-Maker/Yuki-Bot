import { Vibrant } from 'node-vibrant/node'
import { translate } from '@vitalets/google-translate-api'
import namer from 'color-namer'
import sharp from 'sharp'
import { writeFile, unlink } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'
import crypto from 'crypto'

async function nombreColor(hex) {
  const resultado = namer(hex)
  const nombreIngles = resultado.ntc[0].name
  try {
    const traducido = await translate(nombreIngles, { to: 'es', autoCorrect: true })
    return traducido.text
  } catch {
    return nombreIngles
  }
}

function textoLegible(hex) {
  // Determina si el texto debe ser blanco o negro según el brillo del fondo
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  const brillo = (r * 299 + g * 587 + b * 114) / 1000
  return brillo > 140 ? '#000000' : '#ffffff'
}

function generarSVG(colores) {
  const alturaFranja = 100
  const ancho = 500
  const alto = alturaFranja * colores.length

  const franjas = colores.map((c, i) => {
    const y = i * alturaFranja
    const textColor = textoLegible(c.hex)
    return `
      <rect x="0" y="${y}" width="${ancho}" height="${alturaFranja}" fill="${c.hex}" />
      <text x="24" y="${y + alturaFranja / 2 + 8}" font-family="Arial, sans-serif" font-size="26" fill="${textColor}" font-weight="bold">${c.nombre}</text>
    `
  }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">${franjas}</svg>`
}

export default {
  command: ['color', 'colores', 'paleta'],
  category: 'tools',
  description: 'Detecta los colores dominantes de una foto y genera una paleta con nombres.',

  run: async ({ msg, sock }) => {
    const quoted = msg.quoted
    if (!quoted || quoted.type !== 'imageMessage') {
      return msg.reply('《✧》 Responde a una foto con *.color* para detectar sus colores.')
    }

    const id = crypto.randomBytes(4).toString('hex')
    const outputPath = path.join(tmpdir(), `paleta_${id}.png`)

    try {
      await msg.react('🕒')

      const buffer = await quoted.download()
      if (!buffer) return msg.reply('《✧》 No se pudo descargar la imagen.')

      const palette = await Vibrant.from(buffer).getPalette()

      const swatches = ['Vibrant', 'DarkVibrant', 'LightVibrant', 'Muted', 'DarkMuted', 'LightMuted']
      const coloresExtraidos = swatches
        .map(key => palette[key])
        .filter(Boolean)
        .map(sw => sw.hex)

      if (!coloresExtraidos.length) {
        return msg.reply('《✧》 No se pudieron detectar colores en esta imagen.')
      }

      const colores = await Promise.all(
        coloresExtraidos.map(async hex => ({
          hex,
          nombre: await nombreColor(hex)
        }))
      )

      const svg = generarSVG(colores)
      const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer()
      await writeFile(outputPath, pngBuffer)

      const listaTexto = colores.map(c => `• *${c.nombre}* (${c.hex})`).join('\n')

      await sock.sendMessage(
        msg.chat,
        {
          image: pngBuffer,
          caption: `《✧》 Colores detectados:\n\n${listaTexto}`
        },
        { quoted: msg }
      )

      await msg.react('✔️')
    } catch (e) {
      console.log(e)
      await msg.react('✖️')
      try { await msg.reply(`《✧》 No se pudo generar la paleta.\n> ${e.message}`) } catch {}
    } finally {
      try { await unlink(outputPath) } catch {}
    }
  }
}
