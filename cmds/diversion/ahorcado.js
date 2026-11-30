import fs from 'fs'
import sharp from 'sharp'
import fetch from 'node-fetch'
import db from "#db"

const MAX_ERRORES = 6
const MAX_JUGADORES = 4
const DEUDA = 500
const INACTIVIDAD = 15 * 60 * 1000
const W = 400, H = 400
const juegos = new Map()
const recientes = []

const NIVEL = {
  1: {
    nombre: 'Fácil', rango: [1000, 3000], pista: true,
    prompt: 'Dificultad MUY FÁCIL: algo famosísimo que cualquier persona del mundo conoce, con nombre corto de una sola palabra y máximo 8 letras (nivel de Goku, Pikachu, Mario, Francia, Titanic, pelota o teléfono).'
  },
  2: {
    nombre: 'Medio', rango: [5000, 12000], pista: true,
    prompt: 'Dificultad MEDIA: algo conocido por mucha gente pero no trivial, como un personaje secundario famoso, un anime o una película populares, un país conocido o un objeto menos común, con nombre de una o dos palabras.'
  },
  3: {
    nombre: 'Difícil', rango: [20000, 50000], pista: false,
    prompt: 'Dificultad SÚPER DIFÍCIL: algo poco conocido que solo un experto reconocería, como un personaje de una obra de nicho, un anime o una película de culto, un país pequeño o un objeto raro, con nombre largo (mínimo 11 letras sin contar espacios).'
  }
}

// ===== ECONOMÍA (las monedas son por chat, igual que en crime y daily) =====
const fmt = (n) => `¥${Number(n).toLocaleString()}`
const getUser = async (chat, jid) => (await db.getChatUser(chat, jid))
const getCoins = async (chat, jid) => Number((await getUser(chat, jid))?.coins ?? 0)
const setCoins = (chat, jid, n) => db.setChatUser(chat, jid, 'coins', n)
// ==========================================================================

async function ganar(chat, jid, n) {
  try { await setCoins(chat, jid, (await getCoins(chat, jid)) + n); return true }
  catch (e) { console.error('[AHORCADO COINS]', e); return false }
}
async function cobrar(chat, jid, n) {
  try {
    const c = await getCoins(chat, jid)
    if (c <= 0) { await setCoins(chat, jid, Math.min(c, -DEUDA)); return `no tenía monedas y ahora debe *${fmt(DEUDA)}*` }
    if (c >= n) { await setCoins(chat, jid, c - n); return `perdió *${fmt(n)}*` }
    await setCoins(chat, jid, 0)
    return `perdió *${fmt(c)}*`
  } catch (e) { console.error('[AHORCADO COINS]', e); return 'no pudo ser cobrado' }
}

const num = (j) => String(j || '').split('@')[0].split(':')[0]
const limpiar = (t = '') => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  .replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim()

let nombres = null
const cargarNombres = () => {
  if (nombres) return nombres
  const lista = JSON.parse(fs.readFileSync(new URL('../../lib/characters.json', import.meta.url), 'utf8'))
  nombres = lista
    .map(p => ({ palabra: limpiar(p.name), nombre: p.name, serie: p.source, keyword: p.keyword }))
    .filter(p => p.palabra.replace(/ /g, '').length >= 3 && p.palabra.length <= 22)
  return nombres
}

const ajustar = (n, [a, b]) => {
  n = Math.round(Number(n) / 100) * 100
  if (!Number.isFinite(n)) n = a + Math.random() * (b - a)
  return Math.round(Math.min(b, Math.max(a, n)) / 100) * 100
}

const delRespaldo = (nivel) => {
  const todos = cargarNombres()
  const lista = todos.filter(p => {
    const n = p.palabra.replace(/ /g, '').length
    return nivel === 1 ? n <= 7 : nivel === 2 ? (n >= 8 && n <= 12) : n >= 14
  })
  const base = lista.length ? lista : todos
  const p = base[Math.floor(Math.random() * base.length)]
  return { ...p, categoria: 'personaje', wiki: p.nombre, premio: ajustar(NaN, NIVEL[nivel].rango) }
}

const FOTO_AL_PERDER = false   // true = también muestra la foto cuando pierden todos

const CATEGORIAS = [
  { etiqueta: 'personaje', texto: 'UN personaje de anime, manga, videojuegos, caricaturas o series' },
  { etiqueta: 'objeto', texto: 'UN objeto (de la casa, de la escuela, de la calle o curioso)' },
  { etiqueta: 'país', texto: 'UN país del mundo' },
  { etiqueta: 'anime', texto: 'UNA serie de anime' },
  { etiqueta: 'película', texto: 'UNA película' },
  { etiqueta: 'animal', texto: 'UN animal' },
  { etiqueta: 'videojuego', texto: 'UN videojuego' },
  { etiqueta: 'comida', texto: 'UNA comida o bebida' }
]

async function pedirPersonaje(nivel) {
  const [a, b] = NIVEL[nivel].rango
  for (let i = 0; i < 2; i++) {
    const cat = CATEGORIAS[Math.floor(Math.random() * CATEGORIAS.length)]
    try {
      const instr = 'Responde SOLO con un JSON válido, sin texto extra ni markdown, con esta forma exacta: {"nombre":"...","pista":"...","wiki":"...","premio":0}. ' +
        'Elige ' + cat.texto + '. ' + NIVEL[nivel].prompt +
        ' En "nombre" pon el nombre más conocido en español, sin año ni paréntesis. ' +
        'En "pista" pon una pista corta (máximo 8 palabras) que NO contenga el nombre: por ejemplo la serie del personaje, el continente del país, el año de la película o para qué sirve el objeto. ' +
        'En "wiki" pon el título exacto de su artículo en la Wikipedia en inglés. ' +
        ` En "premio" pon un número entero de monedas entre ${a} y ${b}: usa un valor alto dentro de ese rango si es más difícil de adivinar y uno bajo si es más fácil.` +
        ` No repitas ninguno de estos: ${recientes.slice(-15).join(', ') || 'ninguno'}. Semilla aleatoria: ${Math.floor(Math.random() * 99999)}.`
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 25000)
      const res = await fetch(`${api.url}/ai/chatgpt?text=${encodeURIComponent(instr)}&key=${api.key}`, { signal: ctrl.signal })
        .finally(() => clearTimeout(t))
      if (!res.ok) continue
      const json = await res.json()
      const m = String(json?.result || '').match(/\{[\s\S]*?\}/)
      if (!m) continue
      const o = JSON.parse(m[0])
      const palabra = limpiar(o.nombre)
      if (palabra.replace(/ /g, '').length < 3 || palabra.length > 22 || !o.pista) continue
      if (recientes.includes(palabra)) continue
      return {
        palabra, nombre: String(o.nombre).trim(), serie: String(o.pista).trim().slice(0, 80),
        categoria: cat.etiqueta, wiki: String(o.wiki || o.nombre).trim(),
        premio: ajustar(o.premio, NIVEL[nivel].rango)
      }
    } catch (e) { console.error('[AHORCADO IA]', e.message) }
  }
  return delRespaldo(nivel)
}

// ---------- foto real de lo que era ----------
const UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'

async function http(url, tipo = 'json', ms = 15000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, Accept: '*/*' } })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return tipo === 'json' ? await r.json() : Buffer.from(await r.arrayBuffer())
  } finally { clearTimeout(t) }
}

async function wikiFoto(titulo) {
  for (const lang of ['en', 'es']) {
    try {
      const base = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=800&pilicense=any&redirects=1&format=json&formatversion=2`
      let d = await http(`${base}&titles=${encodeURIComponent(titulo)}`)
      let src = d?.query?.pages?.find(p => p.thumbnail?.source)?.thumbnail?.source
      if (!src) {
        d = await http(`${base}&generator=search&gsrlimit=1&gsrsearch=${encodeURIComponent(titulo)}`)
        src = d?.query?.pages?.find(p => p.thumbnail?.source)?.thumbnail?.source
      }
      if (src) return src
    } catch (e) { console.error('[AHORCADO wiki]', e.message) }
  }
  return null
}

async function openverseFoto(consulta) {
  const d = await http(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(consulta)}&page_size=5`)
  return d?.results?.find(r => r.thumbnail || r.url)?.thumbnail || d?.results?.[0]?.url || null
}

async function pinterestFoto(consulta) {
  const d = await http(`${api.url}/search/pinterest?query=${encodeURIComponent(consulta)}&key=${api.key}`, 'json', 20000)
  const urls = []
  const rec = (o) => {
    if (typeof o === 'string') { if (/^https?:\/\/\S+\.(jpe?g|png|webp)(\?\S*)?$/i.test(o)) urls.push(o) }
    else if (o && typeof o === 'object') for (const v of Object.values(o)) rec(v)
  }
  rec(d?.data ?? d?.result ?? d)
  return urls[0] || null
}

// Busca la foto de lo que era (se llama al empezar la partida, así ya está lista al ganar)
async function buscarFoto(g) {
  const consulta = `${g.nombre} ${g.categoria === 'personaje' ? g.serie : g.categoria}`.replace(/\s+/g, ' ').trim()
  const pasos = [
    async () => { const u = await wikiFoto(g.wiki || g.nombre); return u && await http(u, 'buf', 20000) },
    async () => { if (!g.wiki || g.wiki === g.nombre) return null; const u = await wikiFoto(g.nombre); return u && await http(u, 'buf', 20000) },
    async () => g.keyword ? await http(`${api.url}/nsfw/safebooru?keyword=${encodeURIComponent(g.keyword)}&key=${api.key}`, 'buf', 25000) : null,
    async () => { const u = await openverseFoto(consulta); return u && await http(u, 'buf', 20000) },
    async () => { const u = await pinterestFoto(consulta); return u && await http(u, 'buf', 20000) }
  ]
  for (const paso of pasos) {
    try {
      const b = await paso()
      if (b && b.length > 2000) {
        return await sharp(b).resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer()
      }
    } catch (e) { console.error('[AHORCADO foto]', e.message) }
  }
  return null
}

// ---------- dibujo ----------
const lienzo = () => Buffer.alloc(W * H * 3, 255)
function punto(buf, x, y, r) {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy > r * r) continue
    const px = Math.round(x + dx), py = Math.round(y + dy)
    if (px < 0 || py < 0 || px >= W || py >= H) continue
    const i = (py * W + px) * 3
    buf[i] = 20; buf[i + 1] = 20; buf[i + 2] = 20
  }
}
function linea(buf, x1, y1, x2, y2, r = 3) {
  const pasos = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) || 1
  for (let i = 0; i <= pasos; i++) punto(buf, x1 + (x2 - x1) * i / pasos, y1 + (y2 - y1) * i / pasos, r)
}
function circulo(buf, cx, cy, rad, r = 3) {
  for (let a = 0; a < 360; a++) { const t = a * Math.PI / 180; punto(buf, cx + rad * Math.cos(t), cy + rad * Math.sin(t), r) }
}
function borde(b) {
  for (let i = 0; i < W; i++) for (const t of [0, 1]) {
    for (const [x, y] of [[i, t], [i, H - 1 - t], [t, i], [W - 1 - t, i]]) {
      const k = (y * W + x) * 3
      b[k] = b[k + 1] = b[k + 2] = 190
    }
  }
}
async function dibujo(errores) {
  const b = lienzo()
  linea(b, 50, 370, 250, 370, 4)
  linea(b, 110, 370, 110, 50, 4)
  linea(b, 110, 50, 260, 50, 4)
  linea(b, 260, 50, 260, 95, 3)
  if (errores >= 1) circulo(b, 260, 125, 30)
  if (errores >= 2) linea(b, 260, 155, 260, 250)
  if (errores >= 3) linea(b, 260, 175, 225, 225)
  if (errores >= 4) linea(b, 260, 175, 295, 225)
  if (errores >= 5) linea(b, 260, 250, 230, 315)
  if (errores >= 6) {
    linea(b, 260, 250, 290, 315)
    linea(b, 248, 115, 256, 123, 2); linea(b, 256, 115, 248, 123, 2)
    linea(b, 264, 115, 272, 123, 2); linea(b, 272, 115, 264, 123, 2)
  }
  borde(b)
  return sharp(b, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer()
}

// Un palito por jugador, todos en una sola foto
async function imagen(g) {
  const ps = [...g.jugadores.values()]
  if (!ps.length) ps.push({ errores: 0 })
  const P = ps.length === 1 ? W : 300
  const cols = ps.length <= 2 ? ps.length : 2
  const filas = Math.ceil(ps.length / cols)
  const capas = []
  for (let i = 0; i < ps.length; i++) {
    let png = await dibujo(ps[i].errores)
    if (P !== W) png = await sharp(png).resize(P, P).png().toBuffer()
    capas.push({ input: png, left: (i % cols) * P, top: Math.floor(i / cols) * P })
  }
  return sharp({ create: { width: cols * P, height: filas * P, channels: 3, background: '#ffffff' } })
    .composite(capas).png().toBuffer()
}
const blanco = () => sharp({ create: { width: W, height: H, channels: 3, background: '#ffffff' } }).png().toBuffer()

// ---------- texto ----------
const mostrar = (g) => g.palabra.split('').map(c => c === ' ' ? ' ' : (g.usadas.has(c) ? c : '_')).join(' ')
const completa = (g) => g.palabra.split('').every(c => c === ' ' || g.usadas.has(c))

const cuerpo = (g, aviso = '') => {
  const ps = [...g.jugadores.entries()]
  const lista = ps.length
    ? ps.map(([j, p], i) => `${i + 1}. @${num(j)} › ${p.errores}/${MAX_ERRORES}${p.errores >= MAX_ERRORES ? ' (ahorcado)' : ''}`).join('\n')
    : 'Nadie ha jugado todavía.'
  return `${aviso ? aviso + '\n\n' : ''}✿ *Ahorcado* › ${NIVEL[g.nivel].nombre}\n` +
    `${NIVEL[g.nivel].pista ? `> Pista › ${g.categoria || 'serie'}: ${g.serie}\n` : ''}\n\`${mostrar(g)}\`\n\n` +
    `❀ Premio: ${fmt(g.premio)} | Castigo: ${fmt(g.castigo)}\n` +
    `❀ Letras: ${[...g.usadas].join(' ') || '—'}\n` +
    `❀ Jugadores (${ps.length}/${MAX_JUGADORES}):\n${lista}\n\n` +
    `➤ Responde *citando este mensaje* con una letra o con el nombre completo.`
}

const menu = () =>
  `✿ *Ahorcado*\nElige la dificultad *citando este mensaje* con un número:\n\n` +
  Object.entries(NIVEL).map(([n, l]) => `${n} › ${l.nombre} (gana de ${fmt(l.rango[0])} a ${fmt(l.rango[1])})`).join('\n') +
  `\n\n❀ Pueden adivinar hasta ${MAX_JUGADORES} jugadores.\n❀ Puede salir un personaje, objeto, país, anime, película, animal, videojuego o comida.`

// ---------- envío ----------
async function enviarImagen(sock, g, texto, quoted, img) {
  const buf = img || await imagen(g)
  const sent = await sock.sendMessage(g.chat, { image: buf, caption: texto, mentions: [...g.jugadores.keys()] }, { quoted })
  if (g.key) sock.sendMessage(g.chat, { delete: g.key }).catch(() => {})
  g.key = sent?.key
  g.img = buf
  if (sent?.key?.id) g.ids.add(sent.key.id)
}
async function editar(sock, g, texto, quoted) {
  try {
    await sock.sendMessage(g.chat, { image: g.img, caption: texto, mentions: [...g.jugadores.keys()], edit: g.key })
  } catch {
    await enviarImagen(sock, g, texto, quoted, g.img)
  }
}

// ---------- tiempo ----------
const reiniciar = (g) => {
  clearTimeout(g.timer)
  g.timer = setTimeout(() => expirar(g), INACTIVIDAD)
}
async function expirar(g) {
  juegos.delete(g.chat)
  if (g.fase !== 'jugando' || !g.jugadores.size) return
  const lineas = []
  for (const [j, p] of g.jugadores) {
    if (p.pagado) continue
    p.pagado = true
    lineas.push(`✦ @${num(j)} ${await cobrar(g.chat, j, g.castigo)}.`)
  }
  await g.sock.sendMessage(g.chat, {
    text: `✿ Se acabó el tiempo. Era *${g.nombre}*\n> ${g.serie}\n\n${lineas.join('\n')}`,
    mentions: [...g.jugadores.keys()]
  }).catch(() => {})
}

// ---------- lógica ----------
async function elegir(g, msg, sock, bruto) {
  const t = bruto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
  const nivel = { 1: 1, 2: 2, 3: 3, facil: 1, medio: 2, dificil: 3 }[t]
  if (!nivel) return sock.sendMessage(g.chat, { text: '《✤》 Responde con *1*, *2* o *3*.' }, { quoted: msg })
  g.fase = 'cargando'
  reiniciar(g)
  try {
    await sock.sendMessage(g.chat, { text: `✿ Dificultad *${NIVEL[nivel].nombre}*. Eligiendo qué adivinar...` }, { quoted: msg })
    const p = await pedirPersonaje(nivel)
    recientes.push(p.palabra)
    if (recientes.length > 40) recientes.shift()
    Object.assign(g, {
      nivel, palabra: p.palabra, nombre: p.nombre, serie: p.serie, categoria: p.categoria, wiki: p.wiki, keyword: p.keyword,
      premio: p.premio, castigo: Math.round(p.premio / 2 / 100) * 100, fase: 'jugando'
    })
    g.fotoPromesa = buscarFoto(g).catch(() => null)
    reiniciar(g)
    await enviarImagen(sock, g, cuerpo(g), msg)
  } catch (e) {
    console.error(e)
    clearTimeout(g.timer); juegos.delete(g.chat)
    return msg.reply(msgglobal)
  }
}

async function ganado(g, sock, msg, yo, aviso) {
  clearTimeout(g.timer); juegos.delete(g.chat)
  for (const c of g.palabra) if (c !== ' ') g.usadas.add(c)
  await ganar(g.chat, yo, g.premio)
  const lineas = [`✦ @${num(yo)} ganó *${fmt(g.premio)}*.`]
  for (const [j, p] of g.jugadores) {
    if (j === yo || p.pagado) continue
    p.pagado = true
    lineas.push(`✦ @${num(j)} ${await cobrar(g.chat, j, g.castigo)}.`)
  }
  const texto = `${aviso}\n\n✿ *¡Lo adivinaron!* Era *${g.nombre}*\n> ${g.serie}\n\n${lineas.join('\n')}`
  await enviarImagen(sock, g, texto, msg, (await g.fotoPromesa) || undefined)
}

async function jugar(g, msg, sock, bruto) {
  const intento = limpiar(bruto)
  if (!intento) return
  const yo = msg.sender
  let p = g.jugadores.get(yo)
  const responder = (t) => sock.sendMessage(g.chat, { text: t }, { quoted: msg })
  if (p && p.errores >= MAX_ERRORES) return responder('《✤》 Ya quedaste ahorcado, espera a que termine la partida.')
  if (!p && g.jugadores.size >= MAX_JUGADORES) return responder(`《✤》 Ya hay ${MAX_JUGADORES} jugadores en esta partida.`)
  if (intento.length === 1 && g.usadas.has(intento)) return responder(`《✤》 La letra *${intento}* ya se dijo.`)

  reiniciar(g)
  let cambio = false
  if (!p) { p = { errores: 0, pagado: false }; g.jugadores.set(yo, p); cambio = true }
  const quien = `@${num(yo)}`
  let aviso = '', gano = false

  if (intento.length === 1) {
    g.usadas.add(intento)
    if (g.palabra.includes(intento)) { aviso = `✦ ${quien} acertó con la *${intento}*.`; gano = completa(g) }
    else { p.errores++; cambio = true; aviso = `✦ ${quien} falló con la *${intento}*.` }
  } else if (intento === g.palabra) {
    gano = true
    aviso = `✦ ${quien} dijo el nombre completo.`
  } else {
    p.errores++; cambio = true
    aviso = `✦ ${quien} dijo *${intento}* y no es.`
  }

  if (gano) return ganado(g, sock, msg, yo, aviso)

  if (p.errores >= MAX_ERRORES && !p.pagado) {
    p.pagado = true
    aviso += `\n✦ ${quien} quedó ahorcado y ${await cobrar(g.chat, yo, g.castigo)}.`
  }

  const todos = g.jugadores.size >= MAX_JUGADORES && [...g.jugadores.values()].every(x => x.errores >= MAX_ERRORES)
  if (todos) {
    clearTimeout(g.timer); juegos.delete(g.chat)
    return enviarImagen(sock, g, `${aviso}\n\n✿ *Perdieron todos.* Era *${g.nombre}*\n> ${g.serie}`, msg, FOTO_AL_PERDER ? ((await g.fotoPromesa) || undefined) : undefined)
  }

  const texto = cuerpo(g, aviso)
  return cambio ? enviarImagen(sock, g, texto, msg) : editar(sock, g, texto, msg)
}

async function all({ msg, sock }) {
  const g = juegos.get(msg.chat)
  if (!g || !msg.quoted || !g.ids.has(msg.quoted.id)) return
  const bruto = String(msg.text ?? msg.body ?? '').trim()
  if (!bruto || bruto.length > 30) return
  try {
    if (g.fase === 'menu') return await elegir(g, msg, sock, bruto)
    if (g.fase === 'jugando') return await jugar(g, msg, sock, bruto)
  } catch (e) { console.error(e) }
}

export default {
  command: ['ahorcado', 'hangman'],
  category: 'diversion',
  description: 'Adivina el personaje, objeto, país, anime o película antes de que el muñequito quede ahorcado',
  all,
  run: async ({ msg, sock, args, usedPrefix, isAdmins, isOwner }) => {
    try {
      if (!msg.chat.endsWith('@g.us')) return msg.reply('《✤》 Este juego solo funciona en grupos.')
      if (String(args[0] || '').toLowerCase() === 'fin') {
        if (!isAdmins && !isOwner) return msg.reply(mess.admin)
        const g = juegos.get(msg.chat)
        if (!g) return msg.reply('《✤》 No hay un ahorcado en curso.')
        clearTimeout(g.timer); juegos.delete(msg.chat)
        return msg.reply(`✿ Ahorcado cancelado.${g.nombre ? ` Era *${g.nombre}*.` : ''}`)
      }
      if (juegos.has(msg.chat)) return msg.reply('《✤》 Ya hay una partida en curso. Responde citando el último mensaje del bot.')
      const g = {
        chat: msg.chat, sock, fase: 'menu', nivel: 1, palabra: '', nombre: '', serie: '', premio: 0, castigo: 0,
        usadas: new Set(), jugadores: new Map(), ids: new Set(), key: null, img: null, timer: null
      }
      juegos.set(msg.chat, g)
      reiniciar(g)
      const sent = await sock.sendMessage(msg.chat, { text: menu() }, { quoted: msg })
      g.key = sent?.key
      if (sent?.key?.id) g.ids.add(sent.key.id)
    } catch (e) {
      console.error(e)
      return msg.reply(msgglobal)
    }
  }
}
