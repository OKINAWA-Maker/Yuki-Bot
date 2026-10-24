import { getUserData, save, findOwned, norm, isEnabled, offText } from '../../lib/pokemon.js';
import { isPremium, noPremium } from '../../lib/premium.js';

export default {
  command: ['pkmnick', 'pokenick'],
  category: 'premium',
  description: 'Ponerle apodo a un Pokémon (premium).',
  run: async ({ msg, sock, args, usedPrefix, command, isOwner }) => {
    try {
      if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      if (!isOwner && !isPremium(msg.sender)) return noPremium(sock, msg, usedPrefix);
      const raw = args.join(' ').trim();
      let name;
      let nick;
      if (raw.includes('|')) {
        [name, nick] = raw.split('|').map((s) => s.trim());
      } else {
        name = args[0];
        nick = args.slice(1).join(' ').trim();
      }
      if (!name || !nick) {
        return msg.reply(`❀ Escribe el Pokémon y el apodo.\n> Ejemplo » *${usedPrefix + command} pikachu Chispa*\n> Con espacios » *${usedPrefix + command} mr mime | Mimo*\n> Para quitarlo » *${usedPrefix + command} pikachu quitar*`);
      }
      const user = getUserData(msg.sender);
      const poke = findOwned(user, name);
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      if (['quitar', 'borrar'].includes(norm(nick))) {
        if (!poke.nick) return msg.reply(`ꕥ *${poke.name}* no tiene apodo.`);
        const old = poke.nick;
        delete poke.nick;
        save();
        return msg.reply(`❀ Le quitaste el apodo *${old}* a *${poke.name}*.`);
      }
      nick = nick.replace(/[\r\n\t]+/g, ' ').trim();
      if (nick.length < 2 || nick.length > 16) return msg.reply('ꕥ El apodo debe tener entre *2* y *16* caracteres.');
      if (/[@*_~`|]/.test(nick)) return msg.reply('ꕥ El apodo no puede llevar los símbolos @ * _ ~ ` |');
      const key = norm(nick);
      if (!key) return msg.reply('ꕥ El apodo debe tener letras o números.');
      if (/^\d+$/.test(key)) return msg.reply('ꕥ El apodo no puede ser solo números.');
      if (key === norm(poke.name)) return msg.reply('ꕥ Elige un apodo distinto al nombre del Pokémon.');
      const clash = user.pokemon.some((x) => x !== poke && (norm(x.name) === key || (x.nick && norm(x.nick) === key)));
      if (clash) return msg.reply('ꕥ Ese apodo ya lo usa otro de tus Pokémon.');
      poke.nick = nick;
      save();
      await msg.reply(`❀ *${poke.name}* ahora se llama *${nick}*.\n> Puedes usar su apodo en los comandos, por ejemplo *${usedPrefix}pkmfav ${nick}*.`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
