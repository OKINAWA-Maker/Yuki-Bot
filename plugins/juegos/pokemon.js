import { createCanvas, loadImage } from '@napi-rs/canvas';
import { fetchPokemon, randomPokemonId, matchesGuess } from '../../lib/pokeapi.js';
import { getPokedex, addToPokedex } from '../../lib/pokedexStore.js';

// Estado en memoria (spawns activos y cooldowns) vía globalThis: sobrevive
// aunque el loader reimporte este archivo en cada mensaje (mismo fix que
// aplicamos en el juego del gato).
if (!globalThis.__pokeSpawns) globalThis.__pokeSpawns = new Map();
const activeSpawns = globalThis.__pokeSpawns;

if (!globalThis.__pokeCooldowns) globalThis.__pokeCooldowns = new Map();
const cooldowns = globalThis.__pokeCooldowns;

const SPAWN_COOLDOWN_MS = 60 * 1000;   // 1 minuto entre spawns por grupo
const SPAWN_TIMEOUT_MS = 90 * 1000;    // se escapa si nadie lo atrapa en 90s

async function makeSilhouette(url) {
  const img = await loadImage(url);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas.toBuffer('image/png');
}

const TYPE_ES = {
  normal:'Normal', fire:'Fuego', water:'Agua', electric:'Eléctrico', grass:'Planta',
  ice:'Hielo', fighting:'Lucha', poison:'Veneno', ground:'Tierra', flying:'Volador',
  psychic:'Psíquico', bug:'Bicho', rock:'Roca', ghost:'Fantasma', dragon:'Dragón',
  dark:'Siniestro', steel:'Acero', fairy:'Hada'
};

function card(title, lines) {
  const header = `ֺ ˳ּ𑁍 ׁ🍧 〫࣫〇ׁ┄ *${title}*┄〇ׁ🍧˳ּ𑁍 ׁ ׅ`;
  const divider = `━ׁ┉ׅ─ׁ┉ׅ─ׁ─ׁ─ׁ┉ׅ─ׁ─ׁ┉ׅ─˳ּ𑁍 ┉ׁ─ׅ─ׁ┉ׅ─ׁ─ׁ┉ׅ─ׁ─ׅ┉ׁ━ִ`;
  const body = lines.map(l => `> ׄㅤ⏤͟͟͞͞✩ ${l}`).join('\n');
  return `${header}\n${divider}\n${body}`;
}

export default [
  {
    command: ['infopokemon', 'pokeinfo', 'dexinfo'],
    description: 'Muestra la ficha de un Pokémon. Uso: .infopokemon pikachu',
    async execute({ sock, msg, remoteJid, args, reply }) {
      const query = args?.join(' ');
      if (!query) return reply('Dime el nombre o número. Ej: *.infopokemon pikachu*');

      await reply('₍ᐢ..ᐢ₎ _Buscando información del Pokémon..._');

      const mon = await fetchPokemon(query.toLowerCase().replace(/\s+/g, '-'));
      if (!mon) return reply(`No encontré ningún Pokémon llamado "${query}".`);

      const types = mon.types.map(t => TYPE_ES[t] || t).join(' / ');
      const caption = card(`#${mon.id} ${mon.nameEs || mon.nameEn}`, [
        `Nombre: *${mon.nameEs || mon.nameEn}* (${mon.nameEn})`,
        `Tipo: *${types}*`,
        `Altura: *${mon.height} m*`,
        `Peso: *${mon.weight} kg*`,
        `HP: *${mon.stats.hp}*`,
        `Ataque: *${mon.stats.attack}*`,
        `Defensa: *${mon.stats.defense}*`,
        `Velocidad: *${mon.stats.speed}*`
      ]);

      await sock.sendMessage(remoteJid, { image: { url: mon.sprite }, caption }, { quoted: msg });
    }
  },
  {
    command: ['pokespawn', 'pokemonsalvaje'],
    description: 'Hace aparecer un Pokémon salvaje para atrapar.',
    async execute({ sock, msg, remoteJid, reply }) {
      if (activeSpawns.has(remoteJid)) {
        return reply('Ya hay un Pokémon salvaje esperando en este chat. Usa *.pokeball <nombre>*.');
      }
      const last = cooldowns.get(remoteJid) || 0;
      const wait = SPAWN_COOLDOWN_MS - (Date.now() - last);
      if (wait > 0) {
        return reply(`Espera ${Math.ceil(wait / 1000)}s antes de invocar otro Pokémon.`);
      }

      const mon = await fetchPokemon(randomPokemonId());
      if (!mon) return reply('No pude invocar un Pokémon, intenta de nuevo.');

      await reply('₍ᐢ..ᐢ₎ _Un Pokémon salvaje se acerca..._');

      const silhouette = await makeSilhouette(mon.sprite);
      const caption = card('POKÉMON SALVAJE', [
        'Estado: *Apareció un Pokémon salvaje*',
        'Comando: *.pokeball <nombre>*',
        `Tiempo límite: *${SPAWN_TIMEOUT_MS / 1000}s*`
      ]);
      const sent = await sock.sendMessage(remoteJid, {
        image: silhouette,
        caption
      }, { quoted: msg });

      cooldowns.set(remoteJid, Date.now());
      const timer = setTimeout(async () => {
        if (activeSpawns.get(remoteJid)?.mon.id === mon.id) {
          activeSpawns.delete(remoteJid);
          try {
            await sock.sendMessage(remoteJid, {
              text: `El ${mon.nameEs || mon.nameEn} salvaje se escapó.`
            });
          } catch {}
        }
      }, SPAWN_TIMEOUT_MS);

      activeSpawns.set(remoteJid, { mon, msgId: sent.key.id, timer });
    }
  },
  {
    command: ['pokeball', 'atrapar'],
    description: 'Intenta atrapar al Pokémon salvaje activo. Uso: .pokeball pikachu',
    async execute({ sock, msg, remoteJid, senderRaw, args, reply }) {
      const spawn = activeSpawns.get(remoteJid);
      if (!spawn) return reply('No hay ningún Pokémon salvaje activo. Usa *.pokespawn* primero.');

      const guess = args?.join(' ');
      if (!guess) return reply('Escribe tu intento. Ej: *.pokeball pikachu*');

      if (!matchesGuess(spawn.mon, guess)) {
        return reply('No es ese. ¡Sigue intentando!');
      }

      clearTimeout(spawn.timer);
      activeSpawns.delete(remoteJid);
      addToPokedex(senderRaw, spawn.mon);

      const caption = card('POKÉMON ATRAPADO', [
        `Atrapado: *${spawn.mon.nameEs || spawn.mon.nameEn}*`,
        `Número: *#${spawn.mon.id}*`,
        `Comando: *.pokedex*`
      ]);

      await sock.sendMessage(remoteJid, { image: { url: spawn.mon.sprite }, caption }, { quoted: msg });
    }
  },
  {
    command: ['pokedex'],
    description: 'Muestra tu colección de Pokémon atrapados. Uso: .pokedex [@usuario]',
    async execute({ msg, senderRaw, getTarget, reply }) {
      const target = (await getTarget?.()) || senderRaw;
      const list = getPokedex(target);

      if (list.length === 0) {
        return reply(target === senderRaw
          ? 'Tu pokédex está vacía. Usa *.pokespawn* y *.pokeball* para empezar a atrapar.'
          : 'Esa persona no ha atrapado ningún Pokémon todavía.');
      }

      const lines = list
        .sort((a, b) => a.id - b.id)
        .map(p => `#${p.id} ${p.nameEs || p.nameEn}`);

      const who = target === senderRaw ? 'Tu' : 'Su';
      reply(card(`${who.toUpperCase()} POKÉDEX (${list.length})`, lines));
    }
  }
];

