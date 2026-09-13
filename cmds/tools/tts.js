import googleTTS from 'google-tts-api'

// Códigos de idioma soportados como primer argumento opcional
const IDIOMAS = [
  'es', 'en', 'fr', 'de', 'it', 'pt',
  'ja', 'ko', 'zh-CN', 'ru', 'ar', 'hi'
]

const MAX_CHARS = 600

export default {
  command: ['tts', 'texttovoice', 'decir'],
  category: 'tools',
  description: 'Convierte texto a voz (nota de voz).',

  run: async ({ msg, sock, args }) => {
    try {
      if (!args.length) {
        return msg.reply(
          '《✧》 Escribe el texto que quieres convertir a voz.\n' +
          'Ejemplo: *.tts Hola, como estas*\n' +
          'Con idioma: *.tts en Hello there*\n\n' +
          `Idiomas disponibles: ${IDIOMAS.join(', ')}`
        )
      }

      let idioma = 'es'
      let textoArgs = args

      // Si el primer argumento es un código de idioma válido, se usa
      if (IDIOMAS.includes(args[0].toLowerCase())) {
        idioma = args[0].toLowerCase()
        textoArgs = args.slice(1)
      }

      const texto = textoArgs.join(' ').trim()

      if (!texto) {
        return msg.reply('《✧》 Escribe el texto que quieres convertir a voz.')
      }

      if (texto.length > MAX_CHARS) {
        return msg.reply(
          `《✧》 El texto es muy largo (máximo ${MAX_CHARS} caracteres, enviaste ${texto.length}).`
        )
      }

      // Google TTS limita ~200 caracteres por petición,
      // así que el texto se puede dividir en varios "chunks" de audio.
      const urls = googleTTS.getAllAudioUrls(texto, {
        lang: idioma,
        slow: false,
        host: 'https://translate.google.com'
      })

      // Descargar cada fragmento de audio y unirlos en un solo buffer
      const buffers = []
      for (const item of urls) {
        const res = await fetch(item.url)
        if (!res.ok) throw new Error(`Fallo al descargar audio (${res.status})`)
        const arrayBuffer = await res.arrayBuffer()
        buffers.push(Buffer.from(arrayBuffer))
      }

      const audioBuffer = Buffer.concat(buffers)

      await sock.sendMessage(
        msg.chat,
        {
          audio: audioBuffer,
          mimetype: 'audio/mpeg',
          ptt: true // true = se envía como nota de voz, false = como archivo de audio
        },
        { quoted: msg }
      )

    } catch (e) {
      console.log(e)
      try {
        await msg.reply(
          `《✧》 No se pudo generar el audio.\n> ${e.message}`
        )
      } catch {}
    }
  }
}

