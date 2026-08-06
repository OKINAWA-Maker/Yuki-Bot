import yts from 'yt-search'
import { getBuffer } from '#serialize'

global.spotifyResults = global.spotifyResults || new Map()

export default {
  command: ['spotify'],
  category: 'downloads',
  description: 'Buscar canción de Spotify.',

  run: async ({ msg, sock, args }) => {
    if (!args[0]) {
      return msg.reply(
`《✧》 Ingresa el nombre de una canción.

Ejemplo:
.spotify After Dark`
      )
    }

    try {
      const query = args.join(' ')

      const search = await yts(query)

      const song = search.videos?.[0]

      if (!song) {
        return msg.reply('《✧》 No encontré ninguna canción.')
      }

      global.spotifyResults.set(msg.chat, {
        title: song.title,
        author: song.author?.name || 'Desconocido',
        url: song.url,
        thumbnail: song.thumbnail
      })

      const img = song.thumbnail
        ? await getBuffer(song.thumbnail)
        : null

      const caption =
`「✿」 *Spotify*

❖ *Título:* ${song.title}
✦ *Artista:* ${song.author?.name || 'Desconocido'}

━━━━━━━━━━━━━━

Selecciona una opción:`

      const buttons = [
        {
          buttonId: 'spotify_audio',
          buttonText: {
            displayText: '🎧 Audio'
          },
          type: 1
        },
        {
          buttonId: 'spotify_video',
          buttonText: {
            displayText: '🎬 Video'
          },
          type: 1
        },
        {
          buttonId: 'spotify_lyrics',
          buttonText: {
            displayText: '🎤 Letra'
          },
          type: 1
        }
      ]

      if (img) {
        await sock.sendMessage(
          msg.chat,
          {
            image: img,
            caption,
            buttons,
            headerType: 4
          },
          {
            quoted: msg
          }
        )
      } else {
        await sock.sendMessage(
          msg.chat,
          {
            text: caption,
            buttons,
            headerType: 1
          },
          {
            quoted: msg
          }
        )
      }

    } catch (e) {
      console.error(e)

      await msg.reply(
`《✧》 Error al buscar Spotify.

${e.message}`
      )
    }
  }
}
