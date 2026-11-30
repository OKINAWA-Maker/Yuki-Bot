import fs from 'fs'

const ARCH = './core/system/ruletamute.json'
const CARPETA = './media/ruleta'
const MUTE_MS = 3 * 60 * 1000
const TURNO_MS = 60 * 1000
const COOLDOWN_MS = 10 * 1000
const RONDAS = 3
const GANAR = 2
const MAX_OBJETOS = 8
const OBJ_POR_CARGA = { 1: 0, 2: 2, 3: 4 }
const OBJETOS = ['lupa', 'esposas', 'cerveza', 'cigarros', 'sierra', 'telefono', 'inversor', 'adrenalina', 'medicina']
const ALIAS_OBJ = {
  lupa: 'lupa', esposas: 'esposas', esposa: 'esposas', cerveza: 'cerveza',
  cigarro: 'cigarros', cigarros: 'cigarros', cigarrillos: 'cigarros', sierra: 'sierra',
  telefono: 'telefono', 'teléfono': 'telefono', celular: 'telefono', inversor: 'inversor',
  adrenalina: 'adrenalina', medicina: 'medicina', pastillas: 'medicina'
}
const alias = (w) => (Object.prototype.hasOwnProperty.call(ALIAS_OBJ, w) ? ALIAS_OBJ[w] : null)
const num = (j) => String(j || '').split('@')[0].split(':')[0]
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const azar = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
const HEAD = 'ㅤ۟∩　ׅ　★ ໌　ׅ　𝗥𝗎𝗅𝖾𝗍𝖺　ᰙ'
const RIVAL = new Set(['rival', 'oponente', 'enemigo'])
const YO = new Set(['yo', 'mi', 'me'])

if (!global.__ruletaMute) { try { global.__ruletaMute = JSON.parse(fs.readFileSync(ARCH, 'utf8')) } catch { global.__ruletaMute = {} } }
const mut = global.__ruletaMute
const pend = (global.__ruletaPend ||= {})
const juego = (global.__ruletaJuego ||= {})
const cool = (global.__ruletaCool ||= {})
const guardar = () => { try { fs.writeFileSync(ARCH, JSON.stringify(mut)) } catch {} }

// Borra los mensajes de quien está muteado por la ruleta (si el bot es admin)
export async function before({ msg, sock, isBotAdmins }) {
  const u = mut[msg?.chat]?.[num(msg?.sender)]
  if (!u) return
  if (Date.now() > u) { delete mut[msg.chat][num(msg.sender)]; guardar(); return }
  if (!msg.isGroup || msg.isBot || msg.fromMe || !isBotAdmins) return
  sock.sendMessage(msg.chat, { delete: { remoteJid: msg.chat, fromMe: false, id: msg.key.id, participant: msg.key.participant || msg.sender } }).catch(() => {})
  return true
}

async function idsDe(sock, chat, jid) {
  const ids = new Set([num(jid)])
  const meta = await sock.groupMetadata(chat).catch(() => null)
  const p = meta?.participants?.find((x) => [x.id, x.lid, x.phoneNumber].filter(Boolean).some((v) => num(v) === num(jid)))
  if (p) for (const v of [p.id, p.lid, p.phoneNumber]) if (v) ids.add(num(v))
  return ids
}

// ── Media ──
// Nombre sin extension ni barra ("real")  -> carpeta media/ruleta/real/ y tambien media/ruleta/real.mp4
// Nombre con barra al final ("apuntar/")   -> solo la carpeta
// Nombre con extension ("apuntar.mp4")     -> solo ese archivo exacto
const pick = (a) => (a.length ? a[Math.floor(Math.random() * a.length)] : null)

function listar(dir, re) {
  try { return fs.readdirSync(dir).filter((f) => re.test(f)).map((f) => `${dir}/${f}`) } catch { return [] }
}

function archivosDe(n, re, exts) {
  if (n.endsWith('/')) return listar(`${CARPETA}/${n.slice(0, -1)}`, re)
  if (/\.[a-z0-9]+$/i.test(n)) return fs.existsSync(`${CARPETA}/${n}`) ? [`${CARPETA}/${n}`] : []
  const lista = listar(`${CARPETA}/${n}`, re)
  for (const e of exts) if (fs.existsSync(`${CARPETA}/${n}.${e}`)) lista.push(`${CARPETA}/${n}.${e}`)
  return lista
}

function elegirVideo(nombres) {
  for (const n of nombres) {
    const l = archivosDe(n, /\.mp4$/i, ['mp4'])
    if (l.length) return pick(l)
  }
  return null
}

function elegirImagen(nombres) {
  for (const n of nombres) {
    const l = archivosDe(n, /\.(png|jpe?g|webp)$/i, ['png', 'jpg', 'jpeg', 'webp'])
    if (l.length) return pick(l)
  }
  return null
}

// Envía video o imagen con texto en un solo mensaje; si no hay archivo manda solo el texto.
// tracked = true guarda el mensaje para borrarlo al pasar de ronda (solo si hay duelo g).
const avisados = new Set()
async function enviarMedia(sock, g, msg, tipo, nombres, caption, menciones, tracked = true) {
  const send = (c) => (tracked && g ? enviar(sock, g, msg.chat, c, { quoted: msg }) : intentar(() => sock.sendMessage(msg.chat, c, { quoted: msg })))
  const f = tipo === 'video' ? elegirVideo(nombres) : elegirImagen(nombres)
  if (!f) {
    const k = nombres.join(', ')
    if (!avisados.has(k)) { avisados.add(k); console.warn('ruleta: no hay archivos para', k) }
  }
  if (f) {
    let buf = null
    try { buf = fs.readFileSync(f) } catch (e) { console.error('ruleta: no pude leer', f, '-', e?.message || e) }
    if (buf) {
      const intentos = tipo === 'video'
        ? [{ video: buf, gifPlayback: true, caption, mentions: menciones }, { video: buf, caption, mentions: menciones }]
        : [{ image: buf, caption, mentions: menciones }]
      for (const c of intentos) {
        try { return await send(c) } catch (e) { console.error('ruleta: falló el envío de', f, '-', e?.message || e) }
      }
    }
  }
  return send({ text: caption, mentions: menciones })
}

async function mutear(sock, chat, jid) {
  const hasta = Date.now() + MUTE_MS
  mut[chat] ||= {}
  for (const i of await idsDe(sock, chat, jid)) mut[chat][i] = hasta
  guardar()
}

// Envía un mensaje del duelo y guarda su key para borrarlo al pasar de ronda
async function intentar(fn) {
  for (let i = 0; ; i++) {
    try { return await fn() } catch (e) {
      if (i >= 3) throw e
      await esperar(3000)
    }
  }
}
async function enviar(sock, g, jid, content, opts) {
  const sent = await intentar(() => sock.sendMessage(jid, content, opts))
  if (sent?.key) g.basura.push(sent.key)
  return sent
}

// Borra todo lo que mandó el bot en la ronda
async function limpiar(sock, g) {
  const keys = g.basura.splice(0)
  for (const key of keys) {
    await sock.sendMessage(g.chat, { delete: key }).catch(() => {})
  }
}

async function privado(sock, jid, text) {
  try { await sock.sendMessage(jid, { text }); return true } catch { return false }
}

// ── Escopeta y objetos ──
function darObjetos(g) {
  const n = OBJ_POR_CARGA[g.ronda] || 0
  for (const k of ['a', 'b']) {
    for (let i = 0; i < n && g.items[k].length < MAX_OBJETOS; i++) g.items[k].push(OBJETOS[azar(0, OBJETOS.length - 1)])
  }
}

function cargar(g) {
  const total = azar(2, 8)
  const reales = azar(1, Math.max(1, Math.floor(total / 2)))
  const arr = [...Array(reales).fill(true), ...Array(total - reales).fill(false)]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  g.cartuchos = arr
  g.recargado = true
  darObjetos(g)
}

function cuenta(g) {
  const reales = g.cartuchos.filter(Boolean).length
  return { reales, fogueo: g.cartuchos.length - reales }
}

// Efecto de cada objeto. Devuelve { nota } si funcionó, { error } si no se pudo usar, y murio:true si el usuario se quedó sin vidas
async function aplicar(sock, g, key, item) {
  const otroKey = key === 'a' ? 'b' : 'a'
  const yo = g[key]
  const otro = g[otroKey]
  const FALLO_PRIV = 'No pude mandarte el privado. Escríbele primero al bot por privado.'

  if (item === 'lupa') {
    const real = g.cartuchos[0]
    if (!(await privado(sock, yo, `Lupa: el cartucho actual es ${real ? 'real' : 'de fogueo'}.`))) return { error: FALLO_PRIV }
    return { nota: `@${num(yo)} usó la lupa y miró la recámara.` }
  }
  if (item === 'telefono') {
    if (g.cartuchos.length < 2) return { error: 'Solo queda un cartucho, el teléfono no sirve.' }
    const i = azar(1, g.cartuchos.length - 1)
    if (!(await privado(sock, yo, `Teléfono: el cartucho número ${i + 1} (el actual es el 1) es ${g.cartuchos[i] ? 'real' : 'de fogueo'}.`))) return { error: FALLO_PRIV }
    return { nota: `@${num(yo)} recibió una llamada con información de la escopeta.` }
  }
  if (item === 'inversor') {
    g.cartuchos[0] = !g.cartuchos[0]
    return { nota: `@${num(yo)} usó el inversor: el cartucho actual cambió de polaridad.` }
  }
  if (item === 'cerveza') {
    const exp = g.cartuchos.shift()
    if (g.cartuchos.length === 0) cargar(g)
    return { nota: `@${num(yo)} tomó una cerveza y expulsó un cartucho ${exp ? 'real' : 'de fogueo'}.` }
  }
  if (item === 'esposas') {
    if (g.esposado[otroKey]) return { error: 'Ese jugador ya está esposado.' }
    g.esposado[otroKey] = true
    return { nota: `@${num(yo)} esposó a @${num(otro)}: perderá su próximo turno.` }
  }
  if (item === 'cigarros') {
    if (g.ronda >= RONDAS) return { error: 'En la ronda final no se puede curar.' }
    if (g.v[key] >= g.maxV) return { error: 'Ya tienes las vidas al máximo.' }
    g.v[key]++
    return { nota: `@${num(yo)} fumó un cigarro y recuperó una vida.` }
  }
  if (item === 'sierra') {
    if (g.sierra) return { error: 'La escopeta ya está aserrada.' }
    g.sierra = true
    return { nota: `@${num(yo)} aserró la escopeta: el próximo disparo real quita 2 vidas.` }
  }
  if (item === 'medicina') {
    if (g.ronda >= RONDAS) return { error: 'En la ronda final no se puede curar.' }
    if (Math.random() < 0.4) {
      g.v[key] = Math.min(g.maxV, g.v[key] + 2)
      return { nota: `@${num(yo)} tomó la medicina vencida y recuperó vidas.` }
    }
    g.v[key]--
    const nota = `@${num(yo)} tomó la medicina vencida y perdió una vida.`
    return g.v[key] <= 0 ? { nota, murio: true } : { nota }
  }
  return { error: 'Objeto desconocido.' }
}

// Alguien perdió el duelo: gif final y mute
async function resultadoPerdedor(sock, g, msg, perdedor, ganador, fuentes = ['ultima_vida/ultima.mp4']) {
  const caption = `${HEAD}\n\n𖣣ֶㅤ֯⌗ ✿ ⬭ @${num(perdedor)} perdió el duelo\n𖣣ֶㅤ֯⌗ ✿ ⬭ Ganó @${num(ganador)}\n𖣣ֶㅤ֯⌗ ✿ ⬭ Rondas: @${num(g.a)} ${g.puntos.a} - @${num(g.b)} ${g.puntos.b}\n𖣣ֶㅤ֯⌗ ★ ⬭ Muteado por 3 minutos, sin apelación`
  await mutear(sock, msg.chat, perdedor)
  await enviarMedia(sock, g, msg, 'video', fuentes, caption, [g.a, g.b], false)
}

// ── Duelo estilo Buckshot Roulette: 3 rondas, gana quien gane 2 ──
function armarTimer(sock, g) {
  clearTimeout(g.timer)
  g.timer = setTimeout(async () => {
    if (juego[g.chat] !== g) return
    delete juego[g.chat]
    await limpiar(sock, g)
    sock.sendMessage(g.chat, { text: `《✧》 @${num(g[g.t])} no jugó a tiempo. Duelo cancelado.`, mentions: [g[g.t]] }).catch(() => {})
  }, TURNO_MS)
}

async function pedirDisparo(sock, msg, g) {
  const actual = g[g.t]
  const otro = g[g.t === 'a' ? 'b' : 'a']
  const c = cuenta(g)
  const nota = g.nota ? `${g.nota}\n\n` : ''
  const carga = g.recargado ? (g.ronda > 1 ? 'Nueva carga de la escopeta y nuevos objetos\n\n' : 'Nueva carga de la escopeta\n\n') : ''
  g.nota = ''
  g.recargado = false
  const lista = (k) => (g.items[k].length ? g.items[k].join(', ') : 'ninguno')
  const extra = (g.sierra ? '\nLa escopeta está aserrada: el próximo disparo real quita 2 vidas' : '') +
    (g.esposado.a ? `\n@${num(g.a)} está esposado` : '') + (g.esposado.b ? `\n@${num(g.b)} está esposado` : '') +
    (g.ronda >= RONDAS ? '\nRonda final: no se puede curar (cigarros y medicina no funcionan)' : '')
  const objetos = g.ronda > 1 ? `\n\nObjetos de @${num(g.a)}: ${lista('a')}\nObjetos de @${num(g.b)}: ${lista('b')}` : ''
  const ayuda = g.ronda > 1 ? '\nObjetos (no gastan turno): lupa, esposas, cerveza, cigarros, sierra, telefono, inversor, medicina o adrenalina (roba un objeto del rival)' : ''
  const txt = `${nota}${carga}*Ronda ${g.ronda} de ${RONDAS}* | Rondas ganadas: @${num(g.a)} ${g.puntos.a} - @${num(g.b)} ${g.puntos.b}\n*Turno de @${num(actual)}*\n\nVidas: @${num(g.a)} ${g.v.a} | @${num(g.b)} ${g.v.b}\nEn la escopeta: ${c.reales} real${c.reales === 1 ? '' : 'es'} y ${c.fogueo} de fogueo${extra}${objetos}\n\nCita este mensaje y escribe:\n*rival* para dispararle a @${num(otro)}\n*yo* para dispararte a ti (si es de fogueo, juegas otra vez)${ayuda}`
  const sent = await enviar(sock, g, g.chat, { text: txt, mentions: [g.a, g.b] }, { quoted: msg })
  if (sent?.key?.id) g.msgs.add(sent.key.id)
  armarTimer(sock, g)
}

// Prepara la siguiente ronda: vidas al azar (2 a 4), sin objetos, escopeta nueva
function empezarRonda(g) {
  g.ronda++
  g.maxV = azar(2, 4)
  g.v = { a: g.maxV, b: g.maxV }
  g.items = { a: [], b: [] }
  g.esposado = { a: false, b: false }
  g.sierra = false
  g.nota = ''
  g.t = Math.random() < 0.5 ? 'a' : 'b' // quién empieza, al azar
  cargar(g)
}

async function nuevaRonda(sock, msg, g) {
  empezarRonda(g)
  const regla = g.ronda === 1 ? 'Sin objetos.' : g.ronda === 2 ? 'Dos objetos por carga.' : 'Cuatro objetos por carga. No se puede curar.'
  const caption = `*Ronda ${g.ronda} de ${RONDAS}*\nVidas por jugador: ${g.maxV}\n${regla}`
  await enviarMedia(sock, g, msg, 'video', [`ronda${g.ronda}/`], caption, [g.a, g.b])
  await esperar(azar(3000, 4500))
  await limpiar(sock, g)
  await pedirDisparo(sock, msg, g)
}

// Alguien se quedó sin vidas: termina la ronda (y el duelo si ya ganó 2)
async function finRonda(sock, msg, g, perdedorKey, nota = '') {
  clearTimeout(g.timer)
  const ganadorKey = perdedorKey === 'a' ? 'b' : 'a'
  g.puntos[ganadorKey]++
  await limpiar(sock, g)
  if (g.puntos[ganadorKey] >= GANAR) {
    delete juego[g.chat]
    await resultadoPerdedor(sock, g, msg, g[perdedorKey], g[ganadorKey])
    return
  }
  const texto = `${nota ? nota + '\n\n' : ''}*Ronda ${g.ronda} para @${num(g[ganadorKey])}*\nRondas ganadas: @${num(g.a)} ${g.puntos.a} - @${num(g.b)} ${g.puntos.b}`
  await enviarMedia(sock, null, msg, 'video', ['ronda_fin/'], texto, [g.a, g.b], false)
  await esperar(azar(3000, 4500))
  await nuevaRonda(sock, msg, g)
}

async function iniciarDuelo(sock, msg, a, b) {
  const g = {
    chat: msg.chat, a, b,
    ids: { a: await idsDe(sock, msg.chat, a), b: await idsDe(sock, msg.chat, b) },
    t: 'a',
    ronda: 0,
    maxV: 0,
    v: { a: 0, b: 0 },
    puntos: { a: 0, b: 0 },
    items: { a: [], b: [] },
    esposado: { a: false, b: false },
    sierra: false,
    nota: '',
    cartuchos: [],
    recargado: false,
    msgs: new Set(),
    basura: [],                         // mensajes del bot que se borran al pasar de ronda
    busy: false,
    timer: null
  }
  juego[msg.chat] = g
  await enviarMedia(sock, g, msg, 'video', ['cargar'], 'Cargando la escopeta...', [a, b])
  await esperar(azar(1500, 3000))
  await nuevaRonda(sock, msg, g)
}

function citaAlBot(msg, sock, g) {
  const id = msg.quoted?.id || msg.quoted?.key?.id || msg.msg?.contextInfo?.stanzaId || msg.message?.extendedTextMessage?.contextInfo?.stanzaId
  if (id && g.msgs.has(id)) return true
  if (msg.quoted?.fromMe) return true
  const qs = num(msg.quoted?.sender || msg.quoted?.participant)
  return !!qs && (qs === num(sock.user?.id) || qs === num(sock.user?.lid))
}

// Comprueba que es un jugador, que citó al bot y que es su turno
async function validar(sock, msg, g) {
  const quien = g.ids.a.has(num(msg.sender)) ? 'a' : g.ids.b.has(num(msg.sender)) ? 'b' : null
  if (!quien) return false
  if (!citaAlBot(msg, sock, g)) { await enviar(sock, g, msg.chat, { text: '《✧》 Tienes que citar el mensaje del bot para jugar.' }, { quoted: msg }); return false }
  if (quien !== g.t) { await enviar(sock, g, msg.chat, { text: '《✧》 Espera tu turno.' }, { quoted: msg }); return false }
  if (g.busy) return false
  return true
}

// Pasa el turno al otro jugador, salvo que esté esposado
function pasar(g, desde) {
  const sig = desde === 'a' ? 'b' : 'a'
  if (g.esposado[sig]) {
    g.esposado[sig] = false
    g.t = desde
    return `\n@${num(g[sig])} está esposado y pierde su turno. Juega otra vez @${num(g[desde])}.`
  }
  g.t = sig
  return `\nTurno de @${num(g[sig])}.`
}

async function recuperar(sock, msg, g) {
  if (juego[g.chat] !== g) return
  if (!g.cartuchos.length) cargar(g)
  await esperar(3000)
  try { await limpiar(sock, g); await pedirDisparo(sock, msg, g) }
  catch (e) { console.error('ruleta: no pude retomar el duelo -', e?.message || e); armarTimer(sock, g) }
}

async function disparar(sock, msg, g, modo) {
  if (!(await validar(sock, msg, g))) return
  g.busy = true
  try {
    clearTimeout(g.timer)
    const aSi = modo === 'yo'
    const key = g.t
    const otroKey = key === 'a' ? 'b' : 'a'
    const tirador = g[key]
    const objKey = aSi ? key : otroKey
    const objetivo = g[objKey]

    // yo: SOLO apuntar.mp4. rival: SOLO rival/rival.mp4
    const capApuntar = aSi
      ? `@${num(tirador)} se apunta a sí mismo y aprieta el gatillo...`
      : `@${num(tirador)} le apunta a @${num(objetivo)} y aprieta el gatillo...`
    await enviarMedia(sock, g, msg, 'video', aSi ? ['apuntar.mp4'] : ['rival/rival.mp4'], capApuntar, [tirador, objetivo])
    await esperar(azar(2500, 4000))

    const real = g.cartuchos.shift()
    const dmg = g.sierra ? 2 : 1
    g.sierra = false

    if (real) {
      g.v[objKey] = Math.max(0, g.v[objKey] - dmg)
      if (g.v[objKey] <= 0) {
        await finRonda(sock, msg, g, objKey)
        return
      }
      const aviso = pasar(g, key)
      await enviarMedia(sock, g, msg, 'video', ['real'], `*Bala real.* @${num(objetivo)} perdió ${dmg} vida${dmg > 1 ? 's' : ''} y le quedan ${g.v[objKey]}.${aviso}`, [g.a, g.b])
    } else if (aSi) {
      // Te disparaste con fogueo: te salvas y juegas otra vez (imagen de salvado con el texto)
      await enviarMedia(sock, g, msg, 'image', ['salvo'], `*Era de fogueo.* @${num(tirador)} se salvó y juega otra vez.`, [tirador])
    } else {
      const aviso = pasar(g, key)
      await enviarMedia(sock, g, msg, 'video', ['fogueo'], `*Era de fogueo.* No pasó nada.${aviso}`, [g.a, g.b])
    }

    if (g.cartuchos.length === 0) cargar(g)
    await esperar(azar(2500, 3500))
    await limpiar(sock, g)
    await pedirDisparo(sock, msg, g)
  } catch (e) {
    console.error('ruleta: error en el turno, retomo el duelo -', e?.message || e)
    await recuperar(sock, msg, g)
  } finally { g.busy = false }
}

async function usarObjeto(sock, msg, g, item, pedido = null) {
  if (!(await validar(sock, msg, g))) return
  g.busy = true
  try {
    clearTimeout(g.timer)
    const key = g.t
    const otroKey = key === 'a' ? 'b' : 'a'
    const yo = g[key]
    const otro = g[otroKey]
    const aviso = async (t) => { await enviar(sock, g, msg.chat, { text: `《✧》 ${t}` }, { quoted: msg }); armarTimer(sock, g) }

    const i = g.items[key].indexOf(item)
    if (i < 0) return aviso('No tienes ese objeto.')

    let r
    let robado = null
    if (item === 'adrenalina') {
      const robables = g.items[otroKey].filter((x) => x !== 'adrenalina')
      if (!robables.length) return aviso('El rival no tiene objetos que puedas robar.')
      robado = pedido && robables.includes(pedido) ? pedido : robables[azar(0, robables.length - 1)]
      r = await aplicar(sock, g, key, robado)
      if (r.error) return aviso(r.error)
      g.items[otroKey].splice(g.items[otroKey].indexOf(robado), 1)
      r.nota = `@${num(yo)} usó adrenalina y le robó ${robado} a @${num(otro)}.\n${r.nota}`
    } else {
      r = await aplicar(sock, g, key, item)
      if (r.error) return aviso(r.error)
    }
    g.items[key].splice(g.items[key].indexOf(item), 1)

    if (r.murio) {
      await finRonda(sock, msg, g, key, r.nota)
      return
    }
    await enviarMedia(sock, g, msg, 'video', [`objeto_${robado || item}/`, 'objeto/'], r.nota, [g.a, g.b])
    await esperar(azar(2500, 3500))
    await limpiar(sock, g)
    await pedirDisparo(sock, msg, g)
  } catch (e) {
    console.error('ruleta: error en el turno, retomo el duelo -', e?.message || e)
    await recuperar(sock, msg, g)
  } finally { g.busy = false }
}

// Escucha "aceptar / rechazar", "rival / yo" y los objetos
async function all({ msg, sock }) {
  if (!msg.isGroup) return
  const t = String(msg.text ?? msg.body ?? '').trim().toLowerCase()
  if (!t) return

  const g = juego[msg.chat]
  if (g) {
    if (RIVAL.has(t)) return disparar(sock, msg, g, 'rival')
    if (YO.has(t)) return disparar(sock, msg, g, 'yo')
    const [w1, w2] = t.split(/\s+/)
    if (alias(w1) === 'adrenalina') return usarObjeto(sock, msg, g, 'adrenalina', w2 ? alias(w2) : null)
    if (alias(t)) return usarObjeto(sock, msg, g, alias(t))
  }
  const p = pend[msg.chat]
  if (!p) return
  if (Date.now() > p.hasta) { delete pend[msg.chat]; return }
  if (!p.ids.has(num(msg.sender))) return
  if (t === 'rechazar') { delete pend[msg.chat]; return sock.sendMessage(msg.chat, { text: '《✧》 Reto rechazado.' }, { quoted: msg }) }
  if (t !== 'aceptar') return
  delete pend[msg.chat]
  await iniciarDuelo(sock, msg, p.a, p.b)
}

export default {
  command: ['ruleta', 'ruletarusa'],
  category: 'diversion',
  description: 'Ruleta estilo Buckshot Roulette: etiqueta a alguien, duelo a 3 rondas con vidas, objetos y escopeta. El que pierda el duelo queda muteado 3 minutos.',
  uso: '[@usuario]',
  all,
  run: async ({ msg, sock, args, isAdmins, isOwner }) => {
    try {
      if (!msg.isGroup) return msg.reply('《✧》 Solo funciona en grupos.')
      if (/^(fin|cancelar)$/i.test(String(args?.[0] || ''))) {
        const g0 = juego[msg.chat]
        if (!g0 && !pend[msg.chat]) return msg.reply('《✧》 No hay ninguna ruleta en curso.')
        const jug = g0 && (g0.ids.a.has(num(msg.sender)) || g0.ids.b.has(num(msg.sender)))
        if (!jug && !isAdmins && !isOwner) return msg.reply('《✧》 Solo los jugadores o un admin pueden cancelar la ruleta.')
        if (g0) { clearTimeout(g0.timer); await limpiar(sock, g0) }
        delete juego[msg.chat]; delete pend[msg.chat]
        return msg.reply('《✧》 Ruleta cancelada.')
      }
      const falta = Math.ceil(((cool[msg.sender] || 0) - Date.now()) / 1000)
      if (falta > 0) return msg.reply(`《✧》 Espera ${falta} segundo${falta === 1 ? '' : 's'} antes de jugar otra vez.`)
      if (juego[msg.chat]) return msg.reply('《✧》 Ya hay un duelo en curso en este grupo.')
      const objetivo = msg.mentionedJid?.[0] || msg.quoted?.sender
      if (!objetivo || num(objetivo) === num(msg.sender)) return msg.reply('《✧》 Tienes que etiquetar o mencionar a alguien para jugar. Ejemplo: .ruleta @usuario')
      if (num(objetivo) === num(sock.user?.id)) return msg.reply('《✧》 El bot no juega.')
      if (pend[msg.chat] && Date.now() < pend[msg.chat].hasta) return msg.reply('《✧》 Ya hay un reto pendiente en este grupo.')
      cool[msg.sender] = Date.now() + COOLDOWN_MS
      pend[msg.chat] = { a: msg.sender, b: objetivo, ids: await idsDe(sock, msg.chat, objetivo), hasta: Date.now() + 60000 }
      await enviarMedia(sock, null, msg, 'video', ['reto'], `@${num(msg.sender)} retó a @${num(objetivo)} a la ruleta rusa.\n\nDuelo a ${RONDAS} rondas: gana quien gane ${GANAR}. En cada ronda las vidas son al azar. En tu turno disparas al rival o te disparas a ti: si te disparas y es de fogueo, juegas otra vez. Desde la ronda 2 hay objetos. El que pierda el duelo queda muteado 3 minutos.\n@${num(objetivo)}, responde *aceptar* o *rechazar* (60 s).`, [msg.sender, objetivo], false)
    } catch (e) { console.error('ruleta:', e); await msg.reply(msgglobal) }
  }
}
