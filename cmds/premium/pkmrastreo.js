import { isPremium } from '../../lib/premium.js';
import { getUserData, getPokemon, save, senderOf, isEnabled, offText, MAX_ID } from '../../lib/pokemon.js';

const DURACION = 60 * 60 * 1000;
const ESPERA = 24 * 60 * 60 * 1000;

const tiempo = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
};

export default {
  command: ['pkmrastreo', 'pokerastreo'],
  category: 'premium',
  description: 'Rastrear un Pokémon: 1 hora con más probabilidad de atraparlo con .pokemon (cada 24 horas).',
  usage: '<pokemon>',
  run: async ({ msg, args, usedPrefix, command }) => {
    try {
      if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      if (!isPremium(msg.sender)) {
        return msg.reply(`ꕥ Este comando es solo para usuarios *premium*.\n> Mira cómo conseguirlo con *${usedPrefix}premium*.`);
      }
      const user = getUserData(senderOf(msg));
      const activo = user.rastreo && user.rastreo.until > Date.now();
      const nombre = args.join(' ').trim();

      if (!nombre) {
        if (activo) return msg.reply(`🔎 Estás rastreando a *${user.rastreo.name}*.\n> ₊·✿ Quedan » *${tiempo(user.rastreo.until - Date.now())}*\n> Atrápalo con *${usedPrefix}pokemon*.`);
        return msg.reply(`❀ Escribe el Pokémon que quieres rastrear.\n> Ejemplo » *${usedPrefix + command} pikachu*`);
      }

      const espera = (user.lastRastreo || 0) + ESPERA - Date.now();
      if (espera > 0) return msg.reply(`ꕥ Podrás rastrear otro Pokémon en *${tiempo(espera)}*.`);

      let p = null;
      try { p = await getPokemon(nombre.toLowerCase().replace(/\s+/g, '-')); } catch {}
      if (!p || !p.id || p.id > MAX_ID) {
        return msg.reply(`ꕥ No encontré el Pokémon *${nombre}*.\n> Prueba con su nombre en inglés.`);
      }
      if (user.pokemon.some((x) => x.id === p.id)) {
        return msg.reply(`ꕥ Ya tienes a *${p.name}*. El rastreo solo sirve para Pokémon que aún no tengas.`);
      }

      user.rastreo = { id: p.id, name: p.name, until: Date.now() + DURACION };
      user.lastRastreo = Date.now();
      save();
      await msg.reply(`🔎 Rastreando a *${p.name}* durante *1 hora*.\n> ₊·✿ Con *${usedPrefix}pokemon* tienes *30%* de probabilidad de que salga.\n> ₊·❀ La probabilidad de shiny sube a *10%*.\n> ₊·ꕥ Podrás rastrear otro en *24 horas*.`);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  }
};
