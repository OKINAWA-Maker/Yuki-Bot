import axios from "axios"

const H = 'http://127.0.0.1:3100'
const K = 'hasumibot'

async function hasumiMedia(url) {
  try {
    const r = await axios.get(`${H}/media`, { params: { query: url, key: K }, responseType: 'arraybuffer', timeout: 150000, maxContentLength: Infinity, maxBodyLength: Infinity })
    const b = Buffer.from(r.data)
    return b.length > 10000 ? b : null
  } catch (e) { console.error('[ig hasumi]', e.message); return null }
}
async function hasumiInfo(url) {
  try {
    const r = await axios.get(`${H}/info`, { params: { query: url, key: K }, timeout: 40000 })
    return r.data?.status ? r.data.result : null
  } catch { return null }
}

const deco = (url, info) =>
  `ㅤ۟∩　ׅ　★ ໌　ׅ　🅘𝗇𝗌𝗍𝖺𝗀𝗋𝖺𝗆 🅓ownload　ᰙ\n\n` +
  `𖣣ֶㅤ֯⌗ ✿ ⬭ Título: ${String(info?.title || 'Instagram').slice(0, 100)}\n` +
  `𖣣ֶㅤ֯⌗ ★ ⬭ Autor: ${info?.uploader || info?.uploader_id || 'Desconocido'}\n` +
  `𖣣ֶㅤ֯⌗ ♡ ⬭ Likes: ${(info?.likes || 0).toLocaleString()}\n` +
  `𖣣ֶㅤ֯⌗ ꕥ ⬭ Comentarios: ${(info?.comments || 0).toLocaleString()}\n` +
  `𖣣ֶㅤ֯⌗ ❍ ⬭ Enlace: ${url}`

export default {
  command: ["instagram", "ig", "reel"],
  description: "Descarga videos y fotos de Instagram.",
  category: "downloader",

  run: async ({ msg, sock, args }) => {
    if (!args.length) return msg.reply("✎ Ingrese uno o varios enlaces de *Instagram*.")
    const urls = args.filter(arg => arg.match(/instagram\.com\/(p|reel|share|tv)\//))
    if (!urls.length) return msg.reply("✿ El enlace no parece *válido*.")

    for (const url of urls.slice(0, 10)) {
      try {
        // 1) Hasumi
        const [buf, info] = await Promise.all([hasumiMedia(url), hasumiInfo(url)])
        if (buf) {
          await sock.sendMessage(msg.chat, { video: buf, mimetype: "video/mp4", fileName: "instagram.mp4", caption: deco(url, info) }, { quoted: msg })
          continue
        }

        // 2) Respaldo: alya
        const { data } = await axios.get(`${api.url}/dl/instagram?url=${encodeURIComponent(url)}&key=${api.key}`)
        if (!data.status || !data.data?.dl) {
          console.log("IG: API sin datos ->", JSON.stringify(data))
          await sock.reply(msg.chat, "✿ No se pudo obtener el contenido.", msg)
          continue
        }
        const archivo = await axios.get(data.data.dl, { responseType: "arraybuffer" })
        await sock.sendMessage(msg.chat, { video: archivo.data, mimetype: "video/mp4", fileName: "instagram.mp4", caption: deco(url, null) }, { quoted: msg })
      } catch (e) {
        console.log("IG-ERROR:", e?.response?.data || e?.message || e)
        await sock.reply(msg.chat, "✿ Ocurrió un problema al procesar el enlace.", msg)
      }
    }
  }
}
