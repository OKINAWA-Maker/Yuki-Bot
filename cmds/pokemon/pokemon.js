import { isPremium } from '../../lib/premium.js';
import { getUserData, getPokemon, save, randomPokemon, card, imageOf, senderOf, COOLDOWN, isEnabled, setEnabled, offText } from '../../lib/pokemon.js';

export default {
  command: ['pokemon', 'pkm', 'poke'],
  category: 'pokemon',
  description: 'Atrapa un Pokémon al azar (cada 2 minutos).',
  run: async ({ msg, sock, usedPrefix, command, args, isAdmins, isOwner }) => {
    const sub = (args[0] || '').toLowerCase();
    if (['on', 'off', 'enable', 'disable'].includes(sub)) {
      if (!msg.isGroup) return msg.reply('ꕥ Este interruptor solo se usa en grupos.');
      if (!(isAdmins || isOwner)) return msg.reply('ꕥ Solo los *administradores* pueden activar o desactivar los comandos de *Pokémon*.');
      const enable = ['on', 'enable'].includes(sub);
      if (isEnabled(msg.chat) === enable) return msg.reply(`✎ *Pokémon* ya estaba *${enable ? 'activado' : 'desactivado'}*.`);
      setEnabled(msg.chat, enable);
      return msg.reply(`⿻ ㅤ ✿ ㅤ *F𝗎𝗇𝖼ı𝗈𝗇* ㅤ 性\n> ₊·✿ F𝗎𝗇𝖼ı𝗈𝗇 » *pokemon*\n> ₊·❀ E𝗌ƚ⍺𝖽𝗈 » *${enable ? 'Actívado ✓' : 'Desactivado ✗'}*\n> ₊·✽ E𝗇 » *Chat Local*\n\n> Hasumi`);
    }
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    const userId = senderOf(msg);
    const user = getUserData(userId);
    const left = user.lastRoll + (isPremium(msg.sender) ? COOLDOWN / 2 : COOLDOWN) - Date.now();
    if (left > 0) {
      const m = Math.floor(left / 60000);
      const s = Math.ceil((left % 60000) / 1000);
      return msg.reply(`ꕥ Debes esperar *${m}m ${s}s* para atrapar otro Pokémon.`);
    }
    user.lastRoll = Date.now();
    try {
      const owned = new Set(user.pokemon.map((x) => x.id));
      const rastreo = !!(user.rastreo && user.rastreo.until > Date.now());
      let p = null;
      if (rastreo && !owned.has(user.rastreo.id) && Math.random() < 0.3) {
        try { p = await getPokemon(user.rastreo.id); } catch {}
      }
      if (!p) p = await randomPokemon(owned);
      if (!p) {
        user.lastRoll = 0;
        return msg.reply('ꕥ ¡Ya tienes todos los Pokémon disponibles!');
      }
      const shiny = p.shinyImage ? Math.random() < (rastreo ? 0.1 : (isPremium(msg.sender) ? 0.05 : 0.02)) : false;
      const caption = card(p, { title: '¡Pokémon atrapado!', shiny, level: 1 }) + `\n\n> ⌦ Ya tienes *${user.pokemon.length + 1}* Pokémon.`;
      await sock.sendMessage(msg.chat, { image: { url: imageOf(p, shiny) }, caption, mentions: [userId] }, { quoted: msg });
      user.pokemon.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: p.id, name: p.name, level: 1, xp: 0, shiny, at: Date.now() });
      save();
    } catch (e) {
      user.lastRoll = 0;
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
