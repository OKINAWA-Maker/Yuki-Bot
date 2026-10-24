import Jimp from 'jimp';
import { eventoActivo, tryStartEvento, onEventoMessage } from '../../lib/pkmEvento.js';
import db from '#db';
import { getPokemon, card, imageOf, norm, isEnabled, offText, MAX_ID } from '../../lib/pokemon.js';

const WIN_FIRST = 200;
const WIN_SECOND = 100;
const LOSS = 300;
const TRIES = 2;
const TIME_LIMIT = 60 * 1000;
const START_COOLDOWN = 20 * 1000;

const G = globalThis;
const games = (G.__pkmAdivinaGames ||= new Map());
const seen = (G.__pkmAdivinaSeen ||= new Set());
const starting = new Set();
const lastStart = new Map();

const COLORS = { black: 'Negro', blue: 'Azul', brown: 'Marrón', gray: 'Gris', green: 'Verde', pink: 'Rosa', purple: 'Morado', red: 'Rojo', white: 'Blanco', yellow: 'Amarillo' };
const HABITATS = { cave: 'Cueva', forest: 'Bosque', grassland: 'Pradera', mountain: 'Montaña', rare: 'Raro', 'rough-terrain': 'Terreno difícil', sea: 'Mar', urban: 'Ciudad', 'waters-edge': 'Orilla del agua' };

const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function speciesInfo(p) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${p.id}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`PokeAPI ${res.status}`);
  const s = await res.json();
  const entries = s.flavor_text_entries.filter((e) => e.language.name === 'es');
  let flavor = entries.length ? entries[Math.floor(Math.random() * entries.length)].flavor_text : null;
  if (flavor) {
    flavor = flavor.replace(/[\n\f\r]+/g, ' ').replace(/[_*~`]/g, '');
    for (const n of [p.name, p.enName]) flavor = flavor.replace(new RegExp(escapeRe(n), 'gi'), '???');
  }
  return {
    genus: s.genera.find((g) => g.language.name === 'es')?.genus || null,
    colorEs: COLORS[s.color?.name] || null,
    habitat: HABITATS[s.habitat?.name] || null,
    gen: s.generation?.name ? s.generation.name.split('-')[1].toUpperCase() : null,
    flavor,
  };
}

async function silhouette(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Imagen ${res.status}`);
  const img = await Jimp.read(Buffer.from(await res.arrayBuffer()));
  img.scan(0, 0, img.bitmap.width, img.bitmap.height, function (x, y, idx) {
    this.bitmap.data[idx] = 0;
    this.bitmap.data[idx + 1] = 0;
    this.bitmap.data[idx + 2] = 0;
  });
  const bg = new Jimp(img.bitmap.width, img.bitmap.height, 0xf5f5f5ff);
  bg.composite(img, 0, 0);
  return bg.quality(85).getBufferAsync(Jimp.MIME_JPEG);
}

async function pickDistractors(correct) {
  const used = new Set([norm(correct.name)]);
  const out = [];
  for (let tries = 0; out.length < 2 && tries < 12; tries++) {
    const p = await getPokemon(Math.floor(Math.random() * MAX_ID) + 1);
    if (used.has(norm(p.name))) continue;
    used.add(norm(p.name));
    out.push(p.name);
  }
  if (out.length < 2) throw new Error('No pude armar las opciones');
  return out;
}

const INTRO = `> Cualquiera puede responder *citando este mensaje* con solo el número (*1*, *2* o *3*).\n> Cada persona tiene *${TRIES} intentos* y gana el primero que acierte. Tienes *${TIME_LIMIT / 1000} segundos*.\n> Si fallas los dos intentos pierdes *¥${LOSS}*.`;

function questionText(game) {
  const c = game.clues;
  let t = `❀ *Pistas:*\n> ₊·✿ Tipo » *${game.p.types.join(' / ')}*`;
  if (c.genus) t += `\n> ₊·❀ Categoría » *${c.genus}*`;
  if (c.colorEs) t += `\n> ₊·✤ Color » *${c.colorEs}*`;
  if (c.gen) t += `\n> ₊·✽ Generación » *${c.gen}*`;
  if (c.habitat) t += `\n> ₊·♡ Hábitat » *${c.habitat}*`;
  if (c.flavor) t += `\n> ₊·ღ Descripción » _${c.flavor}_`;
  t += `\n\n*¿Cuál es?*\n${game.options.map((n, i) => `> ${i + 1} » *${n}*`).join('\n')}`;
  return t;
}

function render(game) {
  return questionText(game) + (game.log.length ? '\n\n' + game.log.join('\n') : '') + '\n\n' + INTRO;
}

async function editQuestion(game, text) {
  try {
    if (!game.textKey) throw new Error('sin clave');
    await game.sock.sendMessage(game.chat, { text, edit: game.textKey });
  } catch {
    try { await game.sock.sendMessage(game.chat, { text }); } catch {}
  }
}

async function handleAnswer({ sock, chat, sender, choice, say }) {
  const game = games.get(chat);
  if (!game) return false;
  const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
  const currency = db.getSettings(botId)?.currency || 'coins';
  const player = game.players.get(sender) || { tries: 0 };
  if (player.tries >= TRIES) {
    await say(`ꕥ *${nameOf(sender)}*, ya usaste tus *${TRIES}* intentos en esta ronda.`);
    return true;
  }
  const cu = db.getChatUser(chat, sender) || {};
  const coins = cu.coins || 0;
  if (coins < LOSS) {
    await say(`ꕥ *${nameOf(sender)}*, necesitas al menos *¥${LOSS.toLocaleString()} ${currency}* para participar.`);
    return true;
  }
  player.tries++;
  game.players.set(sender, player);
  if (Number(choice) === game.correct) {
    clearTimeout(game.timer);
    games.delete(chat);
    const reward = player.tries === 1 ? WIN_FIRST : WIN_SECOND;
    db.setChatUser(chat, sender, 'coins', coins + reward);
    const result = `✅ *¡${nameOf(sender)} lo adivinó!* Era *${game.p.name}*.\n⛁ Premio » *¥${reward.toLocaleString()} ${currency}*`;
    await editQuestion(game, [...game.log, result].join('\n'));
    const caption = card(game.p, { title: '¡Era ese Pokémon!' }) + `\n\n${result}`;
    try {
      await sock.sendMessage(chat, { image: { url: imageOf(game.p, false) }, caption });
    } catch {
      await sock.sendMessage(chat, { text: caption });
    }
    return true;
  }
  if (player.tries < TRIES) {
    game.log.push(`❌ *${nameOf(sender)}* falló. Le queda *1* intento.`);
  } else {
    const lost = Math.min(coins, LOSS);
    db.setChatUser(chat, sender, 'coins', coins - lost);
    game.log.push(`❌ *${nameOf(sender)}* falló los dos y perdió *¥${lost.toLocaleString()} ${currency}*.`);
  }
  await editQuestion(game, render(game));
  return true;
}

function unwrap(message) {
  let m = message;
  while (m && (m.ephemeralMessage || m.viewOnceMessage || m.viewOnceMessageV2)) {
    m = (m.ephemeralMessage || m.viewOnceMessage || m.viewOnceMessageV2).message;
  }
  return m;
}

async function onUpsert(upsert, sock) {
  if (upsert?.type && upsert.type !== 'notify') return;
  for (const m of upsert?.messages || []) {
    try {
      if (!m?.message || m.key?.fromMe) continue;
      const chat = m.key.remoteJid;
      if (!chat || !chat.endsWith('@g.us')) continue;
      if (eventoActivo(chat)) { await onEventoMessage(sock, m, chat); continue; }
      if (!games.has(chat)) continue;
      const body = unwrap(m.message);
      const text = String(body?.conversation || body?.extendedTextMessage?.text || '').trim();
      if (!/^[123]$/.test(text)) continue;
      const qid = body?.extendedTextMessage?.contextInfo?.stanzaId;
      const game = games.get(chat);
      if (!qid || !game.ids.includes(qid)) continue;
      if (seen.has(m.key.id)) continue;
      seen.add(m.key.id);
      if (seen.size > 500) seen.delete(seen.values().next().value);
      let jid = String(m.key.participant || '');
      if (jid.endsWith('@lid') && String(m.key.participantAlt || '').endsWith('@s.whatsapp.net')) jid = m.key.participantAlt;
      const sender = jid.replace(/:\d+@/, '@');
      if (!sender) continue;
      await handleAnswer({ sock, chat, sender, choice: text, say: (t) => sock.sendMessage(chat, { text: t }, { quoted: m }) });
    } catch (e) {
      console.error('Error pkmadivina:', e.message);
    }
  }
}
G.__pkmAdivinaHandler = onUpsert;

export default {
  command: ['pkmadivina', 'adivinapoke', 'quienespoke'],
  category: 'pokemon',
  description: 'Adivina qué Pokémon es por su silueta y sus pistas.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    const chat = msg.chat;
    try {
      if (!msg.isGroup) return msg.reply('ꕥ Este comando solo funciona en grupos.');
      if (!isEnabled(chat)) return msg.reply(offText(usedPrefix));
      const settings = db.getChat(chat);
      if (settings.adminonly || !settings.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      if (!sock.__pkmAdivinaListener) {
        sock.ev.on('messages.upsert', (u) => G.__pkmAdivinaHandler?.(u, sock));
        sock.__pkmAdivinaListener = true;
      }
      if (/^[123]$/.test(args[0] || '')) {
        if (!games.has(chat)) return msg.reply(`ꕥ No hay ninguna partida activa. Empieza una con *${usedPrefix + command}*.`);
        await handleAnswer({ sock, chat, sender: msg.sender, choice: args[0], say: (t) => msg.reply(t) });
        return;
      }
      if (eventoActivo(chat)) return msg.reply('ꕥ Hay un *evento* activo. Cita el mensaje del evento para participar.');
      if (games.has(chat) || starting.has(chat)) {
        return msg.reply('ꕥ Ya hay una partida activa en este grupo. Responde citando el mensaje del bot con *1*, *2* o *3*.');
      }
      const cdLeft = (lastStart.get(chat) || 0) + START_COOLDOWN - Date.now();
      if (cdLeft > 0) return msg.reply(`ꕥ Espera *${Math.ceil(cdLeft / 1000)}s* para empezar otra partida.`);
      if (await tryStartEvento({ sock, msg, chat })) return;
      starting.add(chat);
      let p = null;
      for (let i = 0; i < 5 && !p; i++) {
        const cand = await getPokemon(Math.floor(Math.random() * MAX_ID) + 1);
        if (cand.image) p = cand;
      }
      if (!p) throw new Error('No encontré un Pokémon con imagen');
      const [clues, buf, distractors] = await Promise.all([speciesInfo(p), silhouette(p.image), pickDistractors(p)]);
      const options = [p.name, ...distractors];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      const game = { p, clues, options, correct: options.indexOf(p.name) + 1, ids: [], textKey: null, sock, chat, players: new Map(), log: [], timer: null };
      const sentImg = await sock.sendMessage(chat, { image: buf, caption: '⿻ ㅤ ✿ ㅤ *¿Quién es ese Pokémon?* ㅤ 性' }, { quoted: msg });
      const sentTxt = await sock.sendMessage(chat, { text: render(game) });
      game.ids = [sentImg?.key?.id, sentTxt?.key?.id].filter(Boolean);
      game.textKey = sentTxt?.key || null;
      lastStart.set(chat, Date.now());
      games.set(chat, game);
      game.timer = setTimeout(async () => {
        if (games.get(chat) !== game) return;
        games.delete(chat);
        await editQuestion(game, [...game.log, `⏰ *Se acabó el tiempo.* Era *${p.name}*.`].join('\n'));
      }, TIME_LIMIT);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    } finally {
      starting.delete(chat);
    }
  },
};
