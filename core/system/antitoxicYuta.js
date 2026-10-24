import fs from 'fs'
import path from 'path'
import axios from 'axios'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIR = path.join(process.cwd(), 'storage')
const FILE = path.join(DIR, 'antitoxic.json')

const LIMITE = 3
const CADUCA = 24 * 60 * 60 * 1000

const CHATGPT_API = 'https://api.alyacore.xyz/ai/chatgpt'
const CHATGPT_KEY = 'Duarte-zz12'

let DB = { extras: {}, strikes: {} }

try {
  DB = {
    ...DB,
    ...JSON.parse(fs.readFileSync(FILE, 'utf8'))
  }
} catch {}

function guardar() {
  try {
    if (!fs.existsSync(DIR)) {
      fs.mkdirSync(DIR, { recursive: true })
    }

    fs.writeFileSync(FILE, JSON.stringify(DB))
  } catch (e) {
    console.error('antitoxic guardar:', e.message)
  }
}

const numero = j =>
  String(j || '')
    .split('@')[0]
    .split(':')[0]

// ───── Lista base ─────

const WORDS = [
  'puta', 'puto', 'putita', 'putito', 'putamadre', 'hijueputa', 'hijoeputa', 'hijoputa',
  'hijodeputa', 'hijadeputa', 'hijodelagranputa', 'hdp', 'ptm', 'ctm',
  'conchetumadre', 'conchatumadre', 'conchesumadre', 'conchadetumadre',
  'pendejo', 'pendeja', 'pendejada', 'mierda', 'comemierda', 'vetealamierda', 'andatealamierda',
  'cabron', 'cabrona', 'malparido', 'malparida', 'gonorrea', 'marica', 'maricon', 'maricona',
  'joto', 'culero', 'culera', 'culiao', 'culiado', 'verga', 'vergon', 'vetealaverga',
  'chinga', 'chingar', 'chingada', 'chingado', 'chingatumadre', 'pinche',
  'mamaverga', 'mamaguevo', 'mamahuevo', 'guevon', 'huevon', 'webon', 'weon',
  'imbecil', 'idiota', 'estupido', 'estupida', 'retrasado', 'retrasada', 'mongolico',
  'subnormal', 'zorra', 'prostituta', 'ramera', 'cerote', 'pajero', 'pajera', 'lameculos',
  'boludo', 'pelotudo', 'tarado', 'malnacido', 'bastardo', 'desgraciado', 'desgraciada',
  'ojete', 'puneta', 'jodete', 'gilipollas', 'cojudo', 'chupapija',
  'fuck', 'fucker', 'fucking', 'motherfucker', 'shit', 'shitty', 'bitch', 'asshole',
  'bastard', 'dickhead', 'cunt', 'faggot', 'nigger', 'nigga', 'whore', 'slut', 'retard'
]

// ───── Construcción ─────

const LEET = {
  a: 'a4@',
  e: 'e3',
  i: 'i1!|',
  o: 'o0',
  u: 'uv',
  s: 's5$z',
  t: 't7+',
  b: 'bv8',
  v: 'vb',
  g: 'g9',
  c: 'ck',
  k: 'kc',
  z: 'zs'
}

const VOCALES = 'aeiou'
const CENSURA = '*#?%&'

function clase(ch) {
  let set = LEET[ch] || ch

  if (VOCALES.includes(ch)) {
    set += CENSURA
  }

  return `[${set}]+`
}

function construir(w) {
  const sep =
    w.length <= 3
      ? '[._-]*'
      : '[\\s._,-]*'

  const cuerpo =
    Array.from(w)
      .map(clase)
      .join(sep)

  return new RegExp(
    `(?<![a-z])${cuerpo}(?:s|es)?(?![a-z])`
  )
}

const BASE = WORDS.map(construir)
const cacheExtras = new Map()

function extras(grupo) {
  if (!cacheExtras.has(grupo)) {
    cacheExtras.set(
      grupo,
      (DB.extras[grupo] || []).map(construir)
    )
  }

  return cacheExtras.get(grupo)
}

// ───── Normalización ─────

const PARECIDAS = {
  'а': 'a',
  'е': 'e',
  'о': 'o',
  'р': 'p',
  'с': 'c',
  'х': 'x',
  'у': 'y',
  'і': 'i',
  'ѕ': 's',
  'ο': 'o',
  'α': 'a',
  'ν': 'v',
  'ι': 'i',
  'κ': 'k'
}

function limpiar(t) {
  return String(t || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[аеорсхуіѕοανικ]/g, ch =>
      PARECIDAS[ch] || ch
    )
}

export function detectar(texto, grupo) {
  const t = limpiar(texto).slice(0, 1500)

  if (BASE.some(r => r.test(t))) {
    return true
  }

  return extras(grupo).some(r => r.test(t))
}

// ───── ChatGPT ─────

async function detectarConIA(texto) {
  try {
    const prompt = `
Analiza este mensaje de un chat y determina si contiene lenguaje ofensivo dirigido a una persona.

Detecta:
- insultos directos
- palabras ofensivas usadas como insulto
- insultos leves o graves
- lenguaje despectivo
- palabras como "maldito" cuando se usan para insultar
- insultos escritos con errores, abreviaciones o formas informales

No marques:
- una palabra mencionada de forma neutral
- una explicación educativa
- una conversación sobre el significado de una palabra
- un uso que no sea ofensivo

Responde ÚNICAMENTE:
SI
o
NO

Mensaje:
${String(texto || '').slice(0, 1500)}
`.trim()

    const { data } = await axios.get(
      CHATGPT_API,
      {
        params: {
          text: prompt,
          key: CHATGPT_KEY
        },
        timeout: 10000
      }
    )

    if (!data?.status || !data?.result) {
      return false
    }

    const resultado =
      String(data.result)
        .trim()
        .toUpperCase()

    return resultado === 'SI' ||
      resultado.startsWith('SI\n') ||
      resultado.startsWith('SI ')
  } catch (e) {
    console.error(
      '[ANTITOXIC IA]',
      e.message
    )

    return false
  }
}

// ───── Palabras extra ─────

const sanear = p =>
  limpiar(p).replace(/[^a-z0-9]/g, '')

export function agregarPalabra(grupo, palabra) {
  const p = sanear(palabra)

  if (p.length < 3 || p.length > 30) {
    return null
  }

  const lista =
    DB.extras[grupo] ||
    (DB.extras[grupo] = [])

  if (lista.includes(p)) {
    return false
  }

  lista.push(p)
  cacheExtras.delete(grupo)

  guardar()

  return p
}

export function quitarPalabra(grupo, palabra) {
  const p = sanear(palabra)
  const lista = DB.extras[grupo] || []

  const i = lista.indexOf(p)

  if (i === -1) {
    return false
  }

  lista.splice(i, 1)
  cacheExtras.delete(grupo)

  guardar()

  return true
}

export const listarPalabras =
  grupo => DB.extras[grupo] || []

export function reiniciar(grupo, jid) {
  const k = `${grupo}|${numero(jid)}`
  const existia = !!DB.strikes[k]

  delete DB.strikes[k]
  guardar()

  return existia
}

// ───── Buscar participante ─────

async function obtenerParticipante(sock, from, sender) {
  try {
    const meta =
      await sock.groupMetadata(from)

    const n = numero(sender)

    return (meta.participants || []).find(
      x =>
        x.id === sender ||
        x.lid === sender ||
        numero(x.id) === n ||
        numero(x.lid) === n
    ) || null
  } catch {
    return null
  }
}

// ───── Aplicar sanción ─────

export async function checkAntitoxic({
  sock,
  msg,
  from,
  sender,
  body,
  isBotAdmin
}) {
  let ofensivo = detectar(body, from)

  // La IA solamente entra si la lista existente no encontró el insulto
  if (!ofensivo && String(body || '').trim().length >= 5 && !/^[.#\/]/.test(String(body).trim())) {
    ofensivo = await detectarConIA(body)
  }

  if (!ofensivo) {
    return false
  }

  const key =
    `${from}|${numero(sender)}`

  const ahora = Date.now()

  let s = DB.strikes[key]

  if (
    !s ||
    ahora - s.t > CADUCA
  ) {
    s = {
      n: 0,
      t: ahora
    }
  }

  s.n++
  s.t = ahora

  DB.strikes[key] = s

  // Borrar el mensaje ofensivo si Yuta es admin
  if (isBotAdmin) {
    try {
      await sock.sendMessage(from, {
        delete: msg.key
      })
    } catch {}
  }

  const num = numero(sender)

  // Todavía no llega al límite
  if (s.n < LIMITE) {
    guardar()

    await sock.sendMessage(from, {
      text:
        `₊·✿ @${num} lenguaje ofensivo detectado (${s.n}/${LIMITE}). Al llegar a ${LIMITE} se aplicará la sanción correspondiente.`,
      mentions: [sender]
    })

    return true
  }

  // ───── Tercer strike ─────

  const participante =
    await obtenerParticipante(
      sock,
      from,
      sender
    )

  // El creador del grupo nunca pierde el admin
  if (participante?.admin === 'superadmin') {
    delete DB.strikes[key]
    guardar()

    await sock.sendMessage(from, {
      text:
        `₊·✿ @${num} llegó a ${LIMITE}/${LIMITE} insultos, pero es el creador del grupo y no puede ser sancionado por este sistema.`,
      mentions: [sender]
    })

    return true
  }

  delete DB.strikes[key]
  guardar()

  // Si es admin, quitarle el admin
  if (participante?.admin === 'admin') {
    if (!isBotAdmin) {
      await sock.sendMessage(from, {
        text:
          `₊·✿ @${num} llegó a ${LIMITE}/${LIMITE} insultos, pero necesito ser admin para quitarle el administrador.`,
        mentions: [sender]
      })

      return true
    }

    try {
      const objetivo =
        participante.id || sender

      await sock.groupParticipantsUpdate(
        from,
        [objetivo],
        'demote'
      )

      await sock.sendMessage(from, {
        text:
          `₊·✿ @${num} perdió el administrador por llegar a ${LIMITE}/${LIMITE} insultos.`,
        mentions: [sender]
      })
    } catch (e) {
      console.error(
        '[ANTITOXIC DEMOTE]',
        e.message
      )

      await sock.sendMessage(from, {
        text:
          `₊·✿ @${num} llegó a ${LIMITE}/${LIMITE}, pero no pude quitarle el administrador.`,
        mentions: [sender]
      })
    }

    return true
  }

  // Usuario normal → expulsar
  if (!isBotAdmin) {
    await sock.sendMessage(from, {
      text:
        `₊·✿ @${num} llegó a ${LIMITE}/${LIMITE} insultos, pero necesito ser admin para expulsarlo.`,
      mentions: [sender]
    })

    return true
  }

  try {
    const objetivo =
      participante?.id || sender

    await sock.groupParticipantsUpdate(
      from,
      [objetivo],
      'remove'
    )

    await sock.sendMessage(from, {
      text:
        `₊·✿ @${num} fue expulsado por llegar a ${LIMITE}/${LIMITE} insultos.`,
      mentions: [sender]
    })
  } catch (e) {
    console.error(
      '[ANTITOXIC REMOVE]',
      e.message
    )

    await sock.sendMessage(from, {
      text:
        `₊·✿ @${num} llegó a ${LIMITE}/${LIMITE}, pero no pude expulsarlo.`,
      mentions: [sender]
    })
  }

  return true
}
