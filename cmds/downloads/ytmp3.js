import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'

const execAsync = promisify(exec)

const YOUTUBE_API = 'https://www.youtubefreeapi.website/api/v1'
const MAX_DURATION = 30 * 60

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

      // Si es enlace de YouTube, usamos directamente el enlace
      if (
        /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(query)
      ) {
        video = {
          url: query,
          title: 'Audio de YouTube'
        }
      } else {
        const results = await youtubeSearch(query)

        if (!results.length) {
          return msg.reply('《✧》No encontré ningún video.')
        }

        video = results[0]
      }

      if (!video?.url) {
        return msg.reply('《✧》No encontré ningún video.')
      }

      // Obtenemos información real de YouTube
      const info = await getYoutubeInfo(video.url)

      if (!info?.url) {
        return msg.reply('《✧》No pude obtener la información del video.')
      }

      const title =
        info.title ||
        video.title ||
        'Audio'

      const channel =
        info.channel ||
        video.channel ||
        'Desconocido'

      const duration =
        Number(info.duration || 0)

      if (duration > MAX_DURATION) {
        return msg.reply(
          `《✧》El audio es demasiado largo.\n\n> Título › *${title}*\n> Duración › *${formatDuration(duration)}*\n> Máximo permitido › *30:00*`
        )
      }

      const durationText =
        duration > 0
          ? formatDuration(duration)
          : 'Desconocido'

      const thumbnail =
        info.thumbnail ||
        video.thumbnail ||
        null

      const youtubeUrl = info.url

      const caption =
`⿻ ㅤ ✿ ㅤ *P𝗅⍺𝗒 - Sᧉ⍺ꭇ𝖼𝗁* ㅤ 性

> ₊· ✿ Tıƚ𝗎𝗅𝗈 » *${title}*
> ₊· ✤ C⍺𝗇⍺𝗅 » *${channel}*
> ₊· ✽ D𝗎ꭇ⍺𝖼ı𝗈́𝗇 » *${durationText}*
> ₊· ꕥ P𝗅⍺ƚ⍺𝖿𝗈ꭇ𝗆⍺ » *YouTube*
> ₊· ✥ Lı𝗇𝗄 » ${youtubeUrl}

ㅤ
> ₊· ꕥ H⍺𝗌𝗎𝗆ı*`

      if (thumbnail) {
        await sock.sendMessage(
          msg.chat,
          {
            image: { url: thumbnail },
            caption
          },
          { quoted: msg }
        )
      } else {
        await msg.reply(caption)
      }

      folder = await fs.mkdtemp(
        path.join(os.tmpdir(), 'hasumi-audio-')
      )

      const output = path.join(
        folder,
        'audio.%(ext)s'
      )

      await execAsync(
        `yt-dlp --no-playlist --extractor-args "youtube:player_client=android" -f "bestaudio/best" -x --audio-format mp3 -o "${output}" "${youtubeUrl}"`,
        {
          maxBuffer: 1024 * 1024 * 10
        }
      )

      const files = await fs.readdir(folder)

      const audioName = files.find(file =>
        /\.(mp3|m4a|webm|opus)$/i.test(file)
      )

      if (!audioName) {
        throw new Error(
          'No se pudo generar el archivo de audio.'
        )
      }

      const audioPath =
        path.join(folder, audioName)

      const audio =
        await fs.readFile(audioPath)

      await sock.sendMessage(
        msg.chat,
        {
          audio,
          mimetype: 'audio/mpeg',
          fileName: `${sanitizeFileName(title)}.mp3`
        },
        { quoted: msg }
      )

    } catch (e) {
      console.error('PLAY:', e)

      await msg.reply(
        `> Error ejecutando *${usedPrefix + command}*.\n> ${e.message}`
      )

    } finally {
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

async function youtubeSearch(query) {
  const url =
    `${YOUTUBE_API}/search?part=snippet&q=${encodeURIComponent(query)}`

  const controller =
    new AbortController()

  const timeout =
    setTimeout(() => controller.abort(), 10000)

  try {
    const response =
      await fetch(url, {
        signal: controller.signal
      })

    if (!response.ok) {
      throw new Error(
        `YouTube API respondió ${response.status}`
      )
    }

    const data =
      await response.json()

    return (data.items || [])
      .filter(item =>
        item.id?.kind === 'youtube#video' &&
        item.id?.videoId
      )
      .map(item => ({
        id: item.id.videoId,

        url:
          `https://www.youtube.com/watch?v=${item.id.videoId}`,

        title:
          cleanYoutubeTitle(
            item.snippet?.title ||
            'Audio'
          ),

        channel:
          item.snippet?.channelTitle ||
          'Desconocido',

        thumbnail:
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.medium?.url ||
          item.snippet?.thumbnails?.default?.url ||
          null
      }))

  } finally {
    clearTimeout(timeout)
  }
}

async function getYoutubeInfo(url) {
  const escaped =
    shellEscape(url)

  const { stdout } =
    await execAsync(
      `yt-dlp --no-playlist --dump-single-json --skip-download ${escaped}`,
      {
        maxBuffer: 1024 * 1024 * 20
      }
    )

  const data =
    JSON.parse(stdout)

  return {
    url:
      data.webpage_url ||
      data.original_url ||
      url,

    title:
      data.title ||
      'Audio',

    channel:
      data.channel ||
      data.uploader ||
      'Desconocido',

    duration:
      Number(data.duration || 0),

    thumbnail:
      data.thumbnail ||
      null
  }
}

function cleanYoutubeTitle(title) {
  return String(title)
    .replace(/\s+/g, ' ')
    .trim()
}

function formatDuration(seconds) {
  seconds =
    Math.max(0, Math.floor(Number(seconds) || 0))

  const hours =
    Math.floor(seconds / 3600)

  const minutes =
    Math.floor((seconds % 3600) / 60)

  const secs =
    seconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  return `${minutes}:${String(secs).padStart(2, '0')}`
}

function sanitizeFileName(name = 'audio') {
  return String(name)
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100) || 'audio'
}

function shellEscape(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`
}
