import db from '#db';
import { allUsers, getPokemon, imageOf, MAX_ID, isEnabled, offText } from '../../lib/pokemon.js';
import { premiumInfo } from '../../lib/premium.js';

export default {
  command: ['pkmperfil', 'pokeperfil'],
  category: 'pokemon',
  description: 'Ver tu perfil de entrenador Pokémon (o el de otro usuario).',
  run: async ({ msg, sock, usedPrefix, command }) => {
    try {
      if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
      const own = targetId === msg.sender;
      const name = db.getUser(targetId)?.name?.trim() || targetId.split('@')[0];
      const u = allUsers()[targetId];
      const list = u?.pokemon || [];
      if (!list.length) {
        return msg.reply(own ? `ꕥ Aún no tienes Pokémon. Usa *${usedPrefix}pokemon* para atrapar uno.` : `ꕥ *${name}* todavía no tiene Pokémon.`);
      }
      const species = new Set(list.map((p) => p.id)).size;
      const shiny = list.filter((p) => p.shiny).length;
      const favs = list.filter((p) => p.fav).length;
      const best = [...list].sort((a, b) => b.level - a.level)[0];
      const prem = premiumInfo(targetId).active;
      const text = `⿻ ㅤ ✿ ㅤ *Perfil Pokémon* ㅤ 性

> ₊·✿ Entrenador » *${name}*${prem ? ' 👑' : ''}
> ₊·✦ Título » *${u.title || 'Sin título'}*
> ₊·✤ Pokémon » *${list.length}* (${species} de ${MAX_ID} especies)
> ₊·♡ Shiny » *${shiny}*
> ₊·ꕥ Favoritos » *${favs}*
> ₊·ღ Combates » *${u.wins || 0}* victorias · *${u.losses || 0}* derrotas
> ₊·⛀ Salvajes derrotados » *${u.wildWins || 0}*
> ₊·❀ Más fuerte » *${best.nick || best.name}* (nv. ${best.level})
> ₊·✽ Premium » *${prem ? 'Activado ✓' : 'No activado ✗'}*`;
      try {
        const p = await getPokemon(best.id);
        await sock.sendMessage(msg.chat, { image: { url: imageOf(p, best.shiny) }, caption: text }, { quoted: msg });
      } catch {
        await msg.reply(text);
      }
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
