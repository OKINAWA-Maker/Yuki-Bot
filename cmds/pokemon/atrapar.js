import { navidadCard } from '../../lib/navidadImg.js';
import { getUserData, getPokemon, save, card, imageOf, senderOf, isEnabled, offText } from '../../lib/pokemon.js';

const VIP_PASS = 4 * 60 * 1000;
const REINTENTO = 20 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default {
  command: ['atrapar', 'catch'],
  category: 'pokemon',
  description: 'Lanza una Poké Ball al Pokémon salvaje que apareció.',
  run: async ({ msg, sock, usedPrefix, command }) => {
    let w = null;
    try {
      if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const userId = senderOf(msg);
      const user = getUserData(userId);
      w = user.wild;
      if (!w) return msg.reply(`ꕥ No tienes ningún Pokémon salvaje cerca.\n> Usa *${usedPrefix}pokemon* para buscar uno.`);
      if (w.expires <= Date.now()) {
        delete user.wild; save();
        return msg.reply(`ꕥ *${w.name}* huyó...\n> Usa *${usedPrefix}pokemon* para buscar otro.`);
      }
      const left = (w.nextTry || 0) - Date.now();
      if (left > 0) return msg.reply(`ꕥ Espera *${Math.ceil(left / 1000)}s* para lanzar otra Poké Ball.`);
      w.nextTry = Date.now() + 15000;

      const sent = await sock.sendMessage(msg.chat, { text: 'ꕥ *Lanzaste una Poké Ball* ◓\n\n> ● ● ●' }, { quoted: msg });
      let canEdit = !!sent?.key;
      const show = async (t) => {
        if (canEdit) {
          try { await sock.sendMessage(msg.chat, { text: t, edit: sent.key }); return; } catch { canEdit = false; }
        }
        await sock.sendMessage(msg.chat, { text: t }, { quoted: msg });
      };
      await sleep(3000);

      if (Math.random() * 100 >= w.prob) {
        w.nextTry = Date.now() + REINTENTO;
        save();
        return await show(`ꕥ *¡Oh no! ${w.name} salió de la Poké Ball*\n> Sigue ahí, inténtalo otra vez en *20 segundos*`);
      }

      const p = await getPokemon(w.id);
      user.pokemon.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: p.id, name: p.name, level: w.level, xp: 0, shiny: w.shiny, at: Date.now() });
      delete user.wild;
      if (w.navidad) user.vipPass = { until: Date.now() + VIP_PASS };
      save();
      await show(`ꕥ *¡Pudiste atrapar a ${w.name}${w.shiny ? ' ✨' : ''} con tu Poké Ball!*`);

      if (w.navidad) await msg.reply(`🎅 *¡Regalo de Navidad!* Ganaste el comando *${usedPrefix}pkmvip* por *4 minutos*.\n> Úsalo ya (ej: *${usedPrefix}pkmvip fuego*) o lo perderás.`);
    } catch (e) {
      if (w) w.nextTry = 0;
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
