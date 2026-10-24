import { isPremium } from '../../lib/premium.js';
import db from '#db';
import { getUserData, save, findOwned, isEnabled, offText } from '../../lib/pokemon.js';

const COST = 300;
const MAX_LEVEL = 100;
const FEED_COOLDOWN = 60 * 1000;

export default {
  command: ['alimentar', 'feedpokemon', 'pkmfeed'],
  category: 'pokemon',
  description: 'Alimentar a un Pokémon para subirlo de nivel (cuesta coins).',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    try {
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      const words = [...args];
      let times = 1;
      if (words.length > 1 && /^\d+$/.test(words[words.length - 1])) {
        times = Math.max(1, Math.min(parseInt(words.pop()), 20));
      }
      const name = words.join(' ').trim();
      if (!name) return msg.reply(`❀ Escribe el nombre del Pokémon.\n> Ejemplo » *${usedPrefix + command} pikachu 5*`);
      const user = getUserData(msg.sender);
      const left = (user.lastFeed || 0) + FEED_COOLDOWN - Date.now();
      if (left > 0) {
        const s = Math.ceil(left / 1000);
        return msg.reply(`ꕥ Debes esperar *${Math.floor(s / 60)}m ${s % 60}s* para volver a alimentar.`);
      }
      const poke = findOwned(user, name);
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      if (poke.level >= MAX_LEVEL) return msg.reply(`ꕥ *${poke.name}* ya está en el nivel máximo (*${MAX_LEVEL}*).`);
      const feeds = Math.min(times, MAX_LEVEL - poke.level);
      const cost = feeds * (isPremium(msg.sender) ? COST / 2 : COST);
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      const cu = db.getChatUser(msg.chat, msg.sender) || {};
      const coins = cu.coins || 0;
      if (coins < cost) {
        return msg.reply(`ꕥ No tienes suficientes *${currency}*. Necesitas *¥${cost.toLocaleString()}* y tienes *¥${coins.toLocaleString()}*.`);
      }
      db.setChatUser(msg.chat, msg.sender, 'coins', coins - cost);
      poke.level += feeds;
      user.lastFeed = Date.now();
      save();
      await msg.reply(`❀ *${poke.name}* comió ${feeds} ${feeds === 1 ? 'vez' : 'veces'} y ahora es nivel *${poke.level}*.\n⛁ Gastaste » *¥${cost.toLocaleString()} ${currency}*\n> Cuando esté listo usa *${usedPrefix}evo ${poke.name}*`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
