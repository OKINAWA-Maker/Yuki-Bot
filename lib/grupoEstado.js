// Recuerda si cada grupo está cerrado (solo admins pueden escribir), sin depender del caché de metadatos
const estados = (globalThis.__grupoCerrado ||= new Map());

function registrar(sock) {
  if (sock.__grupoEstadoListener) return;
  // Si alguien abre o cierra el grupo desde WhatsApp, también nos enteramos
  sock.ev.on('groups.update', (updates) => {
    for (const u of updates || []) {
      if (u?.id && typeof u.announce === 'boolean') estados.set(u.id, u.announce);
    }
  });
  sock.__grupoEstadoListener = true;
}

export async function estaCerrado(sock, chat, respaldo) {
  registrar(sock);
  if (estados.has(chat)) return estados.get(chat);
  try {
    const m = await sock.groupMetadata(chat);
    if (typeof m?.announce === 'boolean') return m.announce;
  } catch {}
  return !!respaldo?.announce;
}

export function marcar(chat, cerrado) {
  estados.set(chat, cerrado);
}
