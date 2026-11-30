import fs from 'fs'
import path from 'path'

const FILE = path.join(process.cwd(), 'storage', 'anticall.json')
const seen = new Set()
const seenAll = new Set()
const base = (j) => String(j || '').split(':')[0].split('@')[0]

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { return {} }
}
export function isAnticall(chat) { return !!load()[chat] }
export function setAnticall(chat, value) {
  const data = load()
  if (value) data[chat] = true
  else delete data[chat]
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2))
}

export async function handleCall(sock, calls) {
  console.log('[anticall] evento:', JSON.stringify(calls))
  for (const call of calls || []) {
    if (call.status !== 'offer') continue

    // MODO GLOBAL (.anticall on por privado): rechaza CUALQUIER llamada al bot
    if (!seenAll.has(call.id)) {
      seenAll.add(call.id)
      if (seenAll.size > 200) seenAll.delete(seenAll.values().next().value)
      if (isAnticall('priv:' + base(sock.user?.id))) {
        await sock.rejectCall(call.id, call.from).catch(() => {})
        console.log('[anticall] llamada rechazada de', call.from, call.isGroup ? '(grupo)' : '(privada)')
        if (!call.isGroup && !call.groupJid) {
        }
      }
    }

    // MODO GRUPO (.anticall on en el grupo): expulsa a quien llame
    if (!call.isGroup || !call.groupJid) continue
    if (seen.has(call.id)) continue
    seen.add(call.id)
    if (seen.size > 200) seen.delete(seen.values().next().value)

    const chat = call.groupJid
    if (!isAnticall(chat)) continue

    const meta = await sock.groupMetadata(chat).catch(() => null)
    if (!meta) continue

    const callerBase = base(call.from)
    const p = meta.participants.find(x =>
      [x.id, x.lid, x.phoneNumber].some(i => i && base(i) === callerBase)
    )
    const ids = [call.from, p?.id, p?.lid, p?.phoneNumber].filter(Boolean)
    const bases = ids.map(base)
    const callerJid = p?.phoneNumber || p?.id || call.from
    const tag = `@${base(callerJid)}`

    const botBases = [base(sock.user?.id), base(sock.user?.lid)].filter(Boolean)
    if (bases.some(b => botBases.includes(b))) continue

    const owners = [].concat(global.owner || []).map(n => String(n).replace(/\D/g, '')).filter(Boolean)
    const isOwner = bases.some(b => owners.includes(b))
    const isCreator =
      p?.admin === 'superadmin' ||
      [meta.owner, meta.ownerPn].filter(Boolean).map(base).some(b => bases.includes(b))

    if (isCreator || isOwner) {
      await sock.sendMessage(chat, {
        text: `[ ✰ ]  ${tag} inició una llamada.\n\n` +
          (isCreator ? 'No está permitido sacar al creador del grupo.' : 'No está permitido sacar al owner del bot.'),
        mentions: [callerJid]
      }).catch(() => {})
      continue
    }

    const me = meta.participants.find(x =>
      [x.id, x.lid, x.phoneNumber].some(i => i && botBases.includes(base(i)))
    )
    if (!me?.admin) {
      await sock.sendMessage(chat, {
        text: `[ ✰ ]  ${tag} inició una llamada, pero no puedo sacarlo porque no soy admin.`,
        mentions: [callerJid]
      }).catch(() => {})
      continue
    }

    const target = p?.id || call.from
    try {
      if (p?.admin) {
        await sock.groupParticipantsUpdate(chat, [target], 'demote').catch(() => {})
        await new Promise(r => setTimeout(r, 500))
      }
      await sock.groupParticipantsUpdate(chat, [target], 'remove')
    } catch (e) {
      await sock.sendMessage(chat, {
        text: `[ ✰ ]  ${tag} inició una llamada, pero no pude sacarlo: ${e.message}`,
        mentions: [callerJid]
      }).catch(() => {})
      continue
    }

    await sock.rejectCall(call.id, call.from).catch(() => {})
    await sock.sendMessage(chat, {
      text: `[ ✰ ]  ${tag} inició una llamada en el grupo y fue expulsado.\n\n> ₊·❀ Las llamadas no están permitidas aquí.`,
      mentions: [callerJid]
    }).catch(() => {})
  }
}
