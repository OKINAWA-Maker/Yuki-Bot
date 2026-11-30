import Jimp from 'jimp';
import db from '#db';

// ===== Ajustes del juego =====
const WIN_FIRST = 200;      // premio si acierta al 1er intento
const WIN_SECOND = 100;     // premio si acierta al 2do intento
const LOSS = 300;           // lo que debe si falla los dos intentos
const TRIES = 2;            // intentos por persona
const MAX_PLAYERS = 3;      // solo 3 personas pueden adivinar por ronda
const TIME_LIMIT = 60 * 1000;
const START_COOLDOWN = 20 * 1000;

const G = globalThis;
const games = (G.__regaloGames ||= new Map());
const seen = (G.__regaloSeen ||= new Set());
const starting = new Set();
const lastStart = new Map();

// ===== Dibujo de regalos (sin APIs externas, solo Jimp) =====
const SIZE = 400;
const RGB = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const R = (x, y, w, h, c, d) => ({ t: 'r', x, y, w, h, c, d });
const C = (x, y, r, c, d) => ({ t: 'c', x, y, r, c, d });
const P = (pts, c, d) => ({ t: 'p', pts, c, d });
const star = (cx, cy, big, small) => Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5;
  const rad = i % 2 ? small : big;
  return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
});
const arc = (cx, cy, rad, a0, a1, brush, c, steps = 40, d) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / steps;
    return C(cx + rad * Math.cos(a), cy + rad * Math.sin(a), brush, c, d);
  });

const GIFTS = [
  { name: 'Regalo envuelto', color: 'Rojo', hint: 'Se deja bajo el árbol y se abre en Nochebuena.', shapes: [
    R(80, 190, 240, 160, '#d32f2f'), R(65, 160, 270, 45, '#b71c1c'), R(185, 160, 30, 190, '#ffd54f'),
    C(160, 135, 28, '#ffd54f'), C(240, 135, 28, '#ffd54f'), C(200, 148, 16, '#f9a825') ] },
  { name: 'Gorro de Santa', color: 'Rojo', hint: 'Lo usa quien reparte juguetes en trineo.', shapes: [
    P([[90, 300], [310, 300], [260, 110]], '#d32f2f'), C(262, 95, 32, '#fafafa'), R(70, 285, 260, 55, '#fafafa') ] },
  { name: 'Árbol de Navidad', color: 'Verde', hint: 'Se decora con luces y esferas.', shapes: [
    P([[200, 40], [120, 150], [280, 150]], '#2e7d32'), P([[200, 100], [100, 240], [300, 240]], '#2e7d32'),
    P([[200, 170], [80, 320], [320, 320]], '#2e7d32'), R(180, 320, 40, 50, '#6d4c41'),
    P(star(200, 32, 22, 10), '#ffd54f'),
    C(160, 230, 9, '#d32f2f', true), C(240, 290, 9, '#1565c0', true), C(200, 200, 9, '#ffd54f', true), C(150, 300, 9, '#ffd54f', true) ] },
  { name: 'Muñeco de nieve', color: 'Blanco', hint: 'Tiene nariz de zanahoria.', shapes: [
    C(200, 300, 78, '#ffffff'), C(200, 202, 56, '#ffffff'), C(200, 115, 42, '#ffffff'),
    R(150, 78, 100, 10, '#37474f'), R(168, 36, 64, 46, '#37474f'),
    C(185, 108, 5, '#212121', true), C(215, 108, 5, '#212121', true), P([[200, 114], [200, 126], [236, 121]], '#ef6c00', true),
    C(200, 190, 6, '#212121', true), C(200, 212, 6, '#212121', true), C(200, 234, 6, '#212121', true) ] },
  { name: 'Calcetín navideño', color: 'Rojo', hint: 'Se cuelga en la chimenea esperando regalos.', shapes: [
    R(130, 70, 95, 170, '#d32f2f'), R(130, 195, 175, 85, '#d32f2f'), C(305, 238, 42, '#d32f2f'),
    R(120, 50, 115, 45, '#fafafa'), C(170, 255, 16, '#ffd54f', true) ] },
  { name: 'Bastón de caramelo', color: 'Rojo', hint: 'Dulce de rayas rojas y blancas.', shapes: [
    R(177, 120, 36, 240, '#d32f2f'), ...arc(255, 120, 60, Math.PI, 2 * Math.PI, 18, '#d32f2f'),
    ...[0, 1, 2, 3, 4].map((k) => R(177, 145 + k * 42, 36, 16, '#fafafa', true)) ] },
  { name: 'Campana', color: 'Dorado', hint: 'Suena en el trineo: jingle bells.', shapes: [
    C(200, 75, 18, '#f9a825'), C(200, 170, 78, '#ffca28'), R(122, 170, 156, 85, '#ffca28'),
    R(100, 245, 200, 40, '#ffca28'), C(200, 305, 26, '#f9a825'), R(150, 130, 12, 110, '#fff59d', true) ] },
  { name: 'Estrella', color: 'Amarillo', hint: 'Va en la punta del árbol.', shapes: [
    P(star(200, 205, 160, 70), '#ffd54f'), C(200, 205, 34, '#ffca28', true) ] },
  { name: 'Corona navideña', color: 'Verde', hint: 'Se cuelga en la puerta para recibir a los invitados.', shapes: [
    ...arc(200, 200, 115, 0, 2 * Math.PI, 26, '#2e7d32', 72),
    C(175, 322, 24, '#d32f2f'), C(225, 322, 24, '#d32f2f'), C(200, 320, 14, '#b71c1c'),
    C(110, 160, 9, '#d32f2f', true), C(290, 230, 9, '#d32f2f', true), C(160, 95, 9, '#d32f2f', true) ] },
  { name: 'Muñeco de jengibre', color: 'Marrón', hint: 'Galleta con forma de persona.', shapes: [
    C(200, 95, 52, '#a1662f'), R(140, 140, 120, 135, '#a1662f'), R(70, 150, 260, 45, '#a1662f'),
    R(140, 260, 52, 100, '#a1662f'), R(208, 260, 52, 100, '#a1662f'), C(70, 172, 22, '#a1662f'), C(330, 172, 22, '#a1662f'),
    C(180, 90, 6, '#ffffff', true), C(220, 90, 6, '#ffffff', true),
    C(200, 190, 8, '#d32f2f', true), C(200, 225, 8, '#2e7d32', true),
    ...arc(200, 100, 25, 0.2 * Math.PI, 0.8 * Math.PI, 3, '#ffffff', 12, true) ] },
];

function paint(data, x, y, rgb) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const i = (y * SIZE + x) * 4;
  data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255;
}
function fillRect(data, x, y, w, h, rgb) {
  for (let j = Math.floor(y); j < Math.ceil(y + h); j++) for (let i = Math.floor(x); i < Math.ceil(x + w); i++) paint(data, i, j, rgb);
}
function fillCircle(data, cx, cy, r, rgb) {
  const r2 = r * r;
  for (let j = Math.floor(cy - r); j <= Math.ceil(cy + r); j++) {
    for (let i = Math.floor(cx - r); i <= Math.ceil(cx + r); i++) {
      const dx = i - cx, dy = j - cy;
      if (dx * dx + dy * dy <= r2) paint(data, i, j, rgb);
    }
  }
}
function inPoly(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function fillPoly(data, pts, rgb) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  for (let j = Math.floor(Math.min(...ys)); j <= Math.ceil(Math.max(...ys)); j++) {
    for (let i = Math.floor(Math.min(...xs)); i <= Math.ceil(Math.max(...xs)); i++) {
      if (inPoly(pts, i + 0.5, j + 0.5)) paint(data, i, j, rgb);
    }
  }
}
function frame(data, off, thick, rgb) {
  fillRect(data, off, off, SIZE - off * 2, thick, rgb);
  fillRect(data, off, SIZE - off - thick, SIZE - off * 2, thick, rgb);
  fillRect(data, off, off, thick, SIZE - off * 2, rgb);
  fillRect(data, SIZE - off - thick, off, thick, SIZE - off * 2, rgb);
}

// reveal=false → silueta negra | reveal=true → regalo a color
async function renderGift(g, reveal) {
  const img = new Jimp(SIZE, SIZE, reveal ? 0xd6ecffff : 0xf5f5f5ff);
  const data = img.bitmap.data;
  const snow = RGB(reveal ? '#ffffff' : '#e3e8ee');
  for (let k = 0; k < 45; k++) fillCircle(data, Math.random() * SIZE, Math.random() * SIZE, 2 + Math.random() * 2.5, snow);
  const black = [0, 0, 0];
  for (const s of g.shapes) {
    if (!reveal && s.d) continue;
    const rgb = reveal ? RGB(s.c) : black;
    if (s.t === 'r') fillRect(data, s.x, s.y, s.w, s.h, rgb);
    else if (s.t === 'c') fillCircle(data, s.x, s.y, s.r, rgb);
    else fillPoly(data, s.pts, rgb);
  }
  frame(data, 0, 10, RGB('#c62828'));
  frame(data, 10, 4, RGB('#2e7d32'));
  return img.quality(85).getBufferAsync(Jimp.MIME_JPEG);
}

// ===== Lógica del juego (igual que pkmadivina) =====
const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];

function pickDistractors(g) {
  return GIFTS.filter((x) => x !== g).sort(() => Math.random() - 0.5).slice(0, 2).map((x) => x.name);
}

const INTRO = `> Responde *citando este mensaje* con solo el número (*1*, *2* o *3*).\n> Solo pueden jugar *${MAX_PLAYERS} personas* por ronda y cada una tiene *${TRIES} intentos*. Tienes *${TIME_LIMIT / 1000} segundos*.\n> Si fallas los dos intentos te quedas *debiendo ¥${LOSS}*.`;

function questionText(game) {
  const g = game.g;
  return `🎄 *Pistas:*\n> ₊·✤ Color » *${g.color}*\n> ₊·ღ ${g.hint}\n\n*¿Qué regalo es?*\n${game.options.map((n, i) => `> ${i + 1} » *${n}*`).join('\n')}`;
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

async function finish(game, result) {
  await editQuestion(game, [...game.log, result].join('\n'));
  try {
    const buf = await renderGift(game.g, true);
    await game.sock.sendMessage(game.chat, { image: buf, caption: `🎁 *¡Era ${game.g.name}!*\n\n${result}` });
  } catch {
    await game.sock.sendMessage(game.chat, { text: `🎁 Era *${game.g.name}*.\n\n${result}` }).catch(() => {});
  }
}

async function handleAnswer({ sock, chat, sender, choice, say }) {
  const game = games.get(chat);
  if (!game) return false;
  const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
  const currency = db.getSettings(botId)?.currency || 'coins';
  if (!game.players.has(sender) && game.players.size >= MAX_PLAYERS) {
    await say(`ꕥ *${nameOf(sender)}*, ya hay *${MAX_PLAYERS}* personas jugando esta ronda. Espera la siguiente.`);
    return true;
  }
  const player = game.players.get(sender) || { tries: 0 };
  if (player.tries >= TRIES) {
    await say(`ꕥ *${nameOf(sender)}*, ya usaste tus *${TRIES}* intentos en esta ronda.`);
    return true;
  }
  const cu = db.getChatUser(chat, sender) || {};
  const coins = cu.coins || 0;
  player.tries++;
  game.players.set(sender, player);
  if (Number(choice) === game.correct) {
    clearTimeout(game.timer);
    games.delete(chat);
    const reward = player.tries === 1 ? WIN_FIRST : WIN_SECOND;
    db.setChatUser(chat, sender, 'coins', coins + reward);
    await finish(game, `✅ *¡${nameOf(sender)} lo adivinó!*\n⛁ Premio » *¥${reward.toLocaleString()} ${currency}*`);
    return true;
  }
  if (player.tries < TRIES) {
    game.log.push(`❌ *${nameOf(sender)}* falló. Le queda *1* intento.`);
  } else {
    const after = coins - LOSS; // puede quedar en negativo = deuda
    db.setChatUser(chat, sender, 'coins', after);
    game.log.push(`❌ *${nameOf(sender)}* falló los dos y perdió *¥${LOSS.toLocaleString()} ${currency}*.` + (after < 0 ? ` Ahora debe *¥${Math.abs(after).toLocaleString()}*.` : ''));
  }
  const everyoneOut = game.players.size >= MAX_PLAYERS && [...game.players.values()].every((p) => p.tries >= TRIES);
  if (everyoneOut) {
    clearTimeout(game.timer);
    games.delete(chat);
    await finish(game, '🎅 *Nadie lo adivinó.*');
    return true;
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
      console.error('Error regalo:', e.message);
    }
  }
}
G.__regaloHandler = onUpsert;

export default {
  command: ['regalo', 'adivinaregalo', 'navidad'],
  category: 'navidad',
  description: 'Adivina qué regalo navideño es por su silueta.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    const chat = msg.chat;
    try {
      if (!msg.isGroup) return msg.reply('ꕥ Este comando solo funciona en grupos.');
      const settings = db.getChat(chat);
      if (settings.adminonly || !settings.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      if (!sock.__regaloListener) {
        sock.ev.on('messages.upsert', (u) => G.__regaloHandler?.(u, sock));
        sock.__regaloListener = true;
      }
      if (/^[123]$/.test(args[0] || '')) {
        if (!games.has(chat)) return msg.reply(`ꕥ No hay ninguna partida activa. Empieza una con *${usedPrefix + command}*.`);
        await handleAnswer({ sock, chat, sender: msg.sender, choice: args[0], say: (t) => msg.reply(t) });
        return;
      }
      if (games.has(chat) || starting.has(chat)) {
        return msg.reply('ꕥ Ya hay una partida activa en este grupo. Responde citando el mensaje del bot con *1*, *2* o *3*.');
      }
      const cdLeft = (lastStart.get(chat) || 0) + START_COOLDOWN - Date.now();
      if (cdLeft > 0) return msg.reply(`ꕥ Espera *${Math.ceil(cdLeft / 1000)}s* para empezar otra partida.`);
      starting.add(chat);
      const g = GIFTS[Math.floor(Math.random() * GIFTS.length)];
      const buf = await renderGift(g, false);
      const options = [g.name, ...pickDistractors(g)];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      const game = { g, options, correct: options.indexOf(g.name) + 1, ids: [], textKey: null, sock, chat, players: new Map(), log: [], timer: null };
      const sentImg = await sock.sendMessage(chat, { image: buf, caption: '🎄 ㅤ 🎅 ㅤ *¿Qué regalo es este?* ㅤ 🎁 ㅤ ❄️' }, { quoted: msg });
      const sentTxt = await sock.sendMessage(chat, { text: render(game) });
      game.ids = [sentImg?.key?.id, sentTxt?.key?.id].filter(Boolean);
      game.textKey = sentTxt?.key || null;
      lastStart.set(chat, Date.now());
      games.set(chat, game);
      game.timer = setTimeout(async () => {
        if (games.get(chat) !== game) return;
        games.delete(chat);
        await finish(game, `⏰ *Se acabó el tiempo.*`);
      }, TIME_LIMIT);
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    } finally {
      starting.delete(chat);
    }
  },
};
