import db from '#db';
import { isEnabled, offText } from '../../lib/pokemon.js';
import { listings } from '../../lib/pokemarket.js';

const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];

export default {
  command: ['pkmmercado', 'pkmshop', 'pokemarket'],
  category: 'pokemon',
  description: 'Ver los Pokémon a la venta en el mercado global.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    try {
      if (!msg.isGroup) return msg.reply('ꕥ El mercado solo funciona en grupos.');
      if (!isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const items = [...listings()].sort((a, b) => b.id - a.id);
      if (!items.length) {
        return msg.reply(`ꕥ No hay Pokémon a la venta. Pon el tuyo con *${usedPrefix}pkmvender <precio> <pokemon>*.`);
      }
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      const perPage = 10;
      const totalPages = Math.ceil(items.length / perPage);
      const page = parseInt(args[0]) || 1;
      if (page < 1 || page > totalPages) return msg.reply(`ꕥ Página no válida. Hay un total de *${totalPages}* páginas.`);
      const start = (page - 1) * perPage;
      let text = '❀ *Mercado Pokémon Global:*\n\n';
      for (const x of items.slice(start, start + perPage)) {
        text += `✰ #${x.id} » *${x.poke.name}*${x.poke.shiny ? ' ✨' : ''} (nv. ${x.poke.level})\n`;
        text += `   → Precio: *¥${x.price.toLocaleString()} ${currency}*\n`;
        text += `   → Vendedor: *${nameOf(x.seller)}*\n`;
      }
      text += `\n⌦ Página *${page}* de *${totalPages}*`;
      if (page < totalPages) text += `\n> Para ver la siguiente página › *${usedPrefix + command} ${page + 1}*`;
      text += `\n> Para comprar usa *${usedPrefix}pkmcomprar <número>*`;
      await msg.reply(text.trim());
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
