import axios from 'axios'
import sharp from 'sharp'

const sesiones = new Map()
const ocupados = new Set()
const VIGENCIA = 5 * 60 * 1000
const TAM = 400, GAP = 8, COLS = 3

const DIG = {
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
}

// Círculo oscuro con el número dibujado a mano (sin fuentes)
function insignia(n) {
  const S = 90, buf = Buffer.alloc(S * S * 4), c = S / 2
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if ((x - c + 0.5) ** 2 + (y - c + 0.5) ** 2 <= (c - 1) ** 2) {
      const i = (y * S + x) * 4
      buf[i] = 20; buf[i + 1] = 20; buf[i + 2] = 20; buf[i + 3] = 225
    }
  }
  const esc = 7, ox = Math.round((S - 5 * esc) / 2), oy = Math.round((S - 7 * esc) / 2)
  DIG[n].forEach((fila, fy) => [...fila].forEach((v, fx) => {
    if (v !== '1') return
    for (let dy = 0; dy < esc; dy++) for (let dx = 0; dx < esc; dx++) {
      const i = ((oy + fy * esc + dy) * S + (ox + fx * esc + dx)) * 4
      buf[i] = 255; buf[i + 1] = 255; buf[i + 2] = 255; buf[i + 3] = 255
    }
  }))
  return sharp(buf, { raw: { width: S, height: S, channels: 4 } }).png().toBuffer()
}

async function collage(urls) {
  const filas = Math.ceil(urls.length / COLS)
  const W = COLS * TAM + (COLS + 1) * GAP
  const H = filas * TAM + (filas + 1) * GAP
  const tiles = await Promise.all(urls.map(async (u) => {
    try {
      const r = await axios.get(u, { responseType: 'arraybuffer', timeout: 15000 })
      return await sharp(Buffer.from(r.data)).resize(TAM, TAM, { fit: 'cover' }).jpeg({ quality: 88 }).toBuffer()
    } catch {
      return await sharp({ create: { width: TAM, height: TAM, channels: 3, background: { r: 60, g: 60, b: 60 } } }).jpeg().toBuffer()
    }
  }))
  const capas = []
  for (let i = 0; i < tiles.length; i++) {
    const left = GAP + (i % COLS) * (TAM + GAP)
    const top = GAP + Math.floor(i / COLS) * (TAM + GAP)
    capas.push({ input: tiles[i], left, top })
    capas.push({ input: await insignia(i + 1), left: left + 10, top: top + 10 })
  }
  return sharp({ create: { width: W, height: H, channels: 3, background: { r: 18, g: 18, b: 18 } } })
    .composite(capas).jpeg({ quality: 88 }).toBuffer()
}

const HASUMI = 'http://127.0.0.1:3100' // HASUMI
const HKEY = 'hasumibot'

async function buscarResultados(consulta) {
  try {
    const { data } = await axios.get(`${HASUMI}/search`, { params: { query: consulta, key: HKEY }, timeout: 40000 })
    const r = (data?.status && Array.isArray(data.data) ? data.data : [])
      .filter(x => x?.url).slice(0, 5)
      .map(x => ({ titulo: x.title || 'Sin título', artista: '', url: x.url, portada: x.thumbnail }))
    if (r.length) return r
  } catch (e) { console.error('[sp hasumi search]', e.message) }
  const resultados = await buscarResultados(consulta)
}

async function enviarAudio(sock, msg, r) {
  const limpio = (t) => String(t || 'music').replace(/[\\/:*?"<>|]/g, '').slice(0, 80)
  if (/youtu\.?be|youtube\.com/i.test(r.url)) {
    try {
      const h = await axios.get(`${HASUMI}/audio`, { params: { query: r.url, key: HKEY }, responseType: 'arraybuffer', timeout: 120000, maxContentLength: Infinity, maxBodyLength: Infinity })
      const buf = Buffer.from(h.data)
      if (buf.length > 10000) {
        const mt = String(h.headers['content-type'] || 'audio/mp4').split(';')[0]
        await sock.sendMessage(msg.chat, { audio: buf, mimetype: mt, fileName: `${limpio(r.titulo)}.${mt.includes('mpeg') ? 'mp3' : 'm4a'}` }, { quoted: msg })
        return
      }
    } catch (e) { console.error('[sp hasumi]', e.message) }
  }
  const a = global.api
  const info = await axios.get(`${a.url}/dl/spotify`, { params: { url: r.url, key: a.key }, timeout: 60000 })
  const dl = info.data?.data?.dl
  if (!info.data?.status || !dl) throw new Error('sin enlace de descarga')
  const audio = await axios.get(dl, { responseType: 'arraybuffer', timeout: 120000, maxContentLength: Infinity, maxBodyLength: Infinity })
  await sock.sendMessage(msg.chat, { audio: Buffer.from(audio.data), mimetype: 'audio/mpeg', fileName: `${limpio(info.data.data.title || r.titulo)}.mp3` }, { quoted: msg })
}

// Se activa cuando alguien cita el mensaje del bot con un número del 1 al 5
async function all({ msg, sock }) {
  if (!msg.quoted?.id) return
  const s = sesiones.get(msg.quoted.id)
  if (!s || s.chat !== msg.chat) return
  if (Date.now() > s.hasta) { sesiones.delete(msg.quoted.id); return }
  const t = String(msg.text ?? msg.body ?? '').trim()
  if (!/^[1-5]$/.test(t)) return
  const r = s.resultados[Number(t) - 1]
  if (!r) return
  const clave = msg.quoted.id + ':' + t
  if (ocupados.has(clave)) return
  ocupados.add(clave)
  try { await enviarAudio(sock, msg, r) }
  catch (e) { console.error('[sp]', e); console.error('spotify:', e.message); await msg.reply(msgglobal) }
  finally { ocupados.delete(clave) }
}

export default {
  command: ['sp', 'spotify'],
  category: 'downloader',
  description: 'Busca canciones en Spotify y descarga la que elijas citando el mensaje con su número.',
  uso: '_<canción|url>_',
  all,
  run: async ({ msg, sock, args }) => {
    try {
      if (!args[0]) return msg.reply('✎ Por favor, escribe el nombre o la URL de la canción que deseas descargar de Spotify.')
      const consulta = args.join(' ')

      if (/open\.spotify\.com\/track\//i.test(consulta)) {
        return await enviarAudio(sock, msg, { url: consulta, titulo: 'music' })
      }

      const a = global.api
      const { data } = await axios.get(`${a.url}/search/spotify`, { params: { query: consulta, key: a.key }, timeout: 20000 })
      const resultados = (data?.status && Array.isArray(data.data) ? data.data : [])
        .filter(x => x?.url).slice(0, 5)
        .map(x => ({ titulo: x.title || x.name || 'Sin título', artista: x.artist || '', url: x.url, portada: x.image || x.cover }))
      if (!resultados.length) return msg.reply('❖ No se encontraron resultados en Spotify.')

      const lista = resultados.map((r, i) => `❖ ${i + 1}. ${r.titulo}\n✦ ${r.artista || 'Desconocido'}`).join('\n\n')
      const texto =
        `「✿」Spotify\n\n${lista}\n\n━━━━━━━━━━━━━━\n\nResponde con:\n\n` +
        resultados.map((_, i) => i + 1).join('\n') +
        `\n\n> Cita este mensaje con el número.`

      let sent
      try {
        const img = await collage(resultados.map(r => r.portada).filter(Boolean).length === resultados.length
          ? resultados.map(r => r.portada) : resultados.map(r => r.portada || ''))
        sent = await sock.sendMessage(msg.chat, { image: img, caption: texto }, { quoted: msg })
      } catch (e) {
        console.error('spotify (collage):', e.message)
        sent = await sock.sendMessage(msg.chat, { text: texto }, { quoted: msg })
      }

      for (const [id, s] of sesiones) if (Date.now() > s.hasta) sesiones.delete(id)
      if (sent?.key?.id) sesiones.set(sent.key.id, { chat: msg.chat, resultados, hasta: Date.now() + VIGENCIA })
    } catch (e) { console.error('[sp]', e);
      console.error('spotify:', e.message)
      return msg.reply(msgglobal)
    }
  }
}
