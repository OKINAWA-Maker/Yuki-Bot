import { OFF, leer, guardar, puedeAdministrar } from '../../lib/mantenimiento.js';

export default {
  command: OFF,
  category: 'owner',
  description: 'Quita el aviso de mantenimiento.',

  run: async ({ msg }) => {
    if (!puedeAdministrar(msg.sender)) {
      return msg.reply('Solo los owners pueden usar este comando.');
    }
    if (!leer().activo) return msg.reply('No hay ningún aviso activo.');
    guardar({ activo: false, texto: '' });
    return msg.reply('Aviso quitado. El bot responde con normalidad.');
  }
};
