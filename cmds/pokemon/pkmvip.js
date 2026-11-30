import { getUserData, save, getPokemon, card, imageOf, norm, isEnabled, offText, MAX_ID } from '../../lib/pokemon.js';
import { isPremium, noPremium } from '../../lib/premium.js';

const COOLDOWN = 60 * 60 * 1000;
const TYPES = { normal: 'normal', fuego: 'fire', agua: 'water', electrico: 'electric', planta: 'grass', hielo: 'ice', lucha: 'fighting', veneno: 'poison', tierra: 'ground', volador: 'flying', psiquico: 'psychic', bicho: 'bug', roca: 'rock', fantasma: 'ghost', dragon: 'dragon', siniestro: 'dark', acero: 'steel', hada: 'fairy' };

const typeCache = new Map();
async function idsOfType(en) {
  if (typeCache.has(en)) return typeCache.get(en);
  const res = await fetch(`https://pokeapi.co/api/v2/type/${en}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`PokeAPI ${res.status}`);
  const data = await res.json();
  const ids = data.pokemon.map((x) => Number(x.pokemon.url.split('/').filter(Boolean).pop())).filter((id) => id <= MAX_ID);
  typeCache.set(en, ids);
  return ids;
}

export default {
  command: ['pkmvip', 'pokevip'],
  category: 'premium',
  description: 'Captura premium de un tipo a elegir (cada hora).',
  run: async ({ msg, sock, args, usedPrefix, command, isOwner }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
    const user = getUserData(msg.sender);
    // 🎄 Pase navideño de 4 minutos (se gana con un Pokémon navideño en .pokemon)
    const pass = !!(user.vipPass && user.vipPass.until > Date.now());
    const caducado = !!user.vipPass && !pass;
    if (caducado) { delete user.vipPass; save(); }
    if (!isOwner && !isPremium(msg.sender) && !pass) {
      if (caducado) return msg.reply(`ꕥ Tu pase navideño de *${usedPrefix}pkmvip* ya caducó. 🎄`);
      return noPremium(sock, msg, usedPrefix);
    }
    const t = norm(args[0]);
    const en = TYPES[t] || (Object.values(TYPES).includes(t) ? t : null);
    if (!en) {
      return msg.reply(`❀ Elige un tipo.\n> Ejemplo » *${usedPrefix + command} fuego*\n> Tipos » ${Object.keys(TYPES).join(', ')}`);
    }
    const left = pass ? 0 : (user.lastVip || 0) + COOLDOWN - Date.now();
    if (left > 0) return msg.reply(`ꕥ Debes esperar *${Math.ceil(left / 60000)} min* para otra captura premium.`);
    const prev = user.lastVip || 0;
    if (!pass) user.lastVip = Date.now();
    try {
      const owned = new Set(user.pokemon.map((x) => x.id));
      const ids = (await idsOfType(en)).filter((id) => !owned.has(id));
      if (!ids.length) {
        user.lastVip = prev;
        return msg.reply('ꕥ ¡Ya tienes todos los Pokémon de ese tipo!');
      }
      const pick = () => ids[Math.floor(Math.random() * ids.length)];
      let p = null;
      for (let i = 0; i < 20 && !p; i++) {
        const cand = await getPokemon(pick());
        if (!cand.special || Math.random() < 0.1) p = cand;
      }
      if (!p) p = await getPokemon(pick());
      const shiny = p.shinyImage ? Math.random() < 0.05 : false;
      const caption = card(p, { title: pass ? '🎄 ¡Captura premium navideña!' : '¡Captura premium!', shiny, level: 1 }) + `\n\n> ⌦ Ya tienes *${user.pokemon.length + 1}* Pokémon.`;
      await sock.sendMessage(msg.chat, { image: { url: imageOf(p, shiny) }, caption }, { quoted: msg });
      user.pokemon.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: p.id, name: p.name, level: 1, xp: 0, shiny, at: Date.now() });
      if (pass) delete user.vipPass; // el pase se gasta al usarlo
      save();
    } catch (e) {
      user.lastVip = prev;
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
