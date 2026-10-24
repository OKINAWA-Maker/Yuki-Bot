import db from '#db';
import { allUsers, isEnabled, offText } from '../../lib/pokemon.js';

export default {
  command: ['pkmtop', 'pkmfavs'],
  category: 'pokemon',
  description: 'Ver tus Pokémon favoritos (o los de otro usuario).',
  run: async ({ msg, usedPrefix }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
    const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    const own = targetId === msg.sender;
    const owner = db.getUser(targetId)?.name?.trim() || targetId.split('@')[0];
    const favs = (allUsers()[targetId]?.pokemon || []).filter((p) => p.fav).sort((a, b) => b.level - a.level);
    if (!favs.length) {
      return msg.reply(own ? `ꕥ Aún no tienes favoritos. Márcalos con *${usedPrefix}pkmfav <pokemon>*.` : `ꕥ *${owner}* todavía no tiene favoritos.`);
    }
    let text = own ? `⭐ *Tus favoritos (${favs.length}):*\n\n` : `⭐ *Favoritos de ${owner} (${favs.length}):*\n\n`;
    favs.forEach((p, i) => {
      text += `✰ ${i + 1} » *${p.nick || p.name}*${p.nick ? ' (' + p.name + ')' : ''}${p.shiny ? ' ✨' : ''} (#${p.id})\n   → Nivel: *${p.level}*\n`;
    });
    await msg.reply(text.trim());
  },
};
