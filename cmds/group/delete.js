export default {
  command: ['delete'],
  category: 'group',
  description: 'Eliminar un mensaje del grupo.',
  isAdmin: true,
  botAdmin: true,

  run: async ({ msg, sock }) => {
    if (!msg.isGroup) return;

    /*
     * Si el comando responde a un mensaje,
     * eliminamos el mensaje respondido.
     */
    if (msg.quoted?.key) {
      try {
        await sock.sendMessage(msg.chat, {
          delete: msg.quoted.key
        });
      } catch {}
      return;
    }

    /*
     * Si no responde a ningún mensaje,
     * eliminamos el propio mensaje del comando.
     */
    try {
      await sock.sendMessage(msg.chat, {
        delete: msg.key
      });
    } catch {}
  }
};
