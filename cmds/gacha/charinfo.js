import axios from 'axios'
import { promises as fs } from 'fs'
import db from '#db'

const FILE_PATH = './core/characters.json'

async function loadCharacters() {
  try {
    await fs.access(FILE_PATH)
  } catch {
    await fs.writeFile(FILE_PATH, '{}')
  }

  const raw = await fs.readFile(FILE_PATH, 'utf-8')
  return JSON.parse(raw)
}

function flattenCharacters(db) {
  return Object.values(db).flatMap(s =>
    Array.isArray(s.characters) ? s.characters : []
  )
}

function getSeriesNameByCharacter(db, id) {
  return Object.entries(db).find(
    ([, serie]) =>
      Array.isArray(serie.characters) &&
      serie.characters.some(c => String(c.id) === String(id))
  )?.[1]?.name || 'Desconocido'
}

function normalizeName(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

function findCharacter(allCharacters, rawQuery) {
  const nameQuery = normalizeName(rawQuery)
  if (!nameQuery) return null

  // 1) Coincidencia EXACTA del nombre completo (prioridad absoluta)
  let character = allCharacters.find(
    c => normalizeName(c.name) === nameQuery
  )
  if (character) return character

  // 2) Coincidencia exacta de un tag
  character = allCharacters.find(
    c =>
      Array.isArray(c.tags) &&
      c.tags.some(tag => normalizeName(tag) === nameQuery)
  )
  if (character) return character

  // 3) El nombre dado está contenido en el nombre del personaje
  character = allCharacters.find(c =>
    normalizeName(c.name).includes(nameQuery)
  )
  if (character) return character

  // 4) Última opción: TODAS las palabras dadas deben estar en el nombre
  const words = nameQuery.split(' ').filter(Boolean)
  character = allCharacters.find(c => {
    const nameWords = normalizeName(c.name).split(' ').filter(Boolean)
    return words.every(w => nameWords.includes(w))
  })

  return character || null
}

function formatElapsed(ms) {
  if (!ms || ms <= 0) return '—'

  const sec = Math.floor(ms / 1000)
  const w = Math.floor(sec / 604800)
  const d = Math.floor((sec % 604800) / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60

  const parts = []

  if (w > 0) parts.push(`${w}w`)
  if (d > 0) parts.push(`${d}d`)
  if (h > 0) parts.push(`${h}h`)
  if (m > 0) parts.push(`${m}m`)
  if (s > 0) parts.push(`${s}s`)

  return parts.join(' ')
}

function formatTag(tag) {
  return String(tag).trim().toLowerCase().replace(/\s+/g, '_')
}

function getRefererForUrl(url) {
  if (url.includes('safebooru.org')) return 'https://safebooru.org/'
  if (url.includes('danbooru.donmai.us') || url.includes('cdn.donmai.us')) return 'https://danbooru.donmai.us/'
  return ''
}

async function buscarImagenDelirius(tag) {
  const query = formatTag(tag)

  const urls = [
    `https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1&tags=${query}`,
    `https://danbooru.donmai.us/posts.json?tags=${query}`
  ]

  const nsfwTags = [
    'explicit',
    'questionable',
    'nsfw',
    'porn',
    'pornography',
    'sex',
    'sexual',
    'nude',
    'nudity',
    'naked',
    'topless',
    'nipples',
    'breasts',
    'penis',
    'vagina',
    'genitals',
    'cum',
    'anal',
    'oral',
    'fellatio',
    'penetration',
    'bdsm',
    'fetish',
    'lingerie'
  ]

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          'Accept': 'application/json'
        }
      })

      const type = res.headers.get('content-type') || ''

      if (!res.ok || !type.includes('json')) continue

      const json = await res.json()

      const data = Array.isArray(json)
        ? json
        : json?.post || json?.data || []

      const valid = data
        .filter(i => {
          const tags = String(
            i?.tags ||
            i?.tag_string ||
            i?.tag_string_general ||
            ''
          ).toLowerCase()

          const rating = String(
            i?.rating ||
            i?.rating_name ||
            ''
          ).toLowerCase()

          return (
            !['e', 'q', 'explicit', 'questionable'].includes(rating) &&
            !nsfwTags.some(tag =>
              tags.split(/\s+/).includes(tag)
            )
          )
        })
        .map(i =>
          i?.file_url ||
          i?.large_file_url ||
          i?.image ||
          i?.media_asset?.variants?.[0]?.url
        )
        .filter(
          u =>
            typeof u === 'string' &&
            /\.(jpe?g|png|webp)$/i.test(u)
        )

      if (valid.length) return valid
    } catch {}
  }

  return []
}

export default {
  command: ['charinfo', 'winfo', 'waifuinfo'],
  category: 'gacha',
  description: 'Ver información de un personaje.',

  run: async ({ msg, sock, args, usedPrefix, command }) => {
    try {
      const chat = db.getChat(msg.chat)

      if (chat.adminonly || !chat.gacha) {
        return msg.reply(
          `ꕥ Los comandos de *Gacha* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}gacha on*`
        )
      }

      if (!args.length) {
        return msg.reply(
          `❀ Por favor, proporciona el nombre de un personaje.\n> Ejemplo » *${usedPrefix + command} Hasumi | Hasumi Hanewaka*`
        )
      }

      const structure = await loadCharacters()
      const allCharacters = flattenCharacters(structure)
      const rawQuery = args.join(' ')

      const character = findCharacter(allCharacters, rawQuery)

      if (!character) {
        return msg.reply(
          `ꕥ No se encontró el personaje *${rawQuery}*.`
        )
      }

      const source = getSeriesNameByCharacter(
        structure,
        character.id
      )

      let characterData = db.getCharacter(character.id)

      if (!characterData) {
        characterData = {
          name: character.name,
          value: Number(character.value) || 100,
          votes: 0
        }

        db.setCharacter(character.id, characterData)
      }

      const allChatUsers = db.getChatUser(msg.chat)

      for (const u of allChatUsers) {
        if (u.characters && typeof u.characters === 'string') {
          try {
            u.characters = JSON.parse(u.characters)
          } catch {
            u.characters = []
          }
        }
      }

      const userEntry = allChatUsers.find(
        u =>
          Array.isArray(u.characters) &&
          u.characters.includes(character.id)
      )

      let ownerName = 'Desconocido'
      let claimedDateLine = ''

      if (userEntry) {
        const ownerGlobal = db.getUser(userEntry.user_id)

        ownerName =
          ownerGlobal?.name?.trim() ||
          userEntry.user_id.split('@')[0]

        const claimedChar = db.getCharacter(
          msg.chat + '__' + character.id
        )

        if (claimedChar?.claimedAt) {
          claimedDateLine =
            `\n> ₊·ⴵ Fᧉ𝖼ɧ⍺ 𝖽ᧉ ꭇᧉ𝖼𝗅⍺𝗆𝗈 » *${new Date(
              claimedChar.claimedAt
            ).toLocaleDateString('es-VE', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}*`
        }
      }

      const lastVoteAgo =
        typeof characterData.lastVotedAt === 'number'
          ? `hace *${formatElapsed(
              Date.now() - characterData.lastVotedAt
            )}*`
          : '*Nunca*'

      const allCharacters_data = []

      for (const c of allCharacters) {
        const charData = db.getCharacter(c.id)

        if (charData?.value) {
          allCharacters_data.push({
            name: c.name,
            value: charData.value
          })
        }
      }

      const sorted = allCharacters_data.sort(
        (a, b) => b.value - a.value
      )

      const rank =
        sorted.findIndex(
          c => c.name === character.name
        ) + 1 || '—'

      const caption = `⿻ ㅤ ✿ ㅤ *W⍺ı𝖿𝗎 - I𝗇𝖿𝗈* ㅤ 性

> ₊·✿ N𝗈𝗆𝖻ꭇᧉ » *${characterData.name}*

> ₊·❀ F𝗎ᧉ𝗇ƚᧉ » *${source}*

> ₊·ꕥ V⍺𝗅𝗈ꭇ » *${characterData.value.toLocaleString()}*

> ₊·✤ E𝗌ƚ⍺𝖽𝗈 » *${userEntry ? `Rᧉ𝖼𝗅⍺𝗆⍺𝖽𝗈 𝗉𝗈𝗋 ${ownerName}` : 'Libre'}*${claimedDateLine}

> ₊·✰ Gᧉ́ɳᧉꭇσ » *${character.gender || 'Desconocido'}*

> ₊·ꕥ P𝗎ᧉ𝗌ƚ𝗈 » *#${rank}*

> ₊·✤ Ú𝗅ƚıɱσ 𝗏σƚσ » ${lastVoteAgo}`

      let media = character.image || null
      if (!media) {
        const baseTag = formatTag(
          character.tags?.[0] || ''
        )

        const mediaList =
          await buscarImagenDelirius(baseTag)

        media = mediaList.length
          ? mediaList[
              Math.floor(
                Math.random() * mediaList.length
              )
            ]
          : null
      }

      if (media) {
        const imgRes = await axios.get(media, {
          responseType: 'arraybuffer',
          timeout: 15000,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer': getRefererForUrl(media)
          }
        })

        const buffer = Buffer.from(imgRes.data)

        await sock.sendMessage(
          msg.chat,
          {
            image: buffer,
            caption
          },
          {
            quoted: msg
          }
        )
      } else {
        await sock.sendMessage(
          msg.chat,
          { text: caption },
          { quoted: msg }
        )
      }

    } catch (e) {
      await msg.reply(
        `> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`
      )
    }
  }
}
