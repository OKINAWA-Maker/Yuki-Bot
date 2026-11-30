export default {
  command: ['delete', 'del'],
  category: 'group',
  description: 'Eliminar un mensaje y el comando de borrado.',
  isAdmin: true,
  botAdmin: true,

  run: async ({ msg, sock }) => {
    if (!msg.isGroup) return;

    if (!msg.quoted?.key) {
      await sock.sendMessage(
        msg.chat,
        {
          text: '*₊·✿* Responde al mensaje que deseas eliminar.'
        },
        { quoted: msg }
      );
      return;
    }

    try {
      // Eliminar el mensaje citado
      await sock.sendMessage(msg.chat, {
        delete: msg.quoted.key
      });

      // Eliminar el mensaje .del o .delete
      if (msg.key) {
        await sock.sendMessage(msg.chat, {
          delete: msg.key
        });
      }

    } catch (error) {
      console.error('Error al eliminar mensajes:', error);
    }
  }
};
