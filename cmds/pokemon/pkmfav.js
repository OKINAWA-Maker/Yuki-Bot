import { getUserData, save, findOwned, isEnabled, offText } from '../../lib/pokemon.js';
import { isPremium } from '../../lib/premium.js';

const MAX_FAVS = 5;

export default {
  command: ['pkmfav', 'pokefav'],
  category: 'pokemon',
  description: 'Marcar o quitar un Pokémon como favorito (queda protegido).',
  run: async ({ msg, args, usedPrefix, command }) => {
    try {
      if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const name = args.join(' ').trim();
      if (!name) return msg.reply(`❀ Escribe el nombre del Pokémon.\n> Ejemplo » *${usedPrefix + command} pikachu*\n> Si ya es favorito, el comando se lo quita.`);
      const user = getUserData(msg.sender);
      const poke = findOwned(user, name);
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      const label = poke.nick || poke.name;
      if (poke.fav) {
        delete poke.fav;
        save();
        return msg.reply(`❀ *${label}* ya no es favorito.`);
      }
      const max = isPremium(msg.sender) ? MAX_FAVS * 2 : MAX_FAVS;
      const count = user.pokemon.filter((x) => x.fav).length;
      if (count >= max) return msg.reply(`ꕥ Ya tienes *${max}* favoritos. Quita alguno con *${usedPrefix}pkmfav <pokemon>* para marcar otro.`);
      poke.fav = true;
      save();
      await msg.reply(`⭐ *${label}* ahora es favorito (${count + 1}/${max}).\n> Queda protegido: no se puede soltar, vender, regalar ni cambiar, y no se pierde si pierde una pelea.`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
