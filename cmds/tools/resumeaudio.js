import axios from 'axios'
import fs from 'fs/promises'
import path from 'path'
import os from 'os'

const API_TOKEN = 'f27ddd7ec8da48cfbcecf6acd9ac4f11'
const MAX_DURATION = 900 // 15 minutos en segundos

export default {
  command: ['resumeaudio', 'audiosum', 'summarizeaudio'],
  category: 'tools',
  description: 'Transcribe y resume un audio o video largo.',
  run: async ({ msg, usedPrefix, command }) => {
    let file = null
    try {
      const quoted = msg.quoted
      if (!quoted) {
        return msg.reply(
          '《✧》Responde a un audio o video para resumirlo.'
        )
      }

      const type = quoted.type
      if (!['audioMessage', 'videoMessage', 'documentMessage'].includes(type)) {
        return msg.reply(
          '《✧》El mensaje citado debe contener un audio o video.'
        )
      }

      // Verifica duración si el mensaje trae ese dato (audioMessage/videoMessage suelen tenerlo)
      const seconds = quoted.msg?.seconds || quoted.seconds || 0
      if (seconds > MAX_DURATION) {
        return msg.reply(
          `《✧》El audio es demasiado largo. Máximo permitido: ${MAX_DURATION / 60} minutos.`
        )
      }

      const buffer = await quoted.download()
      if (!buffer) {
        throw new Error('No se pudo descargar el archivo.')
      }

      file = path.join(os.tmpdir(), `audio-${Date.now()}.mp3`)
      await fs.writeFile(file, buffer)

      await msg.reply('《✧》Transcribiendo y resumiendo, espera un momento...')

      const uploadRes = await axios.post(
        'https://api.assemblyai.com/v2/upload',
        await fs.readFile(file),
        { headers: { authorization: API_TOKEN } }
      )
      const audioUrl = uploadRes.data.upload_url

      const transcriptRes = await axios.post(
        'https://api.assemblyai.com/v2/transcript',
        {
          audio_url: audioUrl,
          summarization: true,
          summary_model: 'informative',
          summary_type: 'bullets',
          language_detection: true
        },
        { headers: { authorization: API_TOKEN } }
      )
      const transcriptId = transcriptRes.data.id

      let result
      let attempts = 0
      const maxAttempts = 40 // ~2 minutos de espera máxima en polling

      while (attempts < maxAttempts) {
        const pollRes = await axios.get(
          `https://api.assemblyai.com/v2/transcript/${transcriptId}`,
          { headers: { authorization: API_TOKEN } }
        )
        result = pollRes.data
        if (result.status === 'completed' || result.status === 'error') break
        await new Promise((r) => setTimeout(r, 3000))
        attempts++
      }

      if (!result || result.status !== 'completed') {
        throw new Error(result?.error || 'La transcripción tardó demasiado o falló.')
      }

      const text = `*「✿」Resumen de audio*
✦ Resumen ›
${result.summary || 'No se pudo generar un resumen.'}

➜ Transcripción completa › ${result.text?.length > 300 ? result.text.slice(0, 300) + '...' : result.text}`

      await msg.reply(text)

    } catch (e) {
      console.error(e)
      await msg.reply(
        `> Error ejecutando *${usedPrefix + command}*.\n> ${e.message}`
      )
    } finally {
      if (file) {
        try {
          await fs.unlink(file)
        } catch {}
      }
    }
  }
}
