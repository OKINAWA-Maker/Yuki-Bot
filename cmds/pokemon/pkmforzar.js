import { getUserData, save, findOwned, getPokemon, evolutionOptions, card, imageOf, isEnabled, offText } from '../../lib/pokemon.js';
import { isPremium, noPremium } from '../../lib/premium.js';

const COOLDOWN = 24 * 60 * 60 * 1000;
const fmtLeft = (ms) => {
  const m = Math.ceil(ms / 60000);
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

export default {
  command: ['pkmforzar', 'pokeforce'],
  category: 'premium',
  description: 'Evolucionar un Pokémon sin pedir el nivel (premium, cada 24 horas).',
  run: async ({ msg, sock, args, usedPrefix, command, isOwner }) => {
    try {
      if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      if (!isOwner && !isPremium(msg.sender)) return noPremium(sock, msg, usedPrefix);
      const name = args.join(' ').trim();
      if (!name) return msg.reply(`❀ Escribe el Pokémon que quieres evolucionar a la fuerza.\n> Ejemplo » *${usedPrefix + command} charmander*`);
      const user = getUserData(msg.sender);
      const left = (user.lastForce || 0) + COOLDOWN - Date.now();
      if (left > 0) return msg.reply(`ꕥ Debes esperar *${fmtLeft(left)}* para volver a forzar una evolución.`);
      const poke = findOwned(user, name);
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      const label = poke.nick ? `${poke.nick} (${poke.name})` : poke.name;
      const base = await getPokemon(poke.id);
      const { options } = await evolutionOptions(base);
      if (!options.length) return msg.reply(`ꕥ *${label}* no puede evolucionar.`);
      if (options.some((o) => poke.level >= o.level)) {
        return msg.reply(`❀ *${label}* ya cumple el nivel para evolucionar. Usa *${usedPrefix}evo ${poke.nick || poke.name}*, así no gastas tu cooldown.`);
      }
      const evo = await getPokemon(options[Math.floor(Math.random() * options.length)].id);
      if ((user.lastForce || 0) + COOLDOWN - Date.now() > 0 || !user.pokemon.includes(poke)) {
        return msg.reply('ꕥ No se pudo completar la evolución, inténtalo de nuevo.');
      }
      poke.id = evo.id;
      poke.name = evo.name;
      user.lastForce = Date.now();
      save();
      const caption = `❀ *${label}* evolucionó a la fuerza a *${evo.name}*!\n\n` + card(evo, { title: 'Evolución forzada', shiny: poke.shiny, level: poke.level });
      try {
        await sock.sendMessage(msg.chat, { image: { url: imageOf(evo, poke.shiny) }, caption }, { quoted: msg });
      } catch {
        await msg.reply(caption);
      }
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
