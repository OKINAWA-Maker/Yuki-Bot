import yts from 'yt-search'
import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'

const execAsync = promisify(exec)

export default {
  command: ['play', 'mp3', 'ytmp3', 'ytaudio', 'playaudio'],
  category: 'downloads',
  description: 'Descargar audio de YouTube.',

  run: async ({ msg, sock, args, usedPrefix, command }) => {
    let folder = null

    try {
      if (!args[0]) {
        return msg.reply(
          `《✧》Escribe el nombre o link del video.\n\nEjemplo:\n${usedPrefix}play nombre de canción`
        )
      }

      const query = args.join(' ').trim()
      let video

      if (
        query.includes('youtube.com') ||
        query.includes('youtu.be')
      ) {
        video = { url: query }

        const search = await yts(query)
        video = search.videos?.[0] || video
      } else {
        const search = await yts(query)
        video = search.videos?.[0]
      }

      if (!video?.url) {
        return msg.reply('《✧》No encontré ningún video.')
      }

      const title = video.title || 'Audio'
      const channel = video.author?.name || 'Desconocido'
      const duration = video.timestamp || 'Desconocido'
      const views = Number(video.views || 0).toLocaleString('es')
      const published = video.ago || 'Desconocido'
      const thumbnail = video.thumbnail

      const info = `➩ Descargando › *${title}*

> ❖ Canal › *${channel}*
> ⴵ Duración › *${duration}*
> ❀ Vistas › *${views}*
> ✩ Publicado › *${published}*
> ❒ Enlace › *${video.url}*`

      if (thumbnail) {
        await sock.sendMessage(
          msg.chat,
          {
            image: { url: thumbnail },
            caption: info
          },
          { quoted: msg }
        )
      } else {
        await msg.reply(info)
      }

      folder = await fs.mkdtemp(
        path.join(os.tmpdir(), 'yuki-audio-')
      )

      const output = path.join(folder, 'audio.%(ext)s')

      await execAsync(
        `yt-dlp --extractor-args "youtube:player_client=android" -f "bestaudio/best" -x --audio-format mp3 -o "${output}" "${video.url}"`
      )

      const files = await fs.readdir(folder)

      const audioName = files.find(file =>
        /\.(mp3|m4a|webm|opus)$/i.test(file)
      )

      if (!audioName) {
        throw new Error('No se pudo generar el archivo de audio.')
      }

      const audioPath = path.join(folder, audioName)

      const audio = await fs.readFile(audioPath)

      await sock.sendMessage(
        msg.chat,
        {
          audio,
          mimetype: 'audio/mpeg',
          fileName: `${sanitizeFileName(title)}.mp3`
        },
        { quoted: msg }
      )

      await fs.rm(folder, {
        recursive: true,
        force: true
      })

    } catch (e) {
      console.error(e)

      await msg.reply(
        `> Error ejecutando *${usedPrefix + command}*.\n> ${e.message}`
      )

      if (folder) {
        try {
          await fs.rm(folder, {
            recursive: true,
            force: true
          })
        } catch {}
      }
    }
  }
}

function sanitizeFileName(name = 'audio') {
  return String(name)
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100) || 'audio'
}
