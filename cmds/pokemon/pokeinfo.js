import { getPokemon, card, imageOf, norm, isEnabled, offText } from '../../lib/pokemon.js';

export default {
  command: ['pokeinfo', 'pinfo'],
  category: 'pokemon',
  description: 'Ver la información de un Pokémon.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    const q = args.join(' ').trim();
    if (!q) return msg.reply(`ꕥ Escribe el nombre o número de un Pokémon.\n\nEjemplo: *${usedPrefix + command} pikachu*`);
    try {
      const p = await getPokemon(/^\d+$/.test(q) ? q : norm(q));
      await sock.sendMessage(msg.chat, { image: { url: imageOf(p, false) }, caption: card(p, { title: 'Información Pokémon' }) }, { quoted: msg });
    } catch (e) {
      if (String(e.message).includes('404')) return msg.reply('ꕥ No encontré ese Pokémon. Prueba con su nombre en inglés o su número.');
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*.\n> [Error: *${e.message}*]`);
    }
  },
};
