import axios from "axios"

// Comprueba que la URL realmente sea una imagen que se pueda descargar
const esImagen = async (url) => {
  try {
    const r = await axios.get(url, {
      headers: { Range: "bytes=0-1023" },
      responseType: "arraybuffer",
      timeout: 7000,
      validateStatus: (s) => s === 200 || s === 206
    })
    return String(r.headers["content-type"] || "").startsWith("image/")
  } catch {
    return false
  }
}

const primeraValida = async (result) => {
  for (const u of [result.hd, result.url]) {
    if (u && (await esImagen(u))) return u
  }
  return null
}

const armarCaption = (result) =>
  `ꕥ ꨩᰰ𑪐𑂺 ˳ ׄ 𝖯𝗂𝗇𝗍𝖾𝗋𝖾𝗌𝗍 𝖲𝖾𝖺𝗋𝖼𝗁 ࣭𑁯ᰍ   ̊ ܃܃\n\n` +
  `${result.title ? `𖣣ֶㅤ֯⌗ ✿ ⬭ Título › *${result.title}*\n` : ""}` +
  `${result.description ? `𖣣ֶㅤ֯⌗ ❀ ⬭ Descripción › *${result.description}*\n` : ""}` +
  `${result.full_name ? `𖣣ֶㅤ֯⌗ ❑ ⬭ Autor › *${result.full_name}*\n` : ""}` +
  `${result.likes ? `𖣣ֶㅤ֯⌗ ♡ ⬭ Likes › *${result.likes}*\n` : ""}` +
  `${result.created ? `𖣣ֶㅤ֯⌗ ✤ ⬭ Publicado › *${result.created}*` : ""}`

export default {
  command: ["pinterest", "pin"],
  description: "Busca imágenes en Pinterest y manda 10 fotos.",
  category: "search",
  run: async ({ msg, sock, args }) => {
    const text = args.join(" ").trim()
    const isPinterestUrl = /^https?:\/\//.test(text)

    if (!text) {
      return msg.reply(
        `✿ Ingresa un *término* de búsqueda o un enlace de *Pinterest*.`
      )
    }

    try {
      if (isPinterestUrl) {
        const pinterestUrl = `${api.url}/dl/pinterest?url=${encodeURIComponent(text)}&key=${api.key}`
        const ress = await axios.get(pinterestUrl, { timeout: 20000 })
        const { data: result } = ress.data
        const mediaType = ["image", "video"].includes(result.type) ? result.type : "document"

        await sock.sendMessage(
          msg.chat,
          { [mediaType]: { url: result.dl }, caption: null },
          { quoted: msg }
        )
        return
      }

      const pinterestAPI = `${api.url}/search/pinterest?query=${encodeURIComponent(text)}&key=${api.key}`
      const res = await axios.get(pinterestAPI, { timeout: 20000 })
      const results = res.data?.data

      if (!results || results.length === 0) {
        return msg.reply(`✿ No se encontraron resultados para *${text}*`)
      }

      // Solo se mandan las imágenes que de verdad se pueden descargar
      const candidatos = results.slice(0, 12)
      const urls = await Promise.all(candidatos.map(primeraValida))
      const medias = candidatos
        .map((r, i) => (urls[i] ? { type: "image", data: { url: urls[i] }, caption: armarCaption(r) } : null))
        .filter(Boolean)
        .slice(0, 10)

      if (!medias.length) {
        return msg.reply(`✿ Encontré resultados para *${text}*, pero ninguna imagen se pudo descargar. Prueba con otra búsqueda.`)
      }

      if (medias.length === 1) {
        return await sock.sendMessage(
          msg.chat,
          { image: medias[0].data, caption: medias[0].caption },
          { quoted: msg }
        )
      }

      try {
        await sock.sendAlbumMessage(msg.chat, medias, { quoted: msg })
      } catch (err) {
        console.error("[pin] falló el álbum, mando una por una:", err?.message)
        let enviadas = 0
        for (const m of medias.slice(0, 5)) {
          try {
            await sock.sendMessage(msg.chat, { image: m.data, caption: m.caption }, { quoted: msg })
            enviadas++
          } catch (e2) {
            console.error("[pin] imagen falló:", e2?.message)
          }
        }
        if (!enviadas) throw err
      }
    } catch (e) {
      console.error("[pin] error:", e?.response?.status, e?.message)
      await sock.reply(msg.chat, msgglobal, msg)
    }
  },
}
