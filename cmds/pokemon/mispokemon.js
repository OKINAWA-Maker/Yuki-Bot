import db from '#db';
import { allUsers, isEnabled, offText } from '../../lib/pokemon.js';

export default {
  command: ['mispokemon', 'pokedex', 'pkmlist'],
  category: 'pokemon',
  description: 'Ver tu lista de Pokémon o la de otro usuario.',
  run: async ({ msg, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
    const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    const own = targetId === msg.sender;
    const owner = db.getUser(targetId)?.name?.trim() || targetId.split('@')[0];
    const list = allUsers()[targetId]?.pokemon || [];
    const title = allUsers()[targetId]?.title;
    if (!list.length) {
      return msg.reply(own ? `ꕥ Aún no tienes Pokémon. Usa *${usedPrefix}pokemon* para atrapar uno.` : `ꕥ *${owner}* todavía no tiene Pokémon.`);
    }
    const perPage = 10;
    const totalPages = Math.ceil(list.length / perPage);
    const page = parseInt(args.find((a) => /^\d+$/.test(a))) || 1;
    if (page < 1 || page > totalPages) return msg.reply(`ꕥ Página no válida. Hay un total de *${totalPages}* páginas.`);
    const start = (page - 1) * perPage;
    let text = own ? `❀ *Tus Pokémon (${list.length}):*${title ? ' ✦ ' + title : ''}\n\n` : `❀ *Pokémon de ${owner} (${list.length}):*\n\n`;
    list.slice(start, start + perPage).forEach((p, i) => {
      text += `✰ ${start + i + 1} » *${p.nick || p.name}*${p.nick ? ' (' + p.name + ')' : ''}${p.fav ? ' ⭐' : ''}${p.shiny ? ' ✨' : ''} (#${p.id})\n   → Nivel: *${p.level}*\n`;
    });
    text += `\n⌦ Página *${page}* de *${totalPages}*`;
    if (page < totalPages) text += `\n> Para ver la siguiente página › *${usedPrefix + command} ${page + 1}*${own ? '' : ' (citando o mencionando de nuevo)'}`;
    await msg.reply(text.trim());
  },
};
