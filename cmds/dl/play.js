import ytsearch from "yt-search"
import fetch from "node-fetch"

const HASUMI = 'http://127.0.0.1:3100'
const HKEY = 'hasumibot'

async function audioHasumi(url) {
  try {
    const r = await fetch(
      `${HASUMI}/audio?query=${encodeURIComponent(url)}&key=${HKEY}`,
      { signal: AbortSignal.timeout(120000) }
    )

    if (!r.ok) return null

    const buffer = Buffer.from(await r.arrayBuffer())
    if (buffer.length < 10000) return null

    const mimetype = (r.headers.get('content-type') || 'audio/mp4').split(';')[0]

    return {
      buffer,
      mimetype,
      ext: mimetype.includes('mpeg') ? 'mp3' : 'm4a'
    }
  } catch (e) {
    console.error('[play hasumi]', e.message)
    return null
  }
}

export default {
  command: ["play", "mp3", "ytmp3", "ytaudio", "playaudio"],
  description: "Descarga el audio de un video de YouTube (por nombre o enlace).",
  category: "downloader",

  run: async ({ msg, sock, args }) => {
    try {
      if (!args[0]) {
        return msg.reply("《✧》Por favor, menciona el nombre o URL del video que deseas descargar")
      }

      const searchResult = await ytsearch(args.join(" "))
      const v = searchResult.videos?.[0]

      if (!v) {
        return msg.reply("《✧》No se encontró información del video.")
      }

      // Iniciar descarga inmediatamente
      const pAudio = audioHasumi(v.url)

      // Conservar toda la información del video
      const caption = `【　✿　】 _\`୨୧  Download\` ───── *${v.title}*_

> _✐ \`Canal\` ── ${v.author?.name || 'Desconocido'}_
> _ⴵ \`Duración\` ── ${v.seconds || ''}s_
> _✰ \`Vistas\` ── ${(v.views || 0).toLocaleString()}_
> _🜸 \`Enlace\` ── ${v.url}_

> _──  ִ    ۟  *¡Enviando audio, por favor espera!*_`

      // Avisar sin esperar la miniatura
      await sock.sendMessage(
        msg.chat,
        { text: caption },
        { quoted: msg }
      )

      // Enviar audio cuando Hasumi termine
      const a = await pAudio

      if (!a) {
        return msg.reply("《✧》No se pudo descargar el *audio*, intenta más tarde.")
      }

      await sock.sendMessage(
        msg.chat,
        {
          audio: a.buffer,
          mimetype: a.mimetype,
          fileName: `${v.title}.${a.ext}`,
          ptt: false
        },
        { quoted: msg }
      )

    } catch (e) {
      console.error('[play]', e)
      await msg.reply(msgglobal)
    }
  }
}
