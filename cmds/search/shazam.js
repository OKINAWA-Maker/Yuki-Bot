import axios from 'axios'
import FormData from 'form-data'
import fs from 'fs/promises'
import path from 'path'
import os from 'os'

const API_TOKEN = 'e405e31f4d634955c49a9ab4ee697ad1'

export default {
  command: ['shazam', 'whatmusic', 'identificar'],
  category: 'search',
  description: 'Identificar una canción desde audio o video.',

  run: async ({ msg, sock, usedPrefix, command }) => {
    let file = null

    try {
      const quoted = msg.quoted

      if (!quoted) {
        return msg.reply(
          '《✧》Responde a un audio o video para identificar la canción.'
        )
      }

      const type = quoted.type

      if (
        ![
          'audioMessage',
          'videoMessage',
          'documentMessage'
        ].includes(type)
      ) {
        return msg.reply(
          '《✧》El mensaje citado debe contener un audio o video.'
        )
      }

      const buffer = await quoted.download()

      if (!buffer) {
        throw new Error('No se pudo descargar el archivo.')
      }

      file = path.join(
        os.tmpdir(),
        `music-${Date.now()}.mp3`
      )

      await fs.writeFile(file, buffer)

      const form = new FormData()

      form.append('api_token', API_TOKEN)
      form.append('return', 'apple_music,spotify')

      form.append(
        'file',
        await fs.readFile(file),
        {
          filename: 'audio.mp3'
        }
      )

      const { data } = await axios.post(
        'https://api.audd.io/',
        form,
        {
          headers: form.getHeaders()
        }
      )

      if (
        !data ||
        data.status !== 'success' ||
        !data.result
      ) {
        return msg.reply(
          '《✧》No pude identificar la canción.'
        )
      }

      const song = data.result

      const title = song.title || 'Desconocido'
      const artist = song.artist || 'Desconocido'
      const album = song.album || 'Desconocido'

      const image =
        song.spotify?.album?.images?.[0]?.url ||
        song.apple_music?.artwork?.url
          ?.replace('{w}', '500')
          ?.replace('{h}', '500') ||
        null

      const url =
        song.song_link ||
        song.spotify?.external_urls?.spotify ||
        'No disponible'

      const text = `*「✿」Shazam*

❖ Canción › *${title}*
✦ Artista › *${artist}*
✿ Álbum › *${album}*
➜ Fuente › *AudD*
➜ Enlace › ${url}`

      if (image) {
        await sock.sendMessage(
          msg.chat,
          {
            image: {
              url: image
            },
            caption: text
          },
          {
            quoted: msg
          }
        )
      } else {
        await msg.reply(text)
      }

    } catch (e) {
      console.error(e)

      await msg.reply(
        `> Error ejecutando *${usedPrefix + command}*.\n> ${e.message}`
      )

    } finally {
      if (file) {
        try {
          await fs.unlink(file)
        } catch {}
      }
    }
  }
}
