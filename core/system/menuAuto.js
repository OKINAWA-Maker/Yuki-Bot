// Menú automático: se arma solo desde los comandos cargados (global.comandos).
const CAT_KEY = {
  navidad: 'navidad', christmas: 'navidad',
  group: 'grupo', grupo: 'grupo',
  downloads: 'descargas', descargas: 'descargas', download: 'descargas',
  profile: 'perfiles', perfil: 'perfiles', perfiles: 'perfiles',
  stickers: 'stickers', sticker: 'stickers',
  utils: 'utilidades', util: 'utilidades', utilidades: 'utilidades', tools: 'utilidades',
  search: 'search', busqueda: 'search',
  economy: 'economia', economia: 'economia',
  gacha: 'gacha',
  anime: 'anime', reactions: 'anime',
  nsfw: 'nsfw',
  main: 'info', info: 'info', general: 'info',
  sockets: 'sistema', socket: 'sistema', system: 'sistema', sistema: 'sistema',
  games: 'juegos', juegos: 'juegos',
  ai: 'ai', ia: 'ai'
}

const TITLES = { navidad: 'NAVIDAD', descargas: 'DOWNLOAD', perfiles: 'PROFILE', utilidades: 'UTILS', sistema: 'SOCKETS', economia: 'ECONOMIA', ai: 'AI', pokemon: 'POKEMON' }

// Categorías que NO salen en el menú
const HIDDEN = new Set(['owner', 'test', 'tests', 'hidden', 'oculto'])

// Claves que help.js ya reconoce con sus propios alias
const FIXED = new Set(['anime', 'economia', 'gacha', 'grupo', 'nsfw', 'stickers', 'descargas', 'perfiles', 'utilidades', 'sistema'])

// Argumentos de comandos viejos (los nuevos usan `usage: '<mention>'` en su archivo)
const USAGE = {
  pokemon: {
    pokeinfo: '+ [pokemon]', pkmfav: '+ [pokemon]', alimentar: '+ [pokemon] + [veces]',
    evolucionar: '+ [pokemon]', pkmsalvaje: '+ [pokemon]', pkmbattle: '+ [pokemon]',
    soltar: '+ [pokemon]', darpokemon: '+ [pokemon]', pkmtrade: '+ [pokemon1] + [pokemon2]',
    pkmvender: '+ [precio] + [pokemon]', pkmmercado: '+ [página]', pkmcomprar: '+ [número]',
    toppokemon: '+ [página]'
  },
  premium: {
    conjepremium: '+ [token]', pkmvip: '+ [tipo]', buypoke: '+ [pokemon]', pkmforzar: '+ [pokemon]',
    soltarmasivo: '+ [rareza]', pkmnick: '+ [pokemon] + [apodo]', pkmtitulo: '+ [texto]'
  }
}

const TOP = '♡♡ ⟡ ︵‿︵‿︵‿︵ 🎄 ︵‿︵‿︵‿︵ ⟡ ♡♡'
const BOT = '◌ ˚ ｡ ❄️ ｡ ˚ ◌ ︶‿︶‿︶ 🎁 ‼'

const SC = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' }
const smallCaps = (t) => String(t).toLowerCase().replace(/[a-z]/g, (c) => SC[c])
const DECOR = ['🎄', '🎅', '⛄', '🎁', '❄️', '🔔', '⭐', '🦌']
const ul = (t) => String(t).split('').map((c) => (c === ' ' ? c : c + '\u0332')).join('')

const titleOf = (key) => TITLES[key] || key.toUpperCase()

// '<mention>' -> '+ _<mention>_'   |   '+ [a] + [b]' -> '+ _<a>_ + _<b>_'
function usageText(u) {
  if (!u) return ''
  const parts = String(u).split('+').map((p) => p.trim().replace(/\[([^\]]+)\]/g, '<$1>')).filter(Boolean)
  if (!parts.length) return ''
  return '+ ' + parts.map((p) => '_' + (p.startsWith('<') ? p : '<' + p + '>') + '_').join(' + ')
}

function formatEntry(e) {
  const names = e.command.map((n) => '*$prefix' + n + '*').join(' • ')
  const u = usageText(e.usage)
  let desc = String(e.description || 'Sin descripción').trim()
  if (!/[.!?]$/.test(desc)) desc += '.'
  return '🎄 ♡ ' + names + (u ? ' ' + u : '') + '\n> ❄️ ' + smallCaps(desc)
}

function collect() {
  const byPlugin = new Map()
  for (const [name, data] of global.comandos || []) {
    const key = data.pluginKey
    if (!byPlugin.has(key)) byPlugin.set(key, { key, names: [], category: normCat(data.category), isOwner: data.isOwner })
    byPlugin.get(key).names.push(name)
  }
  const sections = {}
  for (const p of byPlugin.values()) {
    const cat = String(normCat(p.category) || '').toLowerCase()
    if (p.isOwner || HIDDEN.has(cat) || !p.names.length) continue
    const key = CAT_KEY[cat] || cat
    if (!key) continue
    const plugin = global.plugins?.[p.key] || {}
    const def = plugin.default || {}
    let entries = Array.isArray(plugin.menuEntries) && plugin.menuEntries.length ? plugin.menuEntries : null
    if (!entries) {
      const names = p.names.length > 8 ? p.names.slice(0, 3) : p.names
      entries = [{ command: names, description: def.description, usage: def.usage ?? USAGE[cat]?.[p.names[0]] }]
    }
    for (const e of entries) {
      const command = [...new Set((e.command || []).filter(Boolean))].slice(0, 3)
      if (!command.length) continue
      ;(sections[key] ||= []).push({ command, description: e.description, usage: e.usage })
    }
  }
  return sections
}

export function menuKeyFor(cat) {
  return { downloads: 'descargas', profile: 'perfiles', utils: 'utilidades', sockets: 'sistema' }[cat] || cat
}

export function buildMenuSections() {
  const raw = collect()
  const out = {}
  const keys = Object.keys(raw).sort((a, b) =>
    a === 'navidad' ? -1 : b === 'navidad' ? 1 :
    titleOf(a).localeCompare(titleOf(b))
  )
  for (const [i, key] of keys.entries()) {
    const list = raw[key].sort((a, b) => a.command[0].localeCompare(b.command[0]))
    out[key] = TOP + '\n' + DECOR[i % DECOR.length] + ' ◌ ˚ ' + ul('categoría ' + titleOf(key).toLowerCase()) + ' ˚ ◌ ' + DECOR[(i + 3) % DECOR.length] + '\n\n' + list.map(formatEntry).join('\n\n') + '\n' + BOT + '\n'
  }
  return out
}

export function autoCategories() {
  return Object.keys(collect()).filter((k) => !FIXED.has(k))
}

// Categorías unificadas del menú (agregado automáticamente)
function normCat(c) {
  const MAPA = {
    navidad: 'navidad', christmas: 'navidad',
    anime: 'anime',
    download: 'descargas', downloader: 'descargas', downloads: 'descargas', descarga: 'descargas', descargas: 'descargas',
    search: 'busquedas', internet: 'busquedas', busqueda: 'busquedas', busquedas: 'busquedas', buscador: 'busquedas',
    diversion: 'diversion', 'diversión': 'diversion', fun: 'diversion', juegos: 'diversion', games: 'diversion', game: 'diversion',
    reacciones: 'diversion', reaction: 'diversion', reactions: 'diversion',
    economy: 'economia', economia: 'economia', 'economía': 'economia', rpg: 'economia',
    group: 'grupo', grupo: 'grupo', grupos: 'grupo',
    profile: 'perfil', perfil: 'perfil',
    utils: 'utilidades', util: 'utilidades', utilidades: 'utilidades', tools: 'utilidades', tool: 'utilidades', herramientas: 'utilidades',
    info: 'info', gacha: 'gacha', nsfw: 'nsfw', pokemon: 'pokemon', 'pokémon': 'pokemon', premium: 'premium',
    sockets: 'sockets', socket: 'sockets', stickers: 'stickers', sticker: 'stickers'
  }
  const k = String(c ?? '').trim().toLowerCase()
  return MAPA[k] || k || 'otros'
}
