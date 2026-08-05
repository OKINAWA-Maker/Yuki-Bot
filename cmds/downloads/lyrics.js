import axios from 'axios'

export default {
  command: ['lyrics', 'lyric', 'letra'],
  category: 'search',
  description: 'Buscar la letra de una canción.',

  run: async ({ msg, sock, args, usedPrefix, command }) => {
    try {
      if (!args[0]) {
        return msg.reply(
          `《✧》Escribe el nombre de una canción.\n\nEjemplo:\n${usedPrefix}lyrics phonk para papear a teylor`
        )
      }

      const query = args.join(' ')

      const response = await axios.get(
        `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`
      )

      const song = response.data?.[0]

      if (!song) {
        return msg.reply('《✧》No encontré ninguna canción con ese nombre.')
      }

      const lyrics = song.plainLyrics || song.syncedLyrics

      if (!lyrics) {
        throw new Error('No hay letra disponible para esta canción.')
      }

      const title = song.trackName || 'Desconocido'
      const artist = song.artistName || 'Desconocido'
      const album = song.albumName || 'Desconocido'

      let image = null
      let year = 'Desconocido'

      try {
        const cover = await axios.get(
          `https://itunes.apple.com/search?term=${encodeURIComponent(title + ' ' + artist)}&entity=song&limit=1`
        )

        const result = cover.data.results?.[0]

        image = result?.artworkUrl100
          ?.replace('100x100', '600x600') || null

        year = result?.releaseDate?.split('-')[0] || 'Desconocido'

      } catch {}

      const caption = `*「✿」Lyrics*

❖ Título › *${title}*
✦ Artista › *${artist}*
✿ Álbum › *${album}*
✧ Lanzamiento › *${year}*
➜ Fuente › *LRCLIB*`

      if (image) {
        try {
          await sock.sendMessage(
            msg.chat,
            {
              image: { url: image },
              caption
            },
            { quoted: msg }
          )
        } catch {
          await msg.reply(caption)
        }
      } else {
        await msg.reply(caption)
      }

      const cleanLyrics = lyrics
        .replace(/\r/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()

      const maxLength = 3500

      for (let i = 0; i < cleanLyrics.length; i += maxLength) {
        const part = cleanLyrics.slice(i, i + maxLength)

        await msg.reply(
          `${i === 0 ? '*「✿」Letra*\n\n' : ''}${part}`
        )
      }

    } catch (e) {
      console.error(e)

      await msg.reply(
        `> Error ejecutando *${usedPrefix + command}*.\n> ${e.message}`
      )
    }
  }
}
