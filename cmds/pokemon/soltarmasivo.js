import db from '#db';
import { getUserData, save, getPokemon, norm, isEnabled, offText } from '../../lib/pokemon.js';
import { isPremium, noPremium } from '../../lib/premium.js';

const BASE = { 'Común': 200, 'Poco común': 400, 'Raro': 800, 'Épico': 1500, 'Legendario': 5000, 'Mítico': 8000 };
const RARITIES = { comun: 'Común', pococomun: 'Poco común', raro: 'Raro', epico: 'Épico', legendario: 'Legendario', mitico: 'Mítico' };

export default {
  command: ['soltarmasivo', 'liberarmasivo'],
  category: 'premium',
  description: 'Soltar de una vez todos tus Pokémon de una rareza (premium).',
  run: async ({ msg, sock, args, usedPrefix, command, isOwner }) => {
    try {
      if (!msg.isGroup) return msg.reply('ꕥ Este comando solo funciona en grupos.');
      if (!isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      if (!isOwner && !isPremium(msg.sender)) return noPremium(sock, msg, usedPrefix);
      const confirm = args.some((a) => norm(a) === 'confirmar');
      const rarity = RARITIES[norm(args.filter((a) => norm(a) !== 'confirmar').join(' '))];
      if (!rarity) {
        return msg.reply(`❀ Escribe la rareza que quieres soltar.\n> Ejemplo » *${usedPrefix + command} comun*\n> Rarezas » comun, pococomun, raro, epico, legendario, mitico\n> Los favoritos y los shiny nunca se sueltan.`);
      }
      const user = getUserData(msg.sender);
      const ids = [...new Set(user.pokemon.map((x) => x.id))];
      if (ids.length > 40) await msg.reply('❀ Revisando tus Pokémon, dame unos segundos...');
      const rar = new Map();
      for (let i = 0; i < ids.length; i += 8) {
        await Promise.all(ids.slice(i, i + 8).map(async (id) => { rar.set(id, (await getPokemon(id)).rarity); }));
      }
      const pick = user.pokemon.filter((x) => rar.get(x.id) === rarity && !x.fav && !x.shiny);
      if (!pick.length) {
        return msg.reply(`ꕥ No tienes Pokémon de rareza *${rarity}* que se puedan soltar (los favoritos y los shiny no cuentan).`);
      }
      const total = pick.reduce((s, x) => s + (BASE[rarity] || 200) + x.level * 50, 0);
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      if (!confirm) {
        return msg.reply(`⚠ Se soltarían *${pick.length}* Pokémon de rareza *${rarity}* (sin contar favoritos ni shiny).\n⛁ Recibirías » *¥${total.toLocaleString()} ${currency}*\n\n> Esto no se puede deshacer. Para confirmar escribe *${usedPrefix + command} ${norm(rarity) === 'pococomun' ? 'pococomun' : norm(rarity)} confirmar*`);
      }
      const uids = new Set(pick.map((x) => x.uid));
      user.pokemon = user.pokemon.filter((x) => !uids.has(x.uid));
      const cu = db.getChatUser(msg.chat, msg.sender) || {};
      db.setChatUser(msg.chat, msg.sender, 'coins', (cu.coins || 0) + total);
      save();
      await msg.reply(`❀ Soltaste *${pick.length}* Pokémon de rareza *${rarity}*.\n⛁ Recibiste » *¥${total.toLocaleString()} ${currency}*`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
