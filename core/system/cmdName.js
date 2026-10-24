// Nombre "oficial" de un comando: .feliz y .happy cuentan como el mismo
export function canonicalCommand(command, cmdData) {
  const plugin = global.plugins?.[cmdData?.pluginKey]
  const entries = plugin?.menuEntries
  if (Array.isArray(entries)) {
    const e = entries.find((x) => (x.command || []).includes(command))
    if (e?.command?.[0]) return String(e.command[0]).toLowerCase()
  }
  const list = plugin?.default?.command
  if (Array.isArray(list) && list.length <= 8 && list.includes(command)) return String(list[0]).toLowerCase()
  return String(command).toLowerCase()
}
