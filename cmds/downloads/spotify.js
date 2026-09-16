import { getBuffer } from '#serialize'
import { canalContextInfo } from '../../core/system/canalContext.js'

const SPOTIFY_API =
  'https://spotify.xwolf.space/api/search'

const YOUTUBE_API =
  'https://www.youtubefreeapi.website/api/v1'

global.spotifyResults =
  global.spotifyResults || new Map()

export default {
  command: ['spotify'],
  category: 'downloads',
  description: 'Buscar canciones en Spotify.',

  run: async ({ msg, sock, args }) => {
    if (!args[0]) {
      return msg.reply(
`《✧》 Ingresa el nombre de una canción.

Ejemplo:
.spotify After Dark`
      )
    }

    try {
      const query =
        args.join(' ').trim()

      // 1. Buscar primero en Spotify
      const spotify =
        await spotifySearch(query)

      const song =
        spotify?.results?.[0]

      if (!song) {
        return msg.reply(
          '《✧》No encontré ninguna canción en Spotify.'
        )
      }

      const title =
        song.title ||
        'Desconocido'

      const artist =
        song.artist ||
        song.artists?.[0] ||
        'Desconocido'

      const album =
        song.album ||
        'Desconocido'

      const duration =
        song.duration ||
        'Desconocido'

      const durationMs =
        Number(song.duration_ms || 0)

      // 2. Buscar automáticamente en YouTube
      const youtube =
        await youtubeSearch(
          `${title} ${artist}`
        )

      if (!youtube.length) {
        return msg.reply(
          `《✧》Encontré la canción en Spotify, pero no encontré una versión en YouTube.\n\n> Título › *${title}*\n> Artista › *${artist}*`
        )
      }

      // Elegimos el resultado que más se parezca
      const yt =
        chooseBestYoutube(
          youtube,
          title,
          artist
        )

      // Guardamos todo para los botones
      global.spotifyResults.set(
        msg.chat,
        {
          title,
          author: artist,
          album,
          duration,
          durationMs,

          spotifyUrl:
            song.url || null,

          spotifyId:
            song.id || null,

          spotifyThumbnail:
            song.thumbnail || null,

          youtubeUrl:
            yt.url,

          youtubeId:
            yt.id,

          youtubeTitle:
            yt.title,

          youtubeChannel:
            yt.channel,

          youtubeThumbnail:
            yt.thumbnail,

          createdAt:
            Date.now()
        }
      )

      const img =
        song.thumbnail
          ? await getBuffer(song.thumbnail)
          : null

      const caption =
`⿻ ㅤ ✿ ㅤ *S𝗉𝗈ƚı𝖿𝗒* ㅤ 性

> ₊· ✿ Tıƚ𝗎𝗅𝗈 » *${title}*
> ₊· ✤ Aꭇƚı𝗌ƚ⍺ » *${artist}*
> ₊· ✽ Á𝗅𝖻𝗎𝗆 » *${album}*
> ₊· ꕥ D𝗎ꭇ⍺𝖼ı𝗈́𝗇 » *${duration}*

> ₊· ▷ Y𝗈𝗎𝖳𝗎𝖻𝖾 » *${yt.title}*

⏤͟͞ ⏤͟͞ ⏤͟͞ ⏤͟͞ ⏤͟͞ ⏤͟͞ ⏤͟͞

ㅤ₊· ꕥ S𝖾𝗅𝖾𝖼𝖼ı𝗈́𝗇⍺ 𝗎𝗇⍺ 𝗈𝗉𝖼ı𝗈́𝗇:`

      const buttons = [
        {
          buttonId: 'spotify_audio',
          buttonText: {
            displayText: 'Audio'
          },
          type: 1
        },
        {
          buttonId: 'spotify_video',
          buttonText: {
            displayText: 'Video'
          },
          type: 1
        },
        {
          buttonId: 'spotify_lyrics',
          buttonText: {
            displayText: 'Letra'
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
            headerType: 4,
            contextInfo: canalContextInfo
          },
          { quoted: msg }
        )
      } else {
        await sock.sendMessage(
          msg.chat,
          {
            text: caption,
            buttons,
            headerType: 1,
            contextInfo: canalContextInfo
          },
          { quoted: msg }
        )
      }

    } catch (e) {
      console.error('Spotify:', e)

      await msg.reply(
`《✧》 Error buscando la canción.

${e.message}`
      )
    }
  }
}

async function spotifySearch(query) {
  const url =
    `${SPOTIFY_API}?q=${encodeURIComponent(query)}&type=track&limit=5`

  const response =
    await fetch(url)

  if (!response.ok) {
    throw new Error(
      `Spotify API respondió ${response.status}`
    )
  }

  return await response.json()
}

async function youtubeSearch(query) {
  const url =
    `${YOUTUBE_API}/search?part=snippet&q=${encodeURIComponent(query)}`

  const response =
    await fetch(url)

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
      id:
        item.id.videoId,

      url:
        `https://www.youtube.com/watch?v=${item.id.videoId}`,

      title:
        item.snippet?.title ||
        'Desconocido',

      channel:
        item.snippet?.channelTitle ||
        'Desconocido',

      thumbnail:
        item.snippet?.thumbnails?.high?.url ||
        item.snippet?.thumbnails?.medium?.url ||
        item.snippet?.thumbnails?.default?.url ||
        null
    }))
}

function chooseBestYoutube(
  videos,
  title,
  artist
) {
  const normalize = text =>
    String(text)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

  const wanted =
    normalize(`${artist} ${title}`)

  const wantedWords =
    wanted.split(' ')
      .filter(word => word.length > 2)

  let best =
    videos[0]

  let bestScore =
    -1

  for (const video of videos) {
    const text =
      normalize(
        `${video.title} ${video.channel}`
      )

    let score = 0

    for (const word of wantedWords) {
      if (text.includes(word)) {
        score++
      }
    }

    // Prioridad para resultados oficiales
    if (
      /official|music|topic/i.test(
        video.channel
      )
    ) {
      score += 2
    }

    if (
      /official audio|official music video/i.test(
        video.title
      )
    ) {
      score += 2
    }

    // Evitar versiones largas
    if (
      /hour|hours|1 hour|4 hour|extended|10 hours|loop/i.test(
        video.title
      )
    ) {
      score -= 5
    }

    if (score > bestScore) {
      bestScore = score
      best = video
    }
  }

  return best
}
