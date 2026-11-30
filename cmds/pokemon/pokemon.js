import { navidadCard } from '../../lib/navidadImg.js';
import { isPremium } from '../../lib/premium.js';
import { battleStats } from '../../lib/pokebattle.js';
import { getUserData, getPokemon, save, spawnPokemon, catchChance, wildLevel, RARITY_SYMBOL, imageOf, senderOf, COOLDOWN, isEnabled, setEnabled, offText } from '../../lib/pokemon.js';

const G = globalThis;
const NAVIDAD = [225, 234, 585, 586, 459, 460, 582, 583, 584, 361, 362, 478, 613, 614, 124, 238, 220, 221, 473, 872, 873, 712, 713];
const NAVIDAD_CHANCE = 0.02;
const HUIDA = 5 * 60 * 1000;
const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}m ${s % 60}s`; };

function poder(p, level) {
  try {
    const n = Object.values(battleStats(p, level)).filter((v) => typeof v === 'number').reduce((a, b) => a + b, 0);
    if (n > 0) return Math.round(n);
  } catch {}
  return Math.round(p.stats.reduce((a, x) => a + x.v, 0) * (1 + level / 20));
}

export default {
  command: ['pokemon', 'pkm', 'poke'],
  category: 'pokemon',
  description: 'Busca un Pokémon salvaje para atraparlo con .atrapar (cada 2 minutos).',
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

    if (user.wild && user.wild.expires > Date.now()) {
      return msg.reply(`ꕥ Ya tienes un Pokémon salvaje cerca: *${user.wild.name}*.\n> Atrápalo con *${usedPrefix}atrapar*\n> Huirá en *${fmt(user.wild.expires - Date.now())}*`);
    }
    if (user.wild) { delete user.wild; save(); }

    const left = user.lastRoll + (isPremium(msg.sender) ? COOLDOWN / 2 : COOLDOWN) - Date.now();
    if (left > 0) {
      const m = Math.floor(left / 60000);
      const s = Math.ceil((left % 60000) / 1000);
      return msg.reply(`ꕥ Debes esperar *${m}m ${s}s* para buscar otro Pokémon.`);
    }
    user.lastRoll = Date.now();
    let consumido = false;
    try {
      const owned = new Set(user.pokemon.map((x) => x.id));
      const rastreo = !!(user.rastreo && user.rastreo.until > Date.now());
      let p = null;
      if (rastreo && !owned.has(user.rastreo.id) && Math.random() < 0.3) {
        try { p = await getPokemon(user.rastreo.id); } catch {}
      }
      if (!p) p = await spawnPokemon(owned);
      if (!p) {
        user.lastRoll = 0;
        return msg.reply('ꕥ ¡Ya tienes todos los Pokémon disponibles!');
      }

      let navidad = false;
      const pendiente = G.__pkmNavidadForzado === true;
      if (pendiente || Math.random() < NAVIDAD_CHANCE) {
        const libres = NAVIDAD.filter((id) => !owned.has(id));
        if (libres.length) {
          if (pendiente) { G.__pkmNavidadForzado = false; consumido = true; }
          try {
            p = await getPokemon(libres[Math.floor(Math.random() * libres.length)]);
            navidad = true;
          } catch {
            if (pendiente) { G.__pkmNavidadForzado = true; consumido = false; }
          }
        }
      }

      const shiny = p.shinyImage ? Math.random() < (rastreo ? 0.1 : (isPremium(msg.sender) ? 0.05 : 0.02)) : false;
      const level = wildLevel(p.rarity);
      const prob = catchChance(p.rarity, level);
      const power = poder(p, level);
      const titulo = navidad ? '🎄 *¡Un Pokémon navideño salvaje apareció!*' : 'ꕥ *¡Un Pokémon salvaje apareció!*';
      const caption = `${titulo}

> ❀ *Nombre ›* ${p.name}${shiny ? ' ✨' : ''}
> ❀ *Tipo ›* ${p.types.join('/')}
> ❀ *Rareza ›* ${RARITY_SYMBOL[p.rarity] || '◇'} ${p.rarity}
> ❀ *Nivel ›* ${level}
> ❀ *Poder ›* ${power}
> ❀ *Especie ›* ${p.genus || 'Pokémon misterioso'}

> ✎ *Probabilidad con Poké Ball ›* ${prob}%
> Atrápalo con *${usedPrefix}atrapar*
> Huirá en 5 minutos`;
      let imagen = { url: imageOf(p, shiny) };
      if (navidad) { try { imagen = await navidadCard(imageOf(p, shiny)); } catch (e) { console.error('navidadCard:', e.message); } }
      await sock.sendMessage(msg.chat, { image: imagen, caption, mentions: [userId] }, { quoted: msg });
      user.wild = { id: p.id, name: p.name, shiny, level, rarity: p.rarity, prob, navidad, expires: Date.now() + HUIDA, nextTry: 0 };
      save();
    } catch (e) {
      user.lastRoll = 0;
      if (consumido) G.__pkmNavidadForzado = true;
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
