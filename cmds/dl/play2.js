import yts from 'yt-search'
import fetch from 'node-fetch'
import { getBuffer } from '#serialize'

const HASUMI = 'http://127.0.0.1:3100'
const HKEY = 'hasumibot'

async function videoHasumi(url) {
  try {
    const r = await fetch(`${HASUMI}/video?query=${encodeURIComponent(url)}&key=${HKEY}`, { signal: AbortSignal.timeout(180000) })
    if (!r.ok) return null
    const buffer = Buffer.from(await r.arrayBuffer())
    return buffer.length > 10000 ? buffer : null
  } catch (e) { console.error('[play2 hasumi]', e.message); return null }
}

async function videoAlya(url) {
  for (const calidad of [480, 360]) {
    const res = await fetch(`${api.url}/dl/ytmp4?url=${encodeURIComponent(url)}&quality=${calidad}&key=${api.key}`)
      .then(r => r.json()).catch(() => null)
    if (res?.status && res.data?.dl) return res.data.dl
  }
  return null
}

export default {
  command: ['play2', 'mp4', 'ytmp4', 'ytvideo', 'playvideo'],
  description: 'Descarga un video de YouTube (por nombre o enlace).',
  category: 'downloader',
  run: async ({ msg, sock, args }) => {
    try {
      if (!args[0]) return msg.reply('《✧》Por favor, menciona el nombre o URL del video que deseas descargar')

      const text = args.join(' ')
      const videoMatch = text.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/))([a-zA-Z0-9_-]{11})/)
      const query = videoMatch ? 'https://youtu.be/' + videoMatch[1] : text

      const search = await yts(query)
      const videoInfo = videoMatch
        ? search.videos.find(v => v.videoId === videoMatch[1]) || search.all[0]
        : search.all[0]
      if (!videoInfo) return msg.reply('《✧》 No se encontró información del video.')

      const url = videoInfo.url
      const title = videoInfo.title

      // La descarga empieza YA, en paralelo a la tarjeta
      const pVideo = videoHasumi(url)

      const caption = `【　✿　】 _\`୨୧  Download\` ───── *${title}*_

> _✐ \`Canal\` ── ${videoInfo.author?.name || 'Desconocido'}_
> _ⴵ \`Duración\` ── ${videoInfo.timestamp || ''}_
> _✰ \`Vistas\` ── ${(videoInfo.views || 0).toLocaleString()}_
> _🜸 \`Enlace\` ── ${url}_

> _──  ִ    ۟  *¡Enviando video, por favor espera!*_`
      try {
        const thumb = await getBuffer(videoInfo.image)
        await sock.sendMessage(msg.chat, { image: thumb, caption }, { quoted: msg })
      } catch {
        await sock.sendMessage(msg.chat, { text: caption }, { quoted: msg })
      }

      let video = await pVideo
      if (!video) {
        const dl = await videoAlya(url)
        if (dl) video = { url: dl }
      }
      if (!video) return msg.reply('《✧》 No se pudo descargar el *video*, intenta más tarde.')

      await sock.sendMessage(msg.chat, { video, fileName: `${title}.mp4`, mimetype: 'video/mp4' }, { quoted: msg })
    } catch (e) { console.error('[play2]', e); await msg.reply(msgglobal) }
  }
}
