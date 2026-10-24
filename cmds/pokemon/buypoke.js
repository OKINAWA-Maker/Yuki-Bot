import db from '#db';
import { getUserData, save, getPokemon, card, imageOf, norm, isEnabled, offText, MAX_ID } from '../../lib/pokemon.js';
import { isPremium, noPremium } from '../../lib/premium.js';

const COOLDOWN = 24 * 60 * 60 * 1000;
// Precio por rareza en coins reales. Pon 0 para que sea gratis.
const PRICES = { 'Común': 1000, 'Poco común': 2500, 'Raro': 6000, 'Épico': 12000, 'Legendario': 50000, 'Mítico': 80000 };

const fmtLeft = (ms) => {
  const m = Math.ceil(ms / 60000);
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

export default {
  command: ['buypoke', 'comprarpoke'],
  category: 'premium',
  description: 'Comprar el Pokémon que quieras (premium, cada 24 horas).',
  run: async ({ msg, sock, args, usedPrefix, command, isOwner }) => {
    try {
      if (!msg.isGroup) return msg.reply('ꕥ Este comando solo funciona en grupos.');
      if (!isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      if (!isOwner && !isPremium(msg.sender)) return noPremium(sock, msg, usedPrefix);
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      const q = args.join(' ').trim();
      if (!q) {
        const prices = Object.entries(PRICES).map(([r, v]) => `> ₊·✤ ${r} » *¥${v.toLocaleString()} ${currency}*`).join('\n');
        return msg.reply(`❀ Escribe el nombre del Pokémon que quieres comprar.\n> Ejemplo » *${usedPrefix + command} pikachu*\n\n*Precios por rareza:*\n${prices}`);
      }
      const user = getUserData(msg.sender);
      const left = (user.lastBuy || 0) + COOLDOWN - Date.now();
      if (left > 0) return msg.reply(`ꕥ Debes esperar *${fmtLeft(left)}* para volver a comprar un Pokémon.`);
      const p = await getPokemon(/^\d+$/.test(q) ? q : norm(q));
      if (p.id > MAX_ID) return msg.reply('ꕥ No encontré ese Pokémon.');
      if (user.pokemon.some((x) => x.id === p.id)) return msg.reply(`ꕥ Ya tienes a *${p.name}*.`);
      if ((user.lastBuy || 0) + COOLDOWN - Date.now() > 0) return msg.reply('ꕥ Ya hiciste una compra hace un momento.');
      const price = PRICES[p.rarity] ?? 5000;
      const cu = db.getChatUser(msg.chat, msg.sender) || {};
      const coins = cu.coins || 0;
      if (coins < price) {
        return msg.reply(`ꕥ No tienes suficientes *${currency}*. *${p.name}* (${p.rarity}) cuesta *¥${price.toLocaleString()}* y tienes *¥${coins.toLocaleString()}*.`);
      }
      db.setChatUser(msg.chat, msg.sender, 'coins', coins - price);
      user.pokemon.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: p.id, name: p.name, level: 1, xp: 0, shiny: false, at: Date.now() });
      user.lastBuy = Date.now();
      save();
      const caption = card(p, { title: '¡Compra premium!', level: 1 }) + `\n\n⛁ Pagaste » *¥${price.toLocaleString()} ${currency}*\n> Podrás comprar otro en *24 horas*.`;
      try {
        await sock.sendMessage(msg.chat, { image: { url: imageOf(p, false) }, caption }, { quoted: msg });
      } catch {
        await msg.reply(caption);
      }
    } catch (e) {
      if (String(e.message).includes('404')) return msg.reply('ꕥ No encontré ese Pokémon. Prueba con su nombre en inglés o su número.');
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
