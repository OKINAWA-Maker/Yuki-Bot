import { ALIASES, leer, guardar, puedeAdministrar, avisar } from '../../lib/mantenimiento.js';

export default {
  command: ALIASES,
  category: 'owner',
  description: 'Activa el aviso de mantenimiento con cualquier texto. Usa off para apagarlo.',

  run: async ({ msg, sock, args, text }) => {
    if (!puedeAdministrar(msg.sender)) {
      return msg.reply('Solo los owners pueden usar este comando.');
    }
    const t = (typeof text === 'string' ? text : (args || []).join(' ')).trim();
    const estado = leer();

    if (!t) {
      return msg.reply(estado.activo
        ? `Aviso activo:\n${estado.texto}\n\nPara apagarlo: .aviso off`
        : 'Aviso apagado.\n\nUso: .aviso bot detenido temporal');
    }
    if (['off', 'apagar', 'desactivar'].includes(t.toLowerCase())) {
      guardar({ activo: false, texto: '' });
      return msg.reply('Aviso desactivado. El bot responde con normalidad.');
    }
    guardar({ activo: true, texto: t });
    return avisar(sock, msg, t);
  }
};
