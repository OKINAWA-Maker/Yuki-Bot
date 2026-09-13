import googleTTS from 'google-tts-api'
import axios from 'axios'

const MAX_CHARS = 600

function isBadResponse(text) {
  if (!text || typeof text !== 'string') return true
  const t = text.trim().toLowerCase()
  return t === '' || t === 'error: no response' || t.startsWith('error:')
}

async function pedirRimaIA(palabra1, palabra2) {
  const prompt = `Escribe una estrofa de rap corta (4 líneas, estilo freestyle callejero, en español) que use obligatoriamente las palabras "${palabra1}" y "${palabra2}". No agregues explicaciones, títulos ni comillas, solo el texto de la rima lista para leerse en voz alta.`

  let responseText = null

  try {
    const res = await axios.post('https://ai.siputzx.my.id', {
      content: prompt,
      prompt: 'Eres un generador de rimas de rap en español, directo y creativo.',
      model: 'gemini'
    })
    if (!isBadResponse(res.data?.result)) responseText = res.data.result
  } catch (e) {}

  if (!responseText) {
    try {
      const res = await fetch(`${global.APIs.yuki.url}/ai/gptprompt?text=${encodeURIComponent(prompt)}&prompt=${encodeURIComponent('Eres un generador de rimas de rap en español.')}&key=${global.APIs.yuki.key}`)
      const json = await res.json()
      const candidate = json?.result?.text ?? json?.result ?? json?.results ?? null
      if (!isBadResponse(candidate)) responseText = candidate
    } catch (e) {}
  }

  if (!responseText) {
    try {
      const res = await fetch(`${global.APIs.delirius.url}/ia/gptprompt?text=${encodeURIComponent(prompt)}&prompt=${encodeURIComponent('Eres un generador de rimas de rap en español.')}`)
      const json = await res.json()
      const candidate = json?.status ? json?.data : null
      if (!isBadResponse(candidate)) responseText = candidate
    } catch (e) {}
  }

  return responseText
}

export default {
  command: ['rap'],
  category: 'tools',
  description: 'Genera una rima de rap con IA usando dos palabras y la envía como nota de voz.',

  run: async ({ msg, sock, usedPrefix, command, args }) => {
    try {
      if (args.length < 2) {
        return msg.reply(
          `《✧》 Escribe dos palabras para la rima.\n` +
          `Ejemplo: *${usedPrefix + command} corona persona*`
        )
      }

      const palabra1 = args[0]
      const palabra2 = args[1]

      await msg.react('🕒')

      const texto = await pedirRimaIA(palabra1, palabra2)

      if (!texto) {
        await msg.react('❌')
        return msg.reply('《✧》 No se pudo generar la rima, intenta de nuevo.')
      }

      const clean = texto.trim()

      if (clean.length > MAX_CHARS) {
        await msg.react('❌')
        return msg.reply(`《✧》 La rima generada es muy larga (máximo ${MAX_CHARS} caracteres).`)
      }

      const urls = googleTTS.getAllAudioUrls(clean, {
        lang: 'es',
        slow: false,
        host: 'https://translate.google.com'
      })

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
          ptt: true
        },
        { quoted: msg }
      )

      await msg.react('✔️')

    } catch (e) {
      console.log(e)
      await msg.react('❌')
      try {
        await msg.reply(
          `《✧》 No se pudo generar el rap.\n> ${e.message}`
        )
      } catch {}
    }
  }
}
