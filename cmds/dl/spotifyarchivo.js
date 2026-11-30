import axios from 'axios'

export default {
  command: ['spotifyarchivo', 'sparchivo'],
  category: 'download',
  description: 'Descarga una canción de Spotify y la manda como archivo mp3 con su información.',
  uso: '_<canción|url>_',
  run: async ({ msg, sock, args }) => {
    try {
      if (!args[0]) {
        return msg.reply('✎ Por favor, menciona el nombre o URL de la canción que deseas descargar de Spotify')
      }
      const a = global.api
      const consulta = args.join(' ')
      let url, info, descarga = null

      if (/open\.spotify\.com\/track\//i.test(consulta)) {
        url = consulta
        const { data } = await axios.get(`${a.url}/dl/spotify`, { params: { url, key: a.key }, timeout: 60000 })
        if (!data?.status) return msg.reply('❖ No se pudo procesar el enlace de Spotify.')
        info = data.data
        descarga = data
      } else {
        const { data } = await axios.get(`${a.url}/search/spotify`, { params: { query: consulta, key: a.key }, timeout: 20000 })
        if (!data?.status || !data.data?.length) return msg.reply('❖ No se encontraron resultados en Spotify')
        info = data.data[0]
        url = info.url
      }

      const duracion = (!info.duration || String(info.duration).includes('NaN')) ? 'Desconocida' : info.duration

      const caption = `➪ Descargando › ${info.title || info.name}

> ✿⃘࣪◌ ֪ Artista › ${info.artist || ''}
> ✿⃘࣪◌ ֪ Álbum › ${info.album || ''}
> ✿⃘࣪◌ ֪ Fecha › ${info.publish || info.year || 'Desconocida'}
> ✿⃘࣪◌ ֪ Duración › ${duracion}
> ✿⃘࣪◌ ֪ Enlace › ${url || ''}

𐙚 ❀ ｡ ↻ El archivo se está enviando, espera un momento... ˙𐙚`

      const portada = info.image || info.cover
      try {
        if (portada) await sock.sendMessage(msg.chat, { image: { url: portada }, caption }, { quoted: msg })
        else await sock.sendMessage(msg.chat, { text: caption }, { quoted: msg })
      } catch {
        await sock.sendMessage(msg.chat, { text: caption }, { quoted: msg })
      }

      if (!descarga) {
        const r = await axios.get(`${a.url}/dl/spotify`, { params: { url, key: a.key }, timeout: 60000 })
        descarga = r.data
      }
      const dl = descarga?.data?.dl
      if (!descarga?.status || !dl) return msg.reply('❖ No se pudo descargar el audio de Spotify.')

      const audio = await axios.get(dl, { responseType: 'arraybuffer', timeout: 120000, maxContentLength: Infinity, maxBodyLength: Infinity })
      const titulo = String(descarga.data.title || info.title || info.name || 'music').replace(/[\\/:*?"<>|]/g, '').slice(0, 80)

      await sock.sendMessage(msg.chat, {
        document: Buffer.from(audio.data),
        mimetype: 'audio/mpeg',
        fileName: `${titulo}.mp3`
      }, { quoted: msg })
    } catch (e) { console.error('[spotifyarchivo]', e);
      console.error('sparchivo:', e.message)
      return msg.reply(msgglobal)
    }
  }
}
