import { downloadContentFromMessage, extractMessageContent } from 'baileys'
import { spawn } from 'child_process'
import { writeFile, readFile, unlink } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'
import crypto from 'crypto'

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
  command: ['vozrobotica', 'robotvoice'],
  category: 'tools',
  description: 'Cambia la voz de un audio citado a un efecto robótico.',

  run: async ({ msg, sock }) => {
    const quoted = msg.quoted
    if (!quoted) {
      return msg.reply('《✧》 Responde a una nota de voz o audio con *.vozrobotica*.')
    }

    const id = crypto.randomBytes(4).toString('hex')
    const inputPath = path.join(tmpdir(), `voz_in_${id}.ogg`)
    const outputPath = path.join(tmpdir(), `voz_out_${id}.mp3`)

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

      const filtroRobot = 'asetrate=44100*0.9,aresample=44100,atempo=1.1,aecho=0.8:0.88:60:0.4'
      await ejecutarFfmpeg(inputPath, outputPath, filtroRobot)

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
