import { getUserData, save, findOwned, getPokemon, evolutionOptions, card, imageOf, isEnabled, offText } from '../../lib/pokemon.js';

export default {
  command: ['evolucionar', 'evo', 'evolve'],
  category: 'pokemon',
  description: 'Evolucionar un Pokémon.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    try {
      const name = args.join(' ').trim();
      if (!name) return msg.reply(`❀ Escribe el nombre del Pokémon que quieres evolucionar.\n> Ejemplo » *${usedPrefix + command} charmander*`);
      const user = getUserData(msg.sender);
      const poke = findOwned(user, name);
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      const base = await getPokemon(poke.id);
      const { options } = await evolutionOptions(base);
      if (!options.length) return msg.reply(`ꕥ *${poke.name}* no puede evolucionar.`);
      const ready = options.filter((o) => poke.level >= o.level);
      if (!ready.length) {
        const need = Math.min(...options.map((o) => o.level));
        return msg.reply(`ꕥ *${poke.name}* necesita el nivel *${need}* para evolucionar y está en el nivel *${poke.level}*.\n> Aliméntalo con *${usedPrefix}alimentar ${poke.name}*`);
      }
      const choice = ready[Math.floor(Math.random() * ready.length)];
      const evo = await getPokemon(choice.id);
      const oldName = poke.name;
      poke.id = evo.id;
      poke.name = evo.name;
      save();
      const caption = `❀ *${oldName}* evolucionó a *${evo.name}*!\n\n` + card(evo, { title: 'Pokémon evolucionado', shiny: poke.shiny, level: poke.level });
      await sock.sendMessage(msg.chat, { image: { url: imageOf(evo, poke.shiny) }, caption }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
