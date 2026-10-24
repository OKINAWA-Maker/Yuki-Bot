import { isPremium } from '../../lib/premium.js';
import db from '#db';
import { getUserData, save, isEnabled, offText } from '../../lib/pokemon.js';
import { listings, takeListing, FEE } from '../../lib/pokemarket.js';

const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];

export default {
  command: ['pkmcomprar', 'pokebuy', 'pkmbuy'],
  category: 'pokemon',
  description: 'Comprar un Pokémon del mercado.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    try {
      if (!msg.isGroup) return msg.reply('ꕥ El mercado solo funciona en grupos.');
      if (!isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      const id = parseInt(String(args[0] || '').replace('#', ''));
      if (isNaN(id)) return msg.reply(`❀ Escribe el número de la venta.\n> Ejemplo » *${usedPrefix + command} 3*\n> Míralas con *${usedPrefix}pkmmercado*`);
      const item = listings().find((x) => x.id === id);
      if (!item) return msg.reply(`ꕥ No existe la venta *#${id}* (puede que ya se vendiera o expirara).`);
      if (item.seller === msg.sender) {
        return msg.reply(`ꕥ No puedes comprar tu propio Pokémon.`);
      }
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      const cu = db.getChatUser(msg.chat, msg.sender) || {};
      const coins = cu.coins || 0;
      if (coins < item.price) {
        return msg.reply(`ꕥ No tienes suficientes *${currency}*. Necesitas *¥${item.price.toLocaleString()}* y tienes *¥${coins.toLocaleString()}*.`);
      }
      const taken = takeListing(id);
      if (!taken) return msg.reply(`ꕥ Alguien se te adelantó: la venta *#${id}* ya no está disponible.`);
      const fee = Math.floor(taken.price * (isPremium(taken.seller) ? FEE * 0.4 : FEE));
      const su = db.getChatUser(taken.chat, taken.seller) || {};
      db.setChatUser(msg.chat, msg.sender, 'coins', coins - taken.price);
      db.setChatUser(taken.chat, taken.seller, 'coins', (su.coins || 0) + taken.price - fee);
      getUserData(msg.sender).pokemon.push(taken.poke);
      save();
      await sock.reply(msg.chat, `❀ *${nameOf(msg.sender)}* compró a *${taken.poke.name}*${taken.poke.shiny ? ' ✨' : ''} (nv. ${taken.poke.level}) de @${taken.seller.split('@')[0]}.\n⛁ Pagó » *¥${taken.price.toLocaleString()} ${currency}*\n> El vendedor recibió *¥${(taken.price - fee).toLocaleString()}* (comisión del ${Math.round((fee / taken.price) * 100)}%).`, msg, { mentions: [taken.seller] });
      if (taken.chat && taken.chat !== msg.chat) {
        try {
          await sock.sendMessage(taken.chat, { text: `❀ @${taken.seller.split('@')[0]}, *${nameOf(msg.sender)}* compró tu *${taken.poke.name}*${taken.poke.shiny ? ' ✨' : ''} (nv. ${taken.poke.level}).\n⛁ Recibiste » *¥${(taken.price - fee).toLocaleString()} ${currency}* (comisión del ${Math.round((fee / taken.price) * 100)}%).`, mentions: [taken.seller] });
        } catch {}
      }
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
