import db from '#db';
import { getUserData, save, findOwned, getPokemon, imageOf, norm, isEnabled, offText } from '../../lib/pokemon.js';
import { pendingBattles, cleanBattles, BATTLE_COOLDOWN, effectiveness, battleStats, fight, explain, hpBar } from '../../lib/pokebattle.js';

const EXPIRE = 2 * 60 * 1000;
const REWARD_BASE = 300;
const REWARD_PER_LEVEL = 25;
const STEP_DELAY = 3000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];
const waitOf = (u) => Math.max(0, (u.lastBattle || 0) + BATTLE_COOLDOWN - Date.now());
const fmt = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}m ${s % 60}s`;
};

async function runBattle(msg, sock, aId, aPoke, bId, bPoke) {
  const pa = await getPokemon(aPoke.id);
  const pb = await getPokemon(bPoke.id);
  const nameA = nameOf(aId);
  const nameB = nameOf(bId);
  const mk = (owner, ownerName, poke, p) => ({ owner, ownerName, uid: poke.uid, name: poke.nick || p.name, level: poke.level, shiny: poke.shiny, types: p.types, stats: battleStats(p, poke.level), base: p });
  const A = mk(aId, nameA, aPoke, pa);
  const B = mk(bId, nameB, bPoke, pb);
  const same = A.name === B.name;
  A.label = same ? `${A.name} de ${nameA}` : A.name;
  B.label = same ? `${B.name} de ${nameB}` : B.name;
  A.mult = await effectiveness(A.types, B.types);
  B.mult = await effectiveness(B.types, A.types);

  getUserData(aId).lastBattle = Date.now();
  getUserData(bId).lastBattle = Date.now();
  save();

  const star = (f) => (f.shiny ? ' ✨' : '');
  const head = `⿻ ㅤ ✿ ㅤ *¡Combate Pokémon!* ㅤ 性\n\n> ₊·✿ *${nameA}* » ${A.name}${star(A)} (nv. ${A.level}) · ${A.types.join('/')}\n> ₊·✿ *${nameB}* » ${B.name}${star(B)} (nv. ${B.level}) · ${B.types.join('/')}\n\n`;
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

  const { winner, loser } = res;
  const reward = REWARD_BASE + loser.level * REWARD_PER_LEVEL;
  const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
  const currency = db.getSettings(botId)?.currency || 'coins';
  const cu = db.getChatUser(msg.chat, winner.owner) || {};
  db.setChatUser(msg.chat, winner.owner, 'coins', (cu.coins || 0) + reward);
  const wp = getUserData(winner.owner).pokemon.find((x) => x.uid === winner.uid);
  let newLevel = null;
  if (wp && wp.level < 100) {
    wp.level++;
    newLevel = wp.level;
  }
  save();
  const wu = getUserData(winner.owner);
  const lu0 = getUserData(loser.owner);
  wu.wins = (wu.wins || 0) + 1;
  lu0.losses = (lu0.losses || 0) + 1;
  save();
  const lp = getUserData(loser.owner).pokemon.find((x) => x.uid === loser.uid);
  let taken = false;
  if (lp && !lp.fav) {
    const lu = getUserData(loser.owner);
    lu.pokemon.splice(lu.pokemon.indexOf(lp), 1);
    getUserData(winner.owner).pokemon.push(lp);
    taken = true;
    save();
  }
  const kept = !!(lp && lp.fav);
  const why = explain(winner, loser, res).map((x) => `> ₊·✿ ${x}`).join('\n');
  const caption = `🏆 *¡${winner.label} ganó el combate!*\nEntrenador » *${winner.ownerName}*\n\n❀ *¿Por qué ganó?*\n${why}\n\n⛁ Premio » *¥${reward.toLocaleString()} ${currency}*${kept ? `\n⭐ *${loser.name}* es favorito de *${loser.ownerName}* y se queda con su dueño.` : ''}${taken ? `\n❀ *${winner.ownerName}* se llevó a *${loser.name}* (nv. ${loser.level}) de *${loser.ownerName}*.` : ''}${newLevel ? `\n> ${winner.name} subió al nivel *${newLevel}*` : ''}`;
  await sock.sendMessage(msg.chat, { image: { url: imageOf(winner.base, winner.shiny) }, caption }, { quoted: msg });
}

export default {
  command: ['pkmbattle', 'pokebattle', 'pkmduelo'],
  category: 'pokemon',
  description: 'Retar a otro usuario a un combate Pokémon.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    try {
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      cleanBattles();
      const me = msg.sender;
      const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || null;
      const text = args.filter((a) => !a.startsWith('@')).join(' ').trim();

      if (['cancelar', 'rechazar'].includes(norm(text))) {
        const inc = pendingBattles.get(me);
        if (inc) {
          pendingBattles.delete(me);
          return msg.reply(`❀ Rechazaste el reto de *${nameOf(inc.from)}*.`);
        }
        for (const [k, v] of pendingBattles) {
          if (v.from === me) {
            pendingBattles.delete(k);
            return msg.reply(`❀ Cancelaste tu reto.`);
          }
        }
        return msg.reply(`ꕥ No tienes ningún reto pendiente.`);
      }

      const incoming = pendingBattles.get(me);
      if (incoming && (!targetId || targetId === incoming.from)) {
        if (!text) {
          return msg.reply(`❀ *${nameOf(incoming.from)}* te retó a un combate. Escribe el Pokémon con el que pelearás.\n⚠ El que pierda entrega su Pokémon al ganador.\n> Ejemplo » *${usedPrefix + command} eevee*\n> Para rechazar » *${usedPrefix + command} cancelar*`);
        }
        const mine = findOwned(getUserData(me), text);
        if (!mine) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${text}*.`);
        const wMe = waitOf(getUserData(me));
        if (wMe > 0) return msg.reply(`ꕥ Debes esperar *${fmt(wMe)}* para volver a pelear.`);
        const challenger = getUserData(incoming.from);
        const theirs = challenger.pokemon.find((x) => x.uid === incoming.uid);
        pendingBattles.delete(me);
        if (!theirs) return msg.reply(`ꕥ El reto ya no es válido: el Pokémon de *${nameOf(incoming.from)}* ya no está disponible.`);
        if (waitOf(challenger) > 0) return msg.reply(`ꕥ *${nameOf(incoming.from)}* acaba de pelear y debe esperar un poco. Pídele que te rete de nuevo.`);
        return await runBattle(msg, sock, incoming.from, theirs, me, mine);
      }

      if (!targetId) {
        return msg.reply(`❀ Cita o menciona a quien quieres retar y escribe tu Pokémon.\n> Ejemplo » *${usedPrefix + command} pikachu*`);
      }
      if (targetId === me) return msg.reply(`ꕥ No puedes retarte a ti mismo.`);
      if (!text) return msg.reply(`❀ Escribe el nombre de tu Pokémon.\n> Ejemplo » *${usedPrefix + command} pikachu*`);
      const w = waitOf(getUserData(me));
      if (w > 0) return msg.reply(`ꕥ Debes esperar *${fmt(w)}* para volver a pelear.`);
      if ([...pendingBattles.values()].some((b) => b.from === me)) {
        return msg.reply(`ꕥ Ya tienes un reto pendiente. Espera a que respondan o cancélalo con *${usedPrefix + command} cancelar*.`);
      }
      if (pendingBattles.has(targetId)) return msg.reply(`ꕥ Esa persona ya tiene un reto pendiente. Intenta de nuevo en un momento.`);
      const mine = findOwned(getUserData(me), text);
      if (!mine) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${text}*.`);
      if (!getUserData(targetId).pokemon.length) return msg.reply(`ꕥ Esa persona todavía no tiene Pokémon.`);
      pendingBattles.set(targetId, { from: me, uid: mine.uid, expires: Date.now() + EXPIRE });
      await sock.reply(msg.chat, `❀ *${nameOf(me)}* reta a @${targetId.split('@')[0]} a un combate con su *${mine.name}* (nv. ${mine.level}).\nⴵ Expira en » *2 minutos*\n⚠ El que pierda entrega su Pokémon al ganador.\n> Para aceptar escribe *${usedPrefix + command} <tu pokemon>*\n> Para rechazar escribe *${usedPrefix + command} cancelar*`, msg, { mentions: [targetId] });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
