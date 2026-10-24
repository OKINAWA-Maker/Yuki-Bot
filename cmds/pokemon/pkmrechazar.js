import db from '#db';
import { pendingTrades, cleanTrades, isEnabled, offText } from '../../lib/pokemon.js';

const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];

export default {
  command: ['pkmrechazar', 'rechazarpoke', 'pkmcancelar'],
  category: 'pokemon',
  description: 'Rechazar o cancelar una oferta de cambio de Pokémon.',
  run: async ({ msg, usedPrefix }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    cleanTrades();
    const t = pendingTrades.get(msg.sender);
    if (t) {
      pendingTrades.delete(msg.sender);
      return msg.reply(`❀ Rechazaste la oferta de cambio de *${nameOf(t.from)}*.`);
    }
    for (const [k, v] of pendingTrades) {
      if (v.from === msg.sender) {
        pendingTrades.delete(k);
        return msg.reply(`❀ Cancelaste tu oferta de cambio.`);
      }
    }
    return msg.reply(`ꕥ No tienes ninguna oferta de cambio pendiente.`);
  },
};
