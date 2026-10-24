import db from '#db';
import { getUserData, save, findOwned, getPokemon, isEnabled, offText } from '../../lib/pokemon.js';

const BASE = { 'Común': 200, 'Poco común': 400, 'Raro': 800, 'Épico': 1500, 'Legendario': 5000, 'Mítico': 8000 };

export default {
  command: ['soltar', 'liberar'],
  category: 'pokemon',
  description: 'Liberar un Pokémon a cambio de coins.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    try {
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      const name = args.join(' ').trim();
      if (!name) return msg.reply(`❀ Escribe el nombre del Pokémon que quieres soltar.\n> Ejemplo » *${usedPrefix + command} pidgey*`);
      const user = getUserData(msg.sender);
      const poke = findOwned(user, name);
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      if (poke.fav) return msg.reply(`ꕥ *${poke.nick || poke.name}* está marcado como favorito ⭐. Quítale el favorito con *${usedPrefix}pkmfav ${poke.nick || poke.name}* para poder soltarlo.`);
      const p = await getPokemon(poke.id);
      const reward = ((BASE[p.rarity] || 200) + poke.level * 50) * (poke.shiny ? 2 : 1);
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      const cu = db.getChatUser(msg.chat, msg.sender) || {};
      db.setChatUser(msg.chat, msg.sender, 'coins', (cu.coins || 0) + reward);
      user.pokemon.splice(user.pokemon.indexOf(poke), 1);
      save();
      await msg.reply(`❀ Soltaste a *${poke.name}* (nivel ${poke.level}).\n⛁ Recibiste » *¥${reward.toLocaleString()} ${currency}*`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
