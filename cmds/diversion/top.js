export default {
  command: ['top'],
  category: 'diversion',
  description: 'Genera un top random de miembros del grupo.',
  run: async ({ msg, sock, usedPrefix, command, args }) => {
    if (!msg.chat.endsWith('@g.us')) {
      return msg.reply('Este comando solo funciona en grupos.');
    }

    if (args.length < 2) {
      return msg.reply(`Debes indicar un número y un texto.\n> Ejemplo: *${usedPrefix + command} 1 del más guapo*`);
    }

    const cantidad = parseInt(args[0]);
    const texto = args.slice(1).join(' ');

    if (isNaN(cantidad) || cantidad <= 0) {
      return msg.reply('El número debe ser válido y mayor a 0.');
    }

    try {
      const metadata = await sock.groupMetadata(msg.chat);
      const participants = metadata.participants
        .map(p => p.id)
        .filter(id => id !== sock.user.id.split(':')[0] + '@s.whatsapp.net');

      if (cantidad > participants.length) {
        return msg.reply(`No hay suficientes miembros en el grupo para armar un top de *${cantidad}*.\n> Miembros disponibles › *${participants.length}*`);
      }

      const shuffled = [...participants].sort(() => Math.random() - 0.5);
      const seleccionados = shuffled.slice(0, cantidad);

      let listaTexto = `Top ${cantidad} ${texto}\n\n`;
      seleccionados.forEach((id, i) => {
        listaTexto += `${i + 1}. @${id.split('@')[0]}\n`;
      });

      await sock.sendMessage(msg.chat, {
        text: listaTexto.trim(),
        mentions: seleccionados
      }, { quoted: msg });
    } catch (e) {
      return msg.reply(`Ocurrió un error al ejecutar *${usedPrefix + command}*.\n> [Error: *${e.message}*]`);
    }
  }
};
