import db from "#db"
import axios from "axios"

const H = 'http://127.0.0.1:3100'
const K = 'hasumibot'

async function hasumiMedia(url, mp3) {
  try {
    const r = await axios.get(`${H}/${mp3 ? 'mp3' : 'media'}`, { params: { query: url, key: K }, responseType: 'arraybuffer', timeout: 150000, maxContentLength: Infinity, maxBodyLength: Infinity })
    const b = Buffer.from(r.data)
    return b.length > 10000 ? b : null
  } catch (e) { console.error('[tiktok hasumi]', e.message); return null }
}
async function hasumiInfo(url) {
  try {
    const r = await axios.get(`${H}/info`, { params: { query: url, key: K }, timeout: 40000 })
    return r.data?.status ? r.data.result : null
  } catch { return null }
}

export default {
  command: ["tiktok", "tt"],
  description: "Descarga videos de TikTok.",
  category: "downloader",
  isSocket: true,
  run: async ({ msg, sock, args, command }) => {
    if (!args.length) return msg.reply("✿ Ingresa un término o enlace de TikTok.")

    const isMp3 = args.includes("--mp3")
    const urls = args.filter(arg => arg.includes("tiktok.com"))

    const buildCaption = (data) => {
      const { title = "Sin título", author = {}, stats = {}, music = {}, music_info = {}, duration, id, link } = data
      const tiktokLink = link || `https://www.tiktok.com/@${author.unique_id || "unknown"}/video/${id}`
      return (
        `ㅤ۟∩　ׅ　★ ໌　ׅ　🅣𝗂𝗄𝖳𝗈𝗸 🅓ownload　ᰙ\n\n` +
        `𖣣ֶㅤ֯⌗ ✿ ⬭ Título: ${title}\n` +
        `𖣣ֶㅤ֯⌗ ★ ⬭ Autor: ${author.nickname || author.unique_id || "Desconocido"}\n` +
        `𖣣ֶㅤ֯⌗ ❖ ⬭ Duración: ${duration || music_info?.duration || music?.duration || "N/A"}\n` +
        `𖣣ֶㅤ֯⌗ ♡ ⬭ Likes: ${(stats.likes || 0).toLocaleString()}\n` +
        `𖣣ֶㅤ֯⌗ ꕥ ⬭ Comentarios: ${(stats.comments || 0).toLocaleString()}\n` +
        `𖣣ֶㅤ֯⌗ ❒ ⬭ Vistas: ${(stats.views || stats.plays || 0).toLocaleString()}\n` +
        `𖣣ֶㅤ֯⌗ ☄︎ ⬭ Compartidos: ${(stats.shares || 0).toLocaleString()}\n` +
        `𖣣ֶㅤ֯⌗ ❍ ⬭ Enlace: ${tiktokLink}\n` +
        `𖣣ֶㅤ֯⌗ ❖ ⬭ Audio: ${(music?.title || music_info?.title) ? (music.title || music_info.title) + " -" : "Desconocido"} ${(music?.author || music_info?.author || "")}`
      )
    }

    if (urls.length) {
      const url = urls[0]
      try {
        // 1) Hasumi: video/audio e info en paralelo
        const [buf, info] = await Promise.all([hasumiMedia(url, isMp3), hasumiInfo(url)])
        if (buf) {
          const data = {
            title: info?.title || "TikTok", link: url, id: info?.id,
            author: { nickname: info?.uploader, unique_id: info?.uploader_id },
            stats: { likes: info?.likes, comments: info?.comments, views: info?.views, shares: info?.shares },
            duration: info?.duration ? info.duration + 's' : undefined,
            music: { title: info?.track, author: info?.artist }
          }
          const caption = buildCaption(data)
          if (isMp3) {
            if (info?.thumbnail) await sock.sendMessage(msg.chat, { image: { url: info.thumbnail }, caption }, { quoted: msg }).catch(() => {})
            await sock.sendMessage(msg.chat, { audio: buf, mimetype: "audio/mpeg", fileName: `${data.title}.mp3` }, { quoted: msg })
          } else {
            await sock.sendMessage(msg.chat, { video: buf, mimetype: "video/mp4", caption }, { quoted: msg })
          }
          return
        }

        // 2) Respaldo: alya
        const apiUrl = isMp3
          ? `${api.url}/dl/tiktokmp3?url=${encodeURIComponent(url)}&key=${api.key}`
          : `${api.url}/dl/tiktok?url=${url}&key=${api.key}`
        const data = (await axios.get(apiUrl)).data.data
        if (!data) return msg.reply(`✿ No se encontraron resultados para: ${url}`)
        const caption = buildCaption(data)
        if (isMp3) {
          await sock.sendMessage(msg.chat, { image: { url: data.thumbnail }, caption }, { quoted: msg })
          await sock.sendMessage(msg.chat, { audio: { url: data.dl }, mimetype: "audio/mpeg", fileName: `${data.title || "audio"}.mp3`, ptt: true }, { quoted: msg })
        } else {
          await sock.sendMessage(msg.chat, { [data.type || "video"]: { url: data.dl }, caption }, { quoted: msg })
        }
      } catch (e) {
        console.error(e)
        await msg.reply(msgglobal)
      }
      return
    }

    // Búsqueda por texto: solo alya
    const query = args.filter(a => a !== "--mp3").join(" ")
    if (!query) return msg.reply("✿ Ingresa un término de búsqueda.")

    try {
      const res = await axios.get(`${api.url}/search/tiktok?query=${encodeURIComponent(query)}&key=${api.key}`)
      const results = res.data.result
      if (!results || results.length === 0) return msg.reply(`❖ No se encontraron resultados para: ${query}`)

      if (isMp3) {
        const chosen = results[0]
        const tiktokUrl = `https://www.tiktok.com/@${chosen.author.unique_id}/video/${chosen.id}`
        const buf = await hasumiMedia(tiktokUrl, true)
        const info = buf ? await hasumiInfo(tiktokUrl) : null
        if (buf) {
          const caption = buildCaption(chosen)
          await sock.sendMessage(msg.chat, { image: { url: info?.thumbnail || chosen.thumbnail }, caption }, { quoted: msg }).catch(() => {})
          await sock.sendMessage(msg.chat, { audio: buf, mimetype: "audio/mpeg", fileName: `${chosen.title || "audio"}.mp3` }, { quoted: msg })
          return
        }
        const data = (await axios.get(`${api.url}/dl/tiktokmp3?url=${encodeURIComponent(tiktokUrl)}&key=${api.key}`)).data.data
        if (!data) return msg.reply("✿ No se pudo obtener el audio de este video.")
        await sock.sendMessage(msg.chat, { image: { url: data.thumbnail }, caption: buildCaption(data) }, { quoted: msg })
        await sock.sendMessage(msg.chat, { audio: { url: data.dl }, mimetype: "audio/mpeg", fileName: `${data.title || "audio"}.mp3` }, { quoted: msg })
        return
      }

      const medias = results.slice(0, 5).map(item => ({ type: "video", data: { url: item.dl }, caption: buildCaption(item) }))
      if (medias.length) await sock.sendAlbumMessage(msg.chat, medias, { quoted: msg })
      else await msg.reply("✿ No se pudieron procesar los resultados.")
    } catch (e) {
      console.error(e)
      await msg.reply(msgglobal)
    }
  },
}
