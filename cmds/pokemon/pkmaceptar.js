import db from '#db';
import { getUserData, save, pendingTrades, cleanTrades, isEnabled, offText } from '../../lib/pokemon.js';

const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];

export default {
  command: ['pkmaceptar', 'aceptarpoke'],
  category: 'pokemon',
  description: 'Aceptar una oferta de cambio de Pokémon.',
  run: async ({ msg, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    try {
      cleanTrades();
      const t = pendingTrades.get(msg.sender);
      if (!t) return msg.reply(`ꕥ No tienes ninguna oferta de cambio pendiente.`);
      pendingTrades.delete(msg.sender);
      const from = getUserData(t.from);
      const me = getUserData(msg.sender);
      const give = from.pokemon.find((x) => x.uid === t.mineUid);
      const get = me.pokemon.find((x) => x.uid === t.theirUid);
      if (!give || !get) return msg.reply(`ꕥ El cambio ya no es válido: alguno de los Pokémon cambió de dueño.`);
      if (give.fav || get.fav) return msg.reply('ꕥ El cambio ya no es válido: uno de los Pokémon ahora es favorito.');
      from.pokemon.splice(from.pokemon.indexOf(give), 1);
      me.pokemon.splice(me.pokemon.indexOf(get), 1);
      from.pokemon.push(get);
      me.pokemon.push(give);
      save();
      await msg.reply(`❀ ¡Cambio realizado!\n> *${nameOf(t.from)}* recibió a *${get.name}* (nv. ${get.level}).\n> *${nameOf(msg.sender)}* recibió a *${give.name}* (nv. ${give.level}).`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
