import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { canalContextInfo } from '../../core/system/canalContext.js'

const execAsync =
  promisify(exec)

const MAX_DURATION =
  30 * 60

export default {

  before: async ({ msg, sock }) => {

    try {

      let buttonId =
        msg.msg?.selectedButtonId ||
        msg.message?.buttonsResponseMessage?.selectedButtonId ||
        msg.msg?.nativeFlowResponseMessage?.paramsJson ||
        ''

      let id =
        buttonId

      if (
        typeof id === 'string' &&
        id.includes('params')
      ) {
        try {
          id =
            JSON.parse(id).id
        } catch {}
      }

      if (
        !String(id).startsWith('spotify_')
      ) {
        return false
      }

      const data =
        global.spotifyResults?.get(
          msg.chat
        )

      if (!data) {
        return msg.reply(
          '《✧》La búsqueda de Spotify expiró. Usa nuevamente .spotify'
        )
      }

      // Expira después de 10 minutos
      if (
        Date.now() -
        Number(data.createdAt || 0) >
        10 * 60 * 1000
      ) {
        global.spotifyResults.delete(
          msg.chat
        )

        return msg.reply(
          '《✧》La búsqueda de Spotify expiró. Usa nuevamente .spotify'
        )
      }

      // =========================
      // AUDIO
      // =========================

      if (id === 'spotify_audio') {

        let folder = null

        try {

          if (!data.youtubeUrl) {
            return msg.reply(
              '《✧》No tengo el enlace de YouTube para esta canción.'
            )
          }

          // Obtener duración real antes de descargar
          const metadata =
            await getYoutubeMetadata(
              data.youtubeUrl
            )

          const duration =
            Number(
              metadata.duration || 0
            )

          if (
            duration > MAX_DURATION
          ) {
            return msg.reply(
`《✧》La canción supera el límite permitido.

> Título › *${data.title}*
> Duración › *${formatDuration(duration)}*
> Máximo › *30:00*`
            )
          }

          folder =
            await fs.mkdtemp(
              path.join(
                os.tmpdir(),
                'yuki-spotify-audio-'
              )
            )

          const output =
            path.join(
              folder,
              'audio.%(ext)s'
            )

          await execAsync(
            `yt-dlp --no-playlist --extractor-args "youtube:player_client=android" -f "bestaudio/best" -x --audio-format mp3 --audio-quality 128K --postprocessor-args "ffmpeg:-ar 44100 -ac 2" -o "${output}" "${data.youtubeUrl}"`,
            {
              maxBuffer:
                1024 * 1024 * 10
            }
          )

          const files =
            await fs.readdir(
              folder
            )

          const audioName =
            files.find(file =>
              /\.(mp3|m4a|webm|opus)$/i.test(
                file
              )
            )

          if (!audioName) {
            throw new Error(
              'No se pudo generar el archivo de audio.'
            )
          }

          const audioPath =
            path.join(
              folder,
              audioName
            )

          const audio =
            await fs.readFile(
              audioPath
            )

          const caption =
`⿻ ㅤ ✿ ㅤ *S𝗉𝗈ƚı𝖿𝗒 - A𝗎𝖽ı𝗈* ㅤ 性

> ₊· ✿ Tıƚ𝗎𝗅𝗈 » *${data.title}*
> ₊· ✤ Aꭇƚı𝗌ƚ⍺ » *${data.author}*
> ₊· ✽ Á𝗅𝖻𝗎𝗆 » *${data.album}*
> ₊· ꕥ D𝗎ꭇ⍺𝖼ı𝗈́𝗇 » *${formatDuration(duration)}*

ㅤ
> ₊· ꕥ H⍺𝗌𝗎𝗆ı`

          await sock.sendMessage(
            msg.chat,
            {
              audio,
              mimetype: 'audio/mpeg',
              fileName:
                `${sanitizeFileName(data.title)}.mp3`,
              contextInfo:
                canalContextInfo
            },
            { quoted: msg }
          )

          await fs.rm(
            folder,
            {
              recursive: true,
              force: true
            }
          )

          folder = null

        } catch (e) {

          console.error(
            'Spotify Audio:',
            e
          )

          await msg.reply(
            `《✧》Error descargando el audio.\n\n${e.message}`
          )

        } finally {

          if (folder) {
            try {
              await fs.rm(
                folder,
                {
                  recursive: true,
                  force: true
                }
              )
            } catch {}
          }

        }

        return true
      }

      // =========================
      // VIDEO
      // =========================

      if (id === 'spotify_video') {

        const cmd =
          global.comandos.get('play2') ||
          global.comandos.get('mp4') ||
          global.comandos.get('ytmp4')

        if (!cmd) {
          return msg.reply(
            '《✧》No existe el comando de video.'
          )
        }

        await cmd.run({
          msg,
          sock,
          args: [
            data.youtubeUrl ||
            data.title,

            data.author
          ],
          usedPrefix: '.',
          command: 'play2'
        })

        return true
      }

      // =========================
      // LETRA
      // =========================

      if (id === 'spotify_lyrics') {

        const cmd =
          global.comandos.get('lyrics') ||
          global.comandos.get('lyric') ||
          global.comandos.get('letra')

        if (!cmd) {
          return msg.reply(
            '《✧》No existe el comando de letras.'
          )
        }

        try {

          await cmd.run({
            msg,
            sock,
            args: [
              data.title,
              data.author
            ],
            usedPrefix: '.',
            command: 'lyrics'
          })

        } catch {

          await cmd.run({
            msg,
            sock,
            args: [
              data.title
            ],
            usedPrefix: '.',
            command: 'lyrics'
          })

        }

        return true
      }

    } catch (e) {

      console.error(
        'Spotify Buttons:',
        e
      )

      await msg.reply(
`《✧》Error ejecutando botón.

${e.message}`
      )

      return true
    }
  }
}

async function getYoutubeMetadata(url) {

  const escaped =
    `'${String(url).replace(
      /'/g,
      `'\\''`
    )}'`

  const { stdout } =
    await execAsync(
      `yt-dlp --no-playlist --dump-single-json --skip-download ${escaped}`,
      {
        maxBuffer:
          1024 * 1024 * 20
      }
    )

  const data =
    JSON.parse(stdout)

  return {
    duration:
      Number(data.duration || 0)
  }
}

function formatDuration(seconds) {

  seconds =
    Math.max(
      0,
      Math.floor(
        Number(seconds) || 0
      )
    )

  const hours =
    Math.floor(
      seconds / 3600
    )

  const minutes =
    Math.floor(
      (seconds % 3600) / 60
    )

  const secs =
    seconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  return `${minutes}:${String(secs).padStart(2, '0')}`
}

function sanitizeFileName(
  name = 'audio'
) {
  return String(name)
    .replace(
      /[\\/:*?"<>|]/g,
      ''
    )
    .replace(
      /\s+/g,
      ' '
    )
    .trim()
    .slice(
      0,
      100
    ) || 'audio'
}
