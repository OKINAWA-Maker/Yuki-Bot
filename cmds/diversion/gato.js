import sharp from 'sharp'
import fs from 'fs'

const S = 600
const INACTIVIDAD = 10 * 60 * 1000
const INVITACION = 3 * 60 * 1000
const partidas = new Map()
const LINEAS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

const num = (j) => String(j || '').split('@')[0].split(':')[0]
const mismo = (a, b) => !!a && !!b && num(a) === num(b)
const dormir = (ms) => new Promise(r => setTimeout(r, ms))
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

// ---------- canvas (tarjeta decorada). Si no está disponible se usa el tablero simple de sharp ----------
let CV = null
let FUENTE = 'sans-serif'
try {
  const m = await import('canvas')
  CV = m.createCanvas ? m : m.default
  const reg = ['/system/fonts/Roboto-Regular.ttf', '/system/fonts/RobotoStatic-Regular.ttf', '/system/fonts/NotoSans-Regular.ttf', '/system/fonts/DroidSans.ttf'].find((f) => fs.existsSync(f))
  const neg = ['/system/fonts/Roboto-Bold.ttf', '/system/fonts/RobotoStatic-Bold.ttf', '/system/fonts/NotoSans-Bold.ttf'].find((f) => fs.existsSync(f))
  if (reg) {
    CV.registerFont(reg, { family: 'GatoTarjeta' })
    CV.registerFont(neg || reg, { family: 'GatoTarjeta', weight: 'bold' })
    FUENTE = 'GatoTarjeta'
  }
} catch (e) { console.warn('[gato] canvas no disponible, uso el tablero simple:', e?.message || e) }

// ---------- colores del tablero simple ----------
const C = {
  fondoA: [26, 16, 64], fondoB: [59, 26, 110],
  rosa: [255, 92, 138], cian: [76, 216, 255], panel: [34, 24, 84],
  celda: [48, 36, 112], celdaX: [84, 36, 96], celdaO: [30, 64, 112],
  numero: [135, 124, 190], oro: [255, 216, 77],
  sombraX: [120, 30, 62], sombraO: [20, 90, 130], sombraOro: [110, 90, 10]
}

// ---------- dibujo del tablero simple (sharp) ----------
function px(b, x, y, c) {
  x = Math.round(x); y = Math.round(y)
  if (x < 0 || y < 0 || x >= S || y >= S) return
  const i = (y * S + x) * 3
  b[i] = c[0]; b[i + 1] = c[1]; b[i + 2] = c[2]
}
function disco(b, cx, cy, r, c) {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy <= r * r) px(b, cx + dx, cy + dy, c)
  }
}
function trazo(b, x1, y1, x2, y2, r, c) {
  const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) || 1
  for (let i = 0; i <= n; i++) disco(b, x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, r, c)
}
function anillo(b, cx, cy, rad, r, c) {
  const n = Math.ceil(2 * Math.PI * rad)
  for (let i = 0; i < n; i++) {
    const t = i / n * 2 * Math.PI
    disco(b, cx + rad * Math.cos(t), cy + rad * Math.sin(t), r, c)
  }
}
function rect(b, x0, y0, w, h, rad, c) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const dx = Math.max(x0 + rad - x, 0, x - (x0 + w - 1 - rad))
    const dy = Math.max(y0 + rad - y, 0, y - (y0 + h - 1 - rad))
    if (dx * dx + dy * dy <= rad * rad) px(b, x, y, c)
  }
}
function fondo() {
  const b = Buffer.alloc(S * S * 3)
  for (let y = 0; y < S; y++) {
    const t = y / (S - 1)
    const c = [0, 1, 2].map(k => Math.round(C.fondoA[k] + (C.fondoB[k] - C.fondoA[k]) * t))
    for (let x = 0; x < S; x++) px(b, x, y, c)
  }
  let s = 7
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296
  for (let i = 0; i < 80; i++) disco(b, Math.floor(rnd() * S), Math.floor(rnd() * S), rnd() < 0.3 ? 2 : 1, [200, 190, 255])
  return b
}

const SEG = { a: [0, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, 1, .5] }
const DIG = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }
function digito(b, n, cx, cy, c) {
  const w = 30, h = 52
  for (const s of DIG[n]) {
    const [x1, y1, x2, y2] = SEG[s]
    trazo(b, cx - w / 2 + x1 * w, cy - h / 2 + y1 * h, cx - w / 2 + x2 * w, cy - h / 2 + y2 * h, 3, c)
  }
}

const centro = (i) => [50 + (i % 3) * 170 + 80, 50 + Math.floor(i / 3) * 170 + 80]

async function imagenSimple(g, ganadora) {
  const b = fondo()
  rect(b, 34, 34, 532, 532, 40, C.rosa)
  rect(b, 38, 38, 524, 524, 36, C.cian)
  rect(b, 42, 42, 516, 516, 33, C.panel)
  for (let i = 0; i < 9; i++) {
    const v = g.tablero[i]
    const x0 = 50 + (i % 3) * 170, y0 = 50 + Math.floor(i / 3) * 170
    rect(b, x0, y0, 160, 160, 24, v === 'X' ? C.celdaX : v === 'O' ? C.celdaO : C.celda)
    const [cx, cy] = [x0 + 80, y0 + 80]
    if (!v) digito(b, i + 1, cx, cy, C.numero)
    else if (v === 'X') {
      trazo(b, cx - 42, cy - 42, cx + 42, cy + 42, 13, C.sombraX); trazo(b, cx + 42, cy - 42, cx - 42, cy + 42, 13, C.sombraX)
      trazo(b, cx - 42, cy - 42, cx + 42, cy + 42, 9, C.rosa); trazo(b, cx + 42, cy - 42, cx - 42, cy + 42, 9, C.rosa)
    } else {
      anillo(b, cx, cy, 48, 13, C.sombraO)
      anillo(b, cx, cy, 48, 9, C.cian)
    }
  }
  if (ganadora) {
    const [x1, y1] = centro(ganadora[0]), [x2, y2] = centro(ganadora[2])
    const d = Math.hypot(x2 - x1, y2 - y1) || 1
    const ex = (x2 - x1) / d * 40, ey = (y2 - y1) / d * 40
    trazo(b, x1 - ex, y1 - ey, x2 + ex, y2 + ey, 14, C.sombraOro)
    trazo(b, x1 - ex, y1 - ey, x2 + ex, y2 + ey, 9, C.oro)
  }
  return sharp(b, { raw: { width: S, height: S, channels: 3 } }).png().toBuffer()
}

// ---------- perfiles (foto y nombre de los jugadores) ----------
async function foto(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, 'image')
    if (!url) return null
    const r = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!r.ok) return null
    return await CV.loadImage(Buffer.from(await r.arrayBuffer()))
  } catch { return null }
}
async function nombre(sock, jid, pushName) {
  const c = []
  if (pushName) c.push(pushName)
  try { c.push(await sock.getName?.(jid)) } catch {}
  try { const k = sock.store?.contacts?.[jid]; c.push(k?.name, k?.notify, k?.verifiedName) } catch {}
  const n = c.find((x) => typeof x === 'string' && x.trim() && !/^\+?\d[\d\s]*$/.test(x.trim()))
  return n ? n.trim() : '+' + num(jid)
}
async function cargarPerfiles(sock, g, pushX) {
  g.perfil = { x: { nombre: '+' + num(g.x), img: null }, o: { nombre: '+' + num(g.o), img: null } }
  try {
    const [nx, no, fx, fo] = await Promise.all([
      nombre(sock, g.x, pushX), nombre(sock, g.o, null),
      CV ? foto(sock, g.x) : null, CV ? foto(sock, g.o) : null
    ])
    g.perfil = { x: { nombre: nx, img: fx }, o: { nombre: no, img: fo } }
  } catch (e) { console.error('[gato] perfiles:', e?.message || e) }
}

// ---------- tarjeta decorada (estilo .perfil) ----------
const W = 900, H = 1450
const VERDE = '#2ee59d', AZUL = '#7fe6ff', TXT = '#e8fff6', DIM = '#5fae92', LIMA = '#b8ff6b'

function esp(ctx, str, x, y, sp, align = 'left') {
  const cs = [...String(str)]
  const ws = cs.map((ch) => ctx.measureText(ch).width + sp)
  const total = ws.reduce((a, b) => a + b, 0) - sp
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x
  const al = ctx.textAlign
  ctx.textAlign = 'left'
  cs.forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += ws[i] })
  ctx.textAlign = al
}
function ajustar(ctx, str, maxW) {
  let s = String(str)
  if (ctx.measureText(s).width <= maxW) return s
  while (s.length > 1 && ctx.measureText(s + '...').width > maxW) s = s.slice(0, -1)
  return s + '...'
}
function panel(ctx, x, y, w, h, r, borde = '#14664d', relleno = 'rgba(8,48,36,0.55)', ancho = 2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = relleno; ctx.fill()
  ctx.lineWidth = ancho; ctx.strokeStyle = borde; ctx.stroke()
}
function avatar(ctx, perfil, cx, cy, r, activo) {
  ctx.save()
  ctx.shadowColor = VERDE; ctx.shadowBlur = activo ? 28 : 10
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2)
  ctx.fillStyle = activo ? VERDE : '#1c6b52'; ctx.fill()
  ctx.restore()
  ctx.save()
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip()
  if (perfil.img) {
    const s = Math.max(2 * r / perfil.img.width, 2 * r / perfil.img.height)
    const w = perfil.img.width * s, h = perfil.img.height * s
    ctx.drawImage(perfil.img, cx - w / 2, cy - h / 2, w, h)
  } else {
    ctx.fillStyle = '#0c3a2c'; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r)
    ctx.fillStyle = VERDE; ctx.font = `bold ${Math.round(r * 1.1)}px ${FUENTE}`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText((String(perfil.nombre).replace(/^\+/, '')[0] || '?').toUpperCase(), cx, cy + 3)
  }
  ctx.restore()
}

function tarjeta(g, ganadora) {
  const canvas = CV.createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  const nom = (f) => g.nombreReal?.[f === 'X' ? 'x' : 'o'] || g.perfil[f === 'X' ? 'x' : 'o'].nombre
  const lleno = g.tablero.every(Boolean)

  // fondo y marco
  ctx.fillStyle = '#020d09'; ctx.fillRect(0, 0, W, H)
  const gr = ctx.createLinearGradient(0, 0, 0, H)
  gr.addColorStop(0, '#0a3a2b'); gr.addColorStop(1, '#03150f')
  ctx.beginPath(); ctx.roundRect(20, 20, W - 40, H - 40, 44)
  ctx.fillStyle = gr; ctx.fill()
  ctx.lineWidth = 3; ctx.strokeStyle = '#1f8f68'; ctx.stroke()

  // esquinas
  ctx.save()
  ctx.strokeStyle = VERDE; ctx.lineWidth = 5; ctx.lineCap = 'round'
  const e = 54, L = 70
  for (const [ax, ay, dx, dy] of [[e, e, 1, 1], [W - e, e, -1, 1], [e, H - e, 1, -1], [W - e, H - e, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(ax, ay + dy * L); ctx.lineTo(ax, ay); ctx.lineTo(ax + dx * L, ay); ctx.stroke()
  }
  ctx.restore()

  // encabezado
  ctx.fillStyle = '#8fe6c4'; ctx.font = `bold 28px ${FUENTE}`
  esp(ctx, 'GATO  ·  3 EN RAYA', W / 2, 108, 6, 'center')
  ctx.strokeStyle = '#1f8f68'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(110, 98); ctx.lineTo(220, 98); ctx.moveTo(680, 98); ctx.lineTo(790, 98); ctx.stroke()

  // jugadores
  for (const j of [{ f: 'X', k: 'x', x0: 60 }, { f: 'O', k: 'o', x0: 455 }]) {
    const activo = !ganadora && !lleno && g.turno === j.f
    const gano = !!ganadora && g.tablero[ganadora[0]] === j.f
    const col = j.f === 'X' ? VERDE : AZUL
    const marca = activo || gano
    panel(ctx, j.x0, 150, 385, 200, 34, marca ? col : '#14664d', 'rgba(8,48,36,0.6)', marca ? 4 : 2)
    avatar(ctx, { nombre: nom(j.f), img: g.perfil[j.k].img }, j.x0 + 90, 250, 52, marca)
    ctx.textAlign = 'left'
    ctx.fillStyle = TXT; ctx.font = `bold 32px ${FUENTE}`
    ctx.fillText(ajustar(ctx, nom(j.f), 195), j.x0 + 165, 232)
    const sub = String(g[j.k]).endsWith('@s.whatsapp.net') ? '@' + num(g[j.k]) : ''
    ctx.fillStyle = DIM; ctx.font = `22px ${FUENTE}`
    ctx.fillText(sub, j.x0 + 165, 266)
    panel(ctx, j.x0 + 165, 286, 160, 44, 16, col, 'rgba(6,36,27,0.8)', 2)
    ctx.fillStyle = col; ctx.font = `bold 22px ${FUENTE}`
    esp(ctx, `FICHA ${j.f}`, j.x0 + 245, 316, 3, 'center')
  }

  // barra de estado
  panel(ctx, 60, 372, 780, 84, 26)
  ctx.textAlign = 'left'
  ctx.fillStyle = DIM; ctx.font = `20px ${FUENTE}`
  esp(ctx, 'ESTADO', 92, 402, 4)
  let estado
  if (ganadora) estado = `GANA ${nom(g.tablero[ganadora[0]])}`
  else if (lleno) estado = 'EMPATE'
  else estado = `TURNO › ${nom(g.turno)}`
  ctx.fillStyle = ganadora ? LIMA : TXT; ctx.font = `bold 32px ${FUENTE}`
  ctx.fillText(ajustar(ctx, estado, 520), 92, 440)
  ctx.fillStyle = VERDE; ctx.font = `bold 26px ${FUENTE}`
  esp(ctx, `RONDA ${g.ronda}`, 810, 424, 3, 'right')

  // estadísticas
  const jugadas = g.tablero.filter(Boolean).length
  const stats = [['RONDA', g.ronda], ['EMPATES', g.empates], ['JUGADAS', jugadas]]
  stats.forEach(([etq, val], i) => {
    const x = 60 + i * 265
    panel(ctx, x, 478, 250, 110, 26)
    ctx.textAlign = 'center'
    ctx.fillStyle = TXT; ctx.font = `bold 44px ${FUENTE}`
    ctx.fillText(String(val), x + 125, 535)
    ctx.fillStyle = DIM; ctx.font = `20px ${FUENTE}`
    esp(ctx, etq, x + 125, 568, 4, 'center')
  })

  // tablero
  const bx = (W - 632) / 2, by = 618
  for (let i = 0; i < 9; i++) {
    const v = g.tablero[i]
    const x = bx + (i % 3) * 216, y = by + Math.floor(i / 3) * 216
    const enLinea = !!ganadora && ganadora.includes(i)
    panel(ctx, x, y, 200, 200, 28, enLinea ? LIMA : '#17775a', enLinea ? 'rgba(40,110,60,0.55)' : 'rgba(7,40,30,0.85)', enLinea ? 4 : 2)
    const cx = x + 100, cy = y + 100
    ctx.save()
    if (!v) {
      ctx.fillStyle = '#2a7a60'; ctx.font = `bold 84px ${FUENTE}`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(String(i + 1), cx, cy + 4)
    } else if (v === 'X') {
      ctx.shadowColor = VERDE; ctx.shadowBlur = 22
      ctx.strokeStyle = VERDE; ctx.lineWidth = 20; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(cx - 48, cy - 48); ctx.lineTo(cx + 48, cy + 48)
      ctx.moveTo(cx + 48, cy - 48); ctx.lineTo(cx - 48, cy + 48); ctx.stroke()
    } else {
      ctx.shadowColor = AZUL; ctx.shadowBlur = 22
      ctx.strokeStyle = AZUL; ctx.lineWidth = 18
      ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.stroke()
    }
    ctx.restore()
  }
  if (ganadora) {
    const c0 = (i) => [bx + (i % 3) * 216 + 100, by + Math.floor(i / 3) * 216 + 100]
    const [x1, y1] = c0(ganadora[0]), [x2, y2] = c0(ganadora[2])
    ctx.save()
    ctx.shadowColor = LIMA; ctx.shadowBlur = 24
    ctx.strokeStyle = LIMA; ctx.lineWidth = 12; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
    ctx.restore()
  }

  // código de barras
  panel(ctx, 60, 1272, 780, 80, 26)
  let seed = 0
  for (const ch of String(g.chat) + g.ronda) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647
  const idPartida = seed % 10000
  let s2 = seed || 7
  const rnd = () => (s2 = (s2 * 1664525 + 1013904223) % 4294967296) / 4294967296
  ctx.fillStyle = '#4fbf93'
  for (let x = 88; x < 610;) {
    const w = 3 + Math.floor(rnd() * 5)
    ctx.fillRect(x, 1290, w, 44)
    x += w + 3
  }
  ctx.textAlign = 'right'; ctx.fillStyle = TXT; ctx.font = `bold 26px ${FUENTE}`
  esp(ctx, `ID ${String(idPartida).padStart(4, '0')}`, 812, 1322, 3, 'right')

  // pie
  ctx.fillStyle = '#2f8d6c'; ctx.font = `22px ${FUENTE}`
  esp(ctx, ganadora || lleno ? `escribe ${g.prefix || '.'}gato @usuario para jugar` : 'cita esta imagen y escribe del 1 al 9', W / 2, 1396, 2, 'center')

  return canvas.toBuffer('image/png')
}

async function imagen(g, ganadora) {
  if (CV && g.perfil) {
    try { return tarjeta(g, ganadora) }
    catch (e) { console.error('[gato] la tarjeta falló, uso el tablero simple:', e?.message || e) }
  }
  return imagenSimple(g, ganadora)
}

// ---------- textos ----------
const reglas = (p) =>
  `❀ *Cómo se juega:*\n` +
  `1. En tu turno *cita la imagen del bot*.\n` +
  `2. Escribe solo el número de la casilla (del 1 al 9).\n` +
  `3. Gana quien haga 3 en línea. Si hay empate, empieza otra ronda sola.\n` +
  `4. Para terminar escribe *${p}gato fin*.`

const cuerpo = (g, aviso = '') =>
  `${aviso ? aviso + '\n\n' : ''}✿ *Gato* › Ronda ${g.ronda}\n` +
  `❀ X › @${num(g.x)}\n❀ O › @${num(g.o)}\n❀ Empates: ${g.empates}\n\n` +
  `➤ Turno de @${num(g.turno === 'X' ? g.x : g.o)} (${g.turno}).\n` +
  `Cita *esta imagen* y escribe un número del 1 al 9.`

// ---------- envío ----------
async function enviar(sock, g, texto, quoted, ganadora) {
  if (g.cargando) await g.cargando
  const img = await imagen(g, ganadora)
  const sent = await sock.sendMessage(g.chat, { image: img, caption: texto, mentions: [g.x, g.o] }, { quoted })
  if (g.key) sock.sendMessage(g.chat, { delete: g.key }).catch(() => {})
  g.key = sent?.key
  if (sent?.key?.id) g.ids.add(sent.key.id)
}

// ---------- tiempo ----------
const reiniciar = (g, ms) => {
  clearTimeout(g.timer)
  g.timer = setTimeout(() => expirar(g), ms)
}
async function expirar(g) {
  if (partidas.get(g.chat) !== g) return
  partidas.delete(g.chat)
  const texto = g.fase === 'invitacion'
    ? `✿ @${num(g.o)} no respondió, la invitación venció.`
    : '✿ Partida de gato cerrada por inactividad.'
  await g.sock.sendMessage(g.chat, { text: texto, mentions: [g.x, g.o] }).catch(() => {})
}

// ---------- lógica ----------
async function responder(g, msg, sock, bruto) {
  if (!mismo(msg.sender, g.o)) return
  const t = norm(bruto)
  if (['si', 'acepto', 'ok', 'dale', 'va', 'claro'].includes(t)) {
    if (msg.pushName) (g.nombreReal ||= {}).o = msg.pushName
    g.fase = 'jugando'
    g.turno = 'X'
    reiniciar(g, INACTIVIDAD)
    return enviar(sock, g, cuerpo(g, `✦ ¡Reto aceptado!\n\n${reglas(g.prefix)}`), msg)
  }
  if (['no', 'nel', 'rechazo', 'paso'].includes(t)) {
    clearTimeout(g.timer); partidas.delete(g.chat)
    if (g.key) sock.sendMessage(g.chat, { delete: g.key }).catch(() => {})
    return sock.sendMessage(g.chat, { text: `✿ @${num(g.o)} rechazó la partida.`, mentions: [g.o] }, { quoted: msg })
  }
}

async function mover(g, msg, sock, bruto) {
  const yo = msg.sender
  const ficha = mismo(yo, g.x) ? 'X' : mismo(yo, g.o) ? 'O' : null
  if (!ficha) return
  if (msg.pushName) (g.nombreReal ||= {})[ficha === 'X' ? 'x' : 'o'] = msg.pushName
  const r = (t) => sock.sendMessage(g.chat, { text: t }, { quoted: msg })
  if (!/^[1-9]$/.test(bruto)) return r('《✤》 Escribe un número del 1 al 9.')
  if (ficha !== g.turno) return r('《✤》 Todavía no es tu turno.')
  const i = Number(bruto) - 1
  if (g.tablero[i]) return r('《✤》 Esa casilla ya está ocupada. Elige otra.')

  reiniciar(g, INACTIVIDAD)
  g.tablero[i] = ficha
  const quien = `@${num(yo)}`
  const jugada = `✦ ${quien} puso ${ficha} en la casilla ${bruto}.`
  const gan = LINEAS.find(l => l.every(k => g.tablero[k] === ficha))

  if (gan) {
    clearTimeout(g.timer); partidas.delete(g.chat)
    return enviar(sock, g, `${jugada}\n\n✿ *¡Ganó ${quien}!* (${ficha}) en la ronda ${g.ronda}.\n❀ Empates antes: ${g.empates}`, msg, gan)
  }

  if (g.tablero.every(Boolean)) {
    g.fase = 'pausa'
    await enviar(sock, g, `${jugada}\n\n✿ *Empate* en la ronda ${g.ronda}. Preparando otra ronda...`, msg)
    await dormir(2500)
    if (partidas.get(g.chat) !== g) return
    g.empates++; g.ronda++
    g.tablero = Array(9).fill('')
    g.turno = g.ronda % 2 ? 'X' : 'O'
    g.fase = 'jugando'
    reiniciar(g, INACTIVIDAD)
    return enviar(sock, g, cuerpo(g, `✦ Empate. Empieza la ronda ${g.ronda}.`), msg)
  }

  g.turno = ficha === 'X' ? 'O' : 'X'
  return enviar(sock, g, cuerpo(g, jugada), msg)
}

async function all({ msg, sock }) {
  const g = partidas.get(msg.chat)
  if (!g || !msg.quoted || !g.ids.has(msg.quoted.id)) return
  const bruto = String(msg.text ?? msg.body ?? '').trim()
  if (!bruto || bruto.length > 20) return
  try {
    if (g.fase === 'invitacion') return await responder(g, msg, sock, bruto)
    if (g.fase === 'jugando') return await mover(g, msg, sock, bruto)
  } catch (e) { console.error(e) }
}

export default {
  command: ['gato', 'tictactoe', 'tresenraya', '3enraya'],
  category: 'diversion',
  description: 'Juega al gato (3 en raya) contra otro miembro del grupo',
  all,
  run: async ({ msg, sock, args, usedPrefix, isAdmins, isOwner }) => {
    try {
      if (!msg.chat.endsWith('@g.us')) return msg.reply('《✤》 Este juego solo funciona en grupos.')
      const p = usedPrefix || '.'
      const sub = norm(args[0])
      const actual = partidas.get(msg.chat)

      if (sub === 'ayuda' || sub === 'help') {
        return msg.reply(`✿ *Gato (3 en raya)*\nReta a alguien con *${p}gato @usuario*\n\n${reglas(p)}`)
      }

      // Muestra cómo se ve la tarjeta, sin empezar una partida
      if (sub === 'prueba') {
        const otro = [].concat(msg.mentionedJid || msg.mentions || [])[0] || msg.sender
        const f = { chat: msg.chat, prefix: p, x: msg.sender, o: otro, tablero: ['X', 'O', 'X', '', 'O', '', '', 'X', ''], turno: 'O', ronda: 2, empates: 1 }
        await cargarPerfiles(sock, f, msg.pushName)
        const img = await imagen(f, null)
        return sock.sendMessage(msg.chat, { image: img, caption: '✿ Así se ve el tablero de gato.' }, { quoted: msg })
      }

      if (sub === 'fin') {
        if (!actual) return msg.reply('《✤》 No hay una partida de gato en curso.')
        const jugador = mismo(msg.sender, actual.x) || mismo(msg.sender, actual.o)
        if (!jugador && !isAdmins && !isOwner) return msg.reply('《✤》 Solo los jugadores o un admin pueden terminar la partida.')
        clearTimeout(actual.timer); partidas.delete(msg.chat)
        return msg.reply('✿ Partida de gato cancelada.')
      }

      if (actual) return msg.reply('《✤》 Ya hay una partida de gato en este grupo. Espera a que termine o usa *' + p + 'gato fin*.')

      const rival = [].concat(msg.mentionedJid || msg.mentions || [])[0] || msg.quoted?.sender
      if (!rival) return msg.reply(`✿ *Gato (3 en raya)*\nMenciona a tu rival: *${p}gato @usuario*\n\n${reglas(p)}`)
      if (mismo(rival, msg.sender)) return msg.reply('《✤》 No puedes jugar contra ti mismo.')
      const botId = String(sock.user?.id || '')
      if (mismo(rival, botId)) return msg.reply('《✤》 Yo no juego, soy el árbitro.')

      const g = {
        chat: msg.chat, sock, prefix: p, fase: 'invitacion', x: msg.sender, o: rival,
        tablero: Array(9).fill(''), turno: 'X', ronda: 1, empates: 0, ids: new Set(), key: null, timer: null
      }
      partidas.set(msg.chat, g)
      g.cargando = cargarPerfiles(sock, g, msg.pushName)
      reiniciar(g, INVITACION)
      const sent = await sock.sendMessage(msg.chat, {
        text: `✿ *Gato (3 en raya)*\n@${num(msg.sender)} te reta a una partida, @${num(rival)}.\n\n` +
          `➤ Responde *citando este mensaje* con *si* para aceptar o *no* para rechazar.\n\n${reglas(p)}`,
        mentions: [msg.sender, rival]
      }, { quoted: msg })
      g.key = sent?.key
      if (sent?.key?.id) g.ids.add(sent.key.id)
    } catch (e) { console.error('[gato]', e);
      console.error(e)
      return msg.reply(msgglobal)
    }
  }
}
