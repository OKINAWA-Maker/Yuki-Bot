import { getUserData, save, norm, isEnabled, offText } from '../../lib/pokemon.js';
import { isPremium, noPremium } from '../../lib/premium.js';

export default {
  command: ['pkmtitulo', 'poketitulo'],
  category: 'premium',
  description: 'Ponerte un título de entrenador (premium).',
  run: async ({ msg, sock, args, usedPrefix, command, isOwner }) => {
    try {
      if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      if (!isOwner && !isPremium(msg.sender)) return noPremium(sock, msg, usedPrefix);
      const text = args.join(' ').trim().replace(/[\r\n\t]+/g, ' ');
      if (!text) {
        return msg.reply(`❀ Escribe tu título.\n> Ejemplo » *${usedPrefix + command} Maestro Pokémon*\n> Para quitarlo » *${usedPrefix + command} quitar*`);
      }
      const user = getUserData(msg.sender);
      if (['quitar', 'borrar'].includes(norm(text))) {
        if (!user.title) return msg.reply('ꕥ No tienes ningún título.');
        delete user.title;
        save();
        return msg.reply('❀ Te quitaste el título.');
      }
      if (text.length < 2 || text.length > 24) return msg.reply('ꕥ El título debe tener entre *2* y *24* caracteres.');
      if (/[@*_~`|]/.test(text)) return msg.reply('ꕥ El título no puede llevar los símbolos @ * _ ~ ` |');
      if (!norm(text)) return msg.reply('ꕥ El título debe tener letras o números.');
      user.title = text;
      save();
      await msg.reply(`✦ Tu título ahora es *${text}*.\n> Lo verás en *${usedPrefix}pkmperfil* y en *${usedPrefix}pokedex*.`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
