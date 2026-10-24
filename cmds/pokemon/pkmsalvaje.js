import db from '#db';
import { getUserData, save, findOwned, getPokemon, randomPokemon, imageOf, isEnabled, offText } from '../../lib/pokemon.js';
import { effectiveness, battleStats, fight, explain, hpBar } from '../../lib/pokebattle.js';

const COOLDOWN = 3 * 60 * 1000;
const REWARD_BASE = 150;
const REWARD_PER_LEVEL = 20;
const STEP_DELAY = 3000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}m ${s % 60}s`;
};

export default {
  command: ['pkmsalvaje', 'pokewild'],
  category: 'pokemon',
  description: 'Pelear contra un Pokémon salvaje sin arriesgar nada.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    let user = null;
    try {
      if (!msg.isGroup) return msg.reply('ꕥ Este comando solo funciona en grupos.');
      if (!isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      user = getUserData(msg.sender);
      if (!user.pokemon.length) return msg.reply(`ꕥ Aún no tienes Pokémon. Usa *${usedPrefix}pokemon* para atrapar uno.`);
      const left = (user.lastWild || 0) + COOLDOWN - Date.now();
      if (left > 0) return msg.reply(`ꕥ Debes esperar *${fmt(left)}* para buscar otro Pokémon salvaje.`);
      const name = args.join(' ').trim();
      const poke = name ? findOwned(user, name) : [...user.pokemon].sort((a, b) => b.level - a.level)[0];
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      user.lastWild = Date.now();
      save();

      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      const pa = await getPokemon(poke.id);
      const pb = await randomPokemon();
      const wildLevel = Math.max(1, Math.min(100, poke.level + Math.floor(Math.random() * 6) - 2));
      const mine = poke.nick || pa.name;
      const A = { name: mine, label: mine, level: poke.level, shiny: poke.shiny, types: pa.types, stats: battleStats(pa, poke.level), base: pa };
      const B = { name: pb.name, label: `${pb.name} salvaje`, level: wildLevel, shiny: false, types: pb.types, stats: battleStats(pb, wildLevel), base: pb };
      A.mult = await effectiveness(A.types, B.types);
      B.mult = await effectiveness(B.types, A.types);

      const trainer = db.getUser(msg.sender)?.name?.trim() || msg.sender.split('@')[0];
      const head = `⿻ ㅤ ✿ ㅤ *¡Pokémon salvaje!* ㅤ 性\n\n> ₊·✿ *${trainer}* » ${A.label}${A.shiny ? ' ✨' : ''} (nv. ${A.level}) · ${A.types.join('/')}\n> ₊·❀ *Salvaje* » ${pb.name} (nv. ${wildLevel}) · ${pb.types.join('/')}\n\n`;
      const sent = await sock.sendMessage(msg.chat, { text: head + '¡Comienza la pelea!' }, { quoted: msg });
      let canEdit = !!sent?.key;
      const show = async (t) => {
        if (!canEdit) return;
        try { await sock.sendMessage(msg.chat, { text: t, edit: sent.key }); } catch { canEdit = false; }
      };

      const res = fight(A, B);
      let body = head;
      for (const r of res.rounds) {
        await sleep(STEP_DELAY);
        body += `*Ronda ${r.n}*\n${r.lines.join('\n')}\n❀ ${A.label} ${hpBar(r.hpA, A.stats.hp)} ${r.hpA}/${A.stats.hp}\n❀ ${B.label} ${hpBar(r.hpB, B.stats.hp)} ${r.hpB}/${B.stats.hp}\n\n`;
        await show(body.trim());
      }
      await sleep(STEP_DELAY);
      body += '🏁 *¡Fin del combate!*';
      await show(body);
      if (!canEdit) await sock.sendMessage(msg.chat, { text: body }, { quoted: msg });

      const winner = res.winner;
      const why = explain(winner, res.loser, res).map((x) => `> ₊·✿ ${x}`).join('\n');
      let caption;
      if (winner === A) {
        const reward = REWARD_BASE + wildLevel * REWARD_PER_LEVEL;
        const cu = db.getChatUser(msg.chat, msg.sender) || {};
        db.setChatUser(msg.chat, msg.sender, 'coins', (cu.coins || 0) + reward);
        const wp = user.pokemon.find((x) => x.uid === poke.uid);
        let note = '';
        if (wp && wp.level < 100) {
          if (wildLevel >= wp.level) {
            wp.level++;
            note = `\n> ${A.label} subió al nivel *${wp.level}*`;
          } else {
            note = '\n> Para subir de nivel debes ganarle a un salvaje de tu nivel o más.';
          }
        }
        user.wildWins = (user.wildWins || 0) + 1;
        save();
        caption = `🏆 *¡${A.label} ganó!*\n\n❀ *¿Por qué ganó?*\n${why}\n\n⛁ Premio » *¥${reward.toLocaleString()} ${currency}*${note}`;
      } else {
        caption = `💔 *¡${B.label} ganó!*\n\n❀ *¿Por qué ganó?*\n${why}\n\n> No pierdes nada: *${A.label}* sigue contigo.`;
      }
      await sock.sendMessage(msg.chat, { image: { url: imageOf(winner.base, winner.shiny) }, caption }, { quoted: msg });
    } catch (e) {
      if (user) user.lastWild = 0;
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
