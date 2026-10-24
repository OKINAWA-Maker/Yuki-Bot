import { isPremium } from '../../lib/premium.js';
import db from '#db';
import { getUserData, findOwned, isEnabled, offText } from '../../lib/pokemon.js';
import { addListing, listings, MIN_PRICE, MAX_PRICE, MAX_LISTINGS } from '../../lib/pokemarket.js';

const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];

export default {
  command: ['pkmvender', 'pokesell', 'pkmsell'],
  category: 'pokemon',
  description: 'Poner un Pokémon a la venta en el mercado.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    try {
      if (!msg.isGroup) return msg.reply('ꕥ El mercado solo funciona en grupos.');
      if (!isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      const price = parseInt(args[0]);
      const name = args.slice(1).join(' ').trim();
      if (isNaN(price) || !name) {
        return msg.reply(`❀ Escribe el precio y el nombre del Pokémon.\n> Ejemplo » *${usedPrefix + command} 5000 pikachu*`);
      }
      if (price < MIN_PRICE) return msg.reply(`ꕥ El precio mínimo es de *¥${MIN_PRICE.toLocaleString()} ${currency}*.`);
      if (price > MAX_PRICE) return msg.reply(`ꕥ El precio máximo es de *¥${MAX_PRICE.toLocaleString()} ${currency}*.`);
      const mine = listings().filter((x) => x.seller === msg.sender).length;
      const limit = isPremium(msg.sender) ? MAX_LISTINGS * 2 : MAX_LISTINGS;
      if (mine >= limit) {
        return msg.reply(`ꕥ Ya tienes *${limit}* Pokémon en venta. Espera a que se vendan o expiren.`);
      }
      const poke = findOwned(getUserData(msg.sender), name);
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      if (poke.fav) return msg.reply(`ꕥ *${poke.nick || poke.name}* está marcado como favorito ⭐. Quítale el favorito con *${usedPrefix}pkmfav ${poke.nick || poke.name}* para poder venderlo.`);
      const item = addListing(msg.chat, msg.sender, poke, price);
      if (!item) return msg.reply('ꕥ No pude poner el Pokémon a la venta.');
      await msg.reply(`✎ *${poke.name}*${poke.shiny ? ' ✨' : ''} (nv. ${poke.level}) ha sido puesto a la venta!\n❀ Vendedor » *${nameOf(msg.sender)}*\n⛁ Valor » *¥${price.toLocaleString()} ${currency}*\n❒ Número » *#${item.id}*\nⴵ Expira en » *3 días*\n> Verás tu venta en *${usedPrefix}pkmmercado*`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
