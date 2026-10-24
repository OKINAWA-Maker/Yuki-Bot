import db from '#db';
import { allUsers, isEnabled, offText } from '../../lib/pokemon.js';

export default {
  command: ['toppokemon', 'pokemontop'],
  category: 'pokemon',
  description: 'Ver quién tiene más Pokémon.',
  run: async ({ msg, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    const users = Object.entries(allUsers())
      .map(([jid, u]) => ({ jid, count: u.pokemon.length }))
      .filter((u) => u.count > 0)
      .sort((a, b) => b.count - a.count);
    if (!users.length) return msg.reply('ꕥ Nadie tiene Pokémon todavía.');
    const perPage = 10;
    const totalPages = Math.ceil(users.length / perPage);
    const page = parseInt(args[0]) || 1;
    if (page < 1 || page > totalPages) return msg.reply(`ꕥ Página no válida. Hay un total de *${totalPages}* páginas.`);
    const start = (page - 1) * perPage;
    let text = '❀ *Usuarios con más Pokémon:*\n\n';
    users.slice(start, start + perPage).forEach((u, i) => {
      const name = db.getUser(u.jid)?.name?.trim() || u.jid.split('@')[0];
      text += `✰ ${start + i + 1} » *${name}*\n   → Pokémon: *${u.count.toLocaleString()}*\n`;
    });
    text += `\n⌦ Página *${page}* de *${totalPages}*`;
    if (page < totalPages) text += `\n> Para ver la siguiente página › *${usedPrefix + command} ${page + 1}*`;
    await msg.reply(text.trim());
  },
};
