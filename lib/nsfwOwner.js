const base = (j) => String(j || '').split('@')[0].split(':')[0]

export const MSG_OWNER = 'Lo siento no esta permitido los comandos `Nsfw` hacia los owners'

// true si el jid (o cualquiera de sus ids en el grupo) es owner del bot
export async function esOwner(sock, chat, jid) {
  if (!jid) return false
  const owners = [].concat(global.owner || []).flat(3)
    .map((n) => (Array.isArray(n) ? n[0] : n))
    .map((n) => String(n).replace(/\D/g, ''))
    .filter(Boolean)
  const ids = new Set([base(jid)])
  const meta = await sock.groupMetadata(chat).catch(() => null)
  const p = meta?.participants?.find((x) => [x.id, x.lid, x.phoneNumber].some((i) => i && base(i) === base(jid)))
  if (p) for (const i of [p.id, p.lid, p.phoneNumber]) if (i) ids.add(base(i))
  return [...ids].some((b) => owners.includes(b))
}
