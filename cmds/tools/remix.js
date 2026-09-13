import { downloadContentFromMessage, extractMessageContent } from 'baileys'
import { spawn } from 'child_process'
import { writeFile, readFile, unlink } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'
import crypto from 'crypto'

const BEATS_DIR = path.join(process.cwd(), 'assets', 'beats')
const BEATS = ['trap', 'lofi', 'reggaeton']

function ejecutarFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', args)
    let stderr = ''
    ffmpeg.stderr.on('data', (d) => { stderr += d.toString() })
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`ffmpeg salió con código ${code}: ${stderr.slice(-300)}`))
    })
  })
}

export default {
  command: ['remix'],
  category: 'tools',
  description: 'Mezcla un audio citado con un beat (trap, lofi, reggaeton).',

  run: async ({ msg, sock, args }) => {
    const quoted = msg.quoted
    if (!quoted) {
      return msg.reply(
        '《✧》 Responde a una nota de voz o audio con *.remix [beat]*\n' +
        `Beats disponibles: ${BEATS.join(', ')}\n` +
        'Ejemplo: *.remix trap*'
      )
    }

    let beat = (args[0] || '').toLowerCase()
    if (!BEATS.includes(beat)) {
      beat = BEATS[Math.floor(Math.random() * BEATS.length)]
    }
    const beatPath = path.join(BEATS_DIR, `${beat}.mp3`)

    const id = crypto.randomBytes(4).toString('hex')
    const inputPath = path.join(tmpdir(), `remix_in_${id}.ogg`)
    const outputPath = path.join(tmpdir(), `remix_out_${id}.mp3`)

    try {
      const content = extractMessageContent(quoted.message || quoted)
      if (!content) return msg.reply('《✧》 No se pudo extraer el contenido.')

      const messageType = Object.keys(content)[0]
      if (!/audio/i.test(messageType)) {
        return msg.reply('《✧》 Eso no es un audio. Responde a una nota de voz o audio.')
      }

      const mediaMessage = content[messageType]
      const stream = await downloadContentFromMessage(mediaMessage, 'audio')
      if (!stream) return msg.reply('《✧》 No se pudo descargar el audio.')

      let buffer = Buffer.from([])
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk])

      await msg.react('🕒')
      await writeFile(inputPath, buffer)

      // Mezcla: audio original a volumen normal + beat en loop de fondo más bajo,
      // recortado a la duración del audio original ("shortest")
      await ejecutarFfmpeg([
        '-y',
        '-i', inputPath,
        '-stream_loop', '-1', '-i', beatPath,
        '-filter_complex',
        '[0:a]volume=1.0[voz];[1:a]volume=0.35[beat];[voz][beat]amix=inputs=2:duration=first:dropout_transition=0[out]',
        '-map', '[out]',
        outputPath
      ])

      const outputBuffer = await readFile(outputPath)

      await sock.sendMessage(
        msg.chat,
        { audio: outputBuffer, mimetype: 'audio/mpeg', ptt: true },
        { quoted: msg }
      )

      await msg.react('✔️')
    } catch (e) {
      console.log(e)
      await msg.react('✖️')
      try { await msg.reply(`《✧》 No se pudo generar el remix.\n> ${e.message}`) } catch {}
    } finally {
      try { await unlink(inputPath) } catch {}
      try { await unlink(outputPath) } catch {}
    }
  }
}
