import fs from 'fs'
import db from '#db'

const ARCHIVO = './core/system/muteados.json'
const num = (j) => String(j || '').split('@')[0].split(':')[0]
if (!global.__muteados) { try { global.__muteados = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')) } catch { global.__muteados = {} } }
const datos = global.__muteados
const guardar = () => { try { fs.writeFileSync(ARCHIVO, JSON.stringify(datos)) } catch {} }

// Corre con cada mensaje: primero lo más barato y borra sin esperar
export async function before({ msg, sock, isAdmins, isBotAdmins }) {
  if (!msg?.chat) return
  const g = datos[msg.chat]
  if (!g) return
  if (!g[num(msg.sender)]) return
  if (!msg.isGroup || msg.isBot || isAdmins || !isBotAdmins) return
  const botId = sock.user?.id?.split(':')[0] + '@s.whatsapp.net'
  const primario = db.getChat(msg.chat)?.primaryBot
  if (primario && primario !== botId) return
  sock.sendMessage(msg.chat, {
    delete: { remoteJid: msg.chat, fromMe: false, id: msg.key.id, participant: msg.key.participant || msg.sender }
  }).catch(() => {})
  return true
}

export default {
  command: ['mute', 'unmute', 'mutelist'],
  category: 'group',
  description: 'Mutea a un usuario (le borro todos sus mensajes), lo desmutea o muestra la lista de muteados.',
  uso: '_<mention>_ + _<razón>_',
  isAdmin: true,
  botAdmin: true,
  run: async ({ msg, sock, args, command }) => {
    try {
      const chat = msg.chat
      const cmd = String(command).toLowerCase()
      const responder = (texto, mentions = []) => sock.sendMessage(chat, { text: texto, mentions }, { quoted: msg })

      if (cmd === 'mutelist') {
        const g = datos[chat] || {}
        const unicos = new Map()
        for (const r of Object.values(g)) if (!unicos.has(r.principal)) unicos.set(r.principal, r)
        if (!unicos.size) return msg.reply('《✤》 No hay usuarios muteados en este grupo.')
        let t = '✐ Lista de usuarios muteados:\n\n'
        for (const r of unicos.values()) t += `✦ @${num(r.jid)}\n  ❯ Razón: ${r.razon || 'Sin razón'}\n\n`
        return responder(t.trim(), [...unicos.values()].map(r => r.jid))
      }

      const mencionados = msg.mentionedJid || []
      const objetivo = mencionados[0] || msg.quoted?.sender
      if (!objetivo) return msg.reply(`《✤》 Debes mencionar o responder al usuario que deseas ${cmd === 'mute' ? 'mutear' : 'desmutear'}.`)
      if (num(objetivo) === num(sock.user?.id)) return msg.reply(cmd === 'mute' ? '《✤》 No puedes mutear al bot.' : '《✤》 El bot no está muteado.')

      const meta = await sock.groupMetadata(chat).catch(() => null)
      const p = meta?.participants?.find(x => [x.id, x.lid, x.phoneNumber].filter(Boolean).some(v => num(v) === num(objetivo)))
      const ids = new Set([num(objetivo)])
      if (p) for (const v of [p.id, p.lid, p.phoneNumber]) if (v) ids.add(num(v))
      const principal = num(objetivo)
      const ya = [...ids].some(i => datos[chat]?.[i])

      if (cmd === 'mute') {
        if (p?.admin === 'admin' || p?.admin === 'superadmin') return msg.reply('《✤》 No puedes mutear a un administrador del grupo.')
        if (ya) return responder(`《✤》 El usuario @${principal} ya está muteado.`, [objetivo])
        const razon = ((mencionados.length ? args.slice(1) : args).join(' ').trim()) || 'Sin razón.'
        datos[chat] ||= {}
        for (const i of ids) datos[chat][i] = { principal, jid: objetivo, razon }
        guardar()
        return responder(`✐ Se ha muteado a @${principal}.\n> ✿ Razón: *${razon}*`, [objetivo])
      }

      if (!ya) return responder(`《✤》 El usuario @${principal} no está muteado.`, [objetivo])
      const g = datos[chat]
      const objetivoPrincipal = [...ids].map(i => g[i]?.principal).find(Boolean)
      for (const [k, r] of Object.entries(g)) if (r.principal === objetivoPrincipal) delete g[k]
      if (!Object.keys(g).length) delete datos[chat]
      guardar()
      return responder(`✐ Se ha desmuteado a @${principal}.`, [objetivo])
    } catch (e) {
      console.error('mute:', e)
      return msg.reply(msgglobal)
    }
  }
}
