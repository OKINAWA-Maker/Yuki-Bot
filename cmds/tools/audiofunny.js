import { downloadContentFromMessage, extractMessageContent } from 'baileys'
import { spawn } from 'child_process'
import { writeFile, readFile, unlink } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'
import crypto from 'crypto'

const VOCES = {
  chipmunk: 'asetrate=44100*1.6,aresample=44100,atempo=0.85',
  grave: 'asetrate=44100*0.65,aresample=44100,atempo=1.3',
  eco: 'aecho=0.8:0.9:1000:0.3',
  robot: 'asetrate=44100*0.9,aresample=44100,atempo=1.1,aecho=0.8:0.88:60:0.4'
}

function ejecutarFfmpeg(inputPath, outputPath, filtro) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', ['-y', '-i', inputPath, '-filter:a', filtro, outputPath])
    let stderr = ''
    ffmpeg.stderr.on('data', (d) => { stderr += d.toString() })
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`ffmpeg salió con código ${code}: ${stderr.slice(-300)}`))
    })
  })
}

export default {
  command: ['audiofunny', 'vozgraciosa'],
  category: 'tools',
  description: 'Cambia la voz de un audio citado (chipmunk, grave, eco, robot).',

  run: async ({ msg, sock, args }) => {
    const quoted = msg.quoted
    if (!quoted) {
      return msg.reply(
        '《✧》 Responde a una nota de voz o audio con *.audiofunny [voz]*\n' +
        `Voces disponibles: ${Object.keys(VOCES).join(', ')}\n` +
        'Ejemplo: *.audiofunny chipmunk*'
      )
    }

    let voz = (args[0] || '').toLowerCase()
    if (!VOCES[voz]) {
      const claves = Object.keys(VOCES)
      voz = claves[Math.floor(Math.random() * claves.length)]
    }

    const id = crypto.randomBytes(4).toString('hex')
    const inputPath = path.join(tmpdir(), `fun_in_${id}.ogg`)
    const outputPath = path.join(tmpdir(), `fun_out_${id}.mp3`)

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
      await ejecutarFfmpeg(inputPath, outputPath, VOCES[voz])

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
      try { await msg.reply(`《✧》 No se pudo procesar el audio.\n> ${e.message}`) } catch {}
    } finally {
      try { await unlink(inputPath) } catch {}
      try { await unlink(outputPath) } catch {}
    }
  }
}
