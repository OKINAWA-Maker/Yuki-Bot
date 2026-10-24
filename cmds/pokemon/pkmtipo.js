import { getUserData, getPokemon, norm, senderOf, isEnabled, offText } from '../../lib/pokemon.js';

// [español sin acentos, inglés, nombre para mostrar]
const TIPOS = [
  ['normal', 'normal', 'Normal'], ['fuego', 'fire', 'Fuego'], ['agua', 'water', 'Agua'], ['planta', 'grass', 'Planta'],
  ['electrico', 'electric', 'Eléctrico'], ['hielo', 'ice', 'Hielo'], ['lucha', 'fighting', 'Lucha'], ['veneno', 'poison', 'Veneno'],
  ['tierra', 'ground', 'Tierra'], ['volador', 'flying', 'Volador'], ['psiquico', 'psychic', 'Psíquico'], ['bicho', 'bug', 'Bicho'],
  ['roca', 'rock', 'Roca'], ['fantasma', 'ghost', 'Fantasma'], ['dragon', 'dragon', 'Dragón'], ['siniestro', 'dark', 'Siniestro'],
  ['acero', 'steel', 'Acero'], ['hada', 'fairy', 'Hada'],
];
const MAX_LINEAS = 40;

async function tiposDe(ids) {
  const mapa = new Map();
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < ids.length) {
      const id = ids[i++];
      try {
        const p = await getPokemon(id);
        mapa.set(id, (p?.types || []).map((t) => norm(typeof t === 'string' ? t : t?.type?.name || t?.name || '')));
      } catch {
        mapa.set(id, []);
      }
    }
  }));
  return mapa;
}

export default {
  command: ['pkmtipo', 'poketipo'],
  category: 'pokemon',
  description: 'Ver tus Pokémon de un tipo (fuego, agua, planta, etc.).',
  usage: '<tipo>',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    try {
      if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const lista = TIPOS.map((t) => t[2]).join(', ');
      const pedido = norm(args.find((a) => !a.startsWith('@')) || '');
      const tipo = TIPOS.find((t) => t[0] === pedido || t[1] === pedido);
      if (!tipo) {
        return msg.reply(`❀ Escribe el tipo que quieres ver.\n> Ejemplo » *${usedPrefix + command} fuego*\n\n> Tipos » ${lista}`);
      }

      const objetivo = msg.mentionedJid?.[0] || msg.quoted?.sender || senderOf(msg);
      const user = getUserData(objetivo);
      if (!user.pokemon.length) return msg.reply('ꕥ No hay Pokémon para mostrar todavía.');

      const ids = [...new Set(user.pokemon.map((x) => x.id))];
      if (ids.length > 25) await msg.reply('✿ Buscando los Pokémon, un momento...');
      const mapa = await tiposDe(ids);

      const buscados = new Set([tipo[0], tipo[1]]);
      const mios = user.pokemon
        .filter((x) => (mapa.get(x.id) || []).some((t) => buscados.has(t)))
        .sort((a, b) => (b.level || 1) - (a.level || 1) || String(a.name).localeCompare(String(b.name)));

      if (!mios.length) return msg.reply(`ꕥ No hay Pokémon de tipo *${tipo[2]}* en esta colección.`);

      const lineas = mios.slice(0, MAX_LINEAS).map((x) =>
        `> ₊·✿ ${x.fav ? '⭐ ' : ''}${x.shiny ? '✨ ' : ''}${x.nick || x.name} » Nv *${x.level || 1}*`);
      if (mios.length > MAX_LINEAS) lineas.push(`> ₊·❀ ...y *${mios.length - MAX_LINEAS}* más`);

      const de = objetivo === senderOf(msg) ? '' : `\n> De » @${objetivo.split('@')[0]}`;
      await sock.sendMessage(msg.chat, {
        text: `⿻ ㅤ ✿ ㅤ *Pokémon tipo ${tipo[2]}* ㅤ 性${de}\n> Total » *${mios.length}* de *${user.pokemon.length}*\n\n${lineas.join('\n')}`,
        mentions: objetivo === senderOf(msg) ? [] : [objetivo]
      }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  }
};
