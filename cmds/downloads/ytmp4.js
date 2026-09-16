import yts from 'yt-search'
import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'

const execAsync = promisify(exec)

const max_video_size = 50 * 1024 * 1024

export default {
  command: ['play2', 'mp4', 'ytmp4', 'ytvideo', 'playvideo'],
  category: 'downloads',
  description: 'Descargar un vídeo de YouTube.',

  run: async ({ msg, sock, args, usedPrefix, command }) => {
    let folder = null

    try {
      if (!args[0]) {
        return msg.reply(
          '《✧》Por favor, menciona el nombre o URL del video que deseas descargar'
        )
      }

      const input = args.join(' ').trim()
      const url = await getYoutubeUrl(input)

      const search = await yts(url)
      const video = search.videos?.[0]

      if (!video?.url) {
        throw new Error('No se encontró un video válido.')
      }

      const title = video.title || 'Video'
      const channel = video.author?.name || 'Desconocido'
      const duration = video.timestamp || 'Desconocido'
      const views = Number(video.views || 0).toLocaleString('es')
      const thumbnail = video.thumbnail

      const info =
`⿻ ㅤ ✿ ㅤ *P𝗅⍺𝗒2 - Sᧉ⍺ꭇ𝖼𝗁* ㅤ 性

> ₊· ✿ Tıƚ𝗎𝗅𝗈 » *${title}*
> ₊· ✤ C⍺𝗇⍺𝗅 » *${channel}*
> ₊· ✽ D𝗎ꭇ⍺𝖼ı𝗈́𝗇 » *${duration}*
> ₊· ꕥ Vı𝗌ƚ⍺𝗌 » *${views}*
> ₊· ✥ P𝗅⍺ƚ⍺𝖿𝗈ꭇ𝗆⍺ » *YouTube*
> ₊· ✤ Lı𝗇𝗄 » ${video.url}

ㅤ
> ₊· ꕥ H⍺𝗌𝗎𝗆ı*`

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
        path.join(os.tmpdir(), 'hasumi-video-')
      )

      const baseFile = path.join(folder, 'video')

      await execAsync(
        `yt-dlp --extractor-args "youtube:player_client=android" -f "18/best[ext=mp4]/best" -o "${baseFile}.%(ext)s" "${video.url}"`
      )

      const files = await fs.readdir(folder)

      const videoName = files.find(file =>
        /\.(mp4|mkv|webm)$/i.test(file)
      )

      if (!videoName) {
        throw new Error('No se pudo generar el archivo de video.')
      }

      const videoPath = path.join(folder, videoName)
      const stat = await fs.stat(videoPath)

      const caption =
`⿻ ㅤ ✿ ㅤ *P𝗅⍺𝗒2 - D𝗈𝗐𝗇𝗅𝗈⍺𝖽* ㅤ 性

> ₊· ✿ Tıƚ𝗎𝗅𝗈 » *${title}*
> ₊· ✤ T⍺𝗆⍺ñ𝗈 » *${formatBytes(stat.size)}*

ㅤ
> ₊· ꕥ H⍺𝗌𝗎𝗆ı*`

      if (stat.size > max_video_size) {
        await sock.sendMessage(
          msg.chat,
          {
            document: { url: videoPath },
            mimetype: 'video/mp4',
            fileName: sanitizeFileName(title) + '.mp4',
            caption
          },
          { quoted: msg }
        )
      } else {
        await sock.sendMessage(
          msg.chat,
          {
            video: { url: videoPath },
            mimetype: 'video/mp4',
            fileName: sanitizeFileName(title) + '.mp4',
            caption
          },
          { quoted: msg }
        )
      }

      await fs.rm(folder, {
        recursive: true,
        force: true
      })

    } catch (e) {
      console.error(e)

      await msg.reply(
        `> An unexpected error occurred while executing command *${usedPrefix + command}*.\n> [Error: *${e.message}*]`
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

async function getYoutubeUrl(input) {
  const id = getVideoId(input)

  if (id) return `https://youtu.be/${id}`
  if (isYTUrl(input)) return input

  const search = await yts(input)
  const video = search.videos?.[0] || search.all?.find(v => v.type === 'video')

  if (!video?.url) {
    throw new Error('No se encontró un video válido de YouTube')
  }

  return video.url
}

const isYTUrl = url =>
  /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/i.test(url)

function getVideoId(text = '') {
  const raw = String(text || '').trim()

  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw

  return raw.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/)|[?&]v=)([a-zA-Z0-9_-]{11})/
  )?.[1] || null
}

function sanitizeFileName(name = 'video') {
  return String(name)
    .replace(/\.(mp4|mkv|webm|mov|avi)$/i, '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || 'video'
}

function formatBytes(bytes = 0) {
  if (!bytes || Number.isNaN(bytes)) return 'Desconocido'

  const units = ['B', 'KB', 'MB', 'GB']
  let size = Number(bytes)
  let unit = 0

  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit++
  }

  return `${size.toFixed(unit === 0 ? 0 : 2)} ${units[unit]}`
}

