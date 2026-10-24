import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import db from '#db';
import { getUserData, save, randomPokemon, card, imageOf, senderOf, isEnabled, offText } from '../../lib/pokemon.js';

const lib = await import('@napi-rs/canvas').catch(() => import('canvas'));
const { createCanvas, loadImage } = lib.createCanvas ? lib : lib.default;

const run = promisify(execFile);
const PRECIO = 1000;
const COOLDOWN_MS = 20 * 60 * 1000;
const N = 8;
const W = 440;
const H = 470;
const R = 190;
const CX = W / 2;
const CY = 262;
const FPS = 15;
const FRAMES_GIRO = 60;
const FRAMES_FINAL = 15;
const VUELTAS = 3;
const COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#d81b60'];

async function cargarImagen(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    return await loadImage(Buffer.from(await res.arrayBuffer()));
  } catch {
    return null;
  }
}

// La rueda se dibuja una sola vez; después solo se gira
function dibujarRueda(items) {
  const n = items.length;
  const seg = (Math.PI * 2) / n;
  const c = createCanvas(R * 2, R * 2);
  const ctx = c.getContext('2d');
  ctx.translate(R, R);
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R - 6, i * seg, (i + 1) * seg);
    ctx.closePath();
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.save();
    ctx.rotate(i * seg + seg / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.fillStyle = '#ffffff';
    ctx.strokeText(items[i].nombre, 40, 0, 88);
    ctx.fillText(items[i].nombre, 40, 0, 88);
    if (items[i].img) ctx.drawImage(items[i].img, R - 58, -22, 44, 44);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, R - 3, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  return c;
}

function dibujarFrame(rueda, rot) {
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2b1055');
  g.addColorStop(1, '#7597de');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ruleta Pokémon', W / 2, 24);

  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(rot);
  ctx.drawImage(rueda, -R, -R);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(CX, CY, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CX, CY, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#e53935';
  ctx.fill();

  // Flecha fija arriba, apuntando a la rueda
  ctx.beginPath();
  ctx.moveTo(CX - 18, CY - R - 14);
  ctx.lineTo(CX + 18, CY - R - 14);
  ctx.lineTo(CX, CY - R + 24);
  ctx.closePath();
  ctx.fillStyle = '#ffeb3b';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#000000';
  ctx.stroke();

  return c.toBuffer('image/png');
}

async function aMp4(frames) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rul-'));
  const out = path.join(dir, 'out.mp4');
  try {
    frames.forEach((f, i) => fs.writeFileSync(path.join(dir, String(i).padStart(3, '0') + '.png'), f));
    await run('ffmpeg', ['-y', '-framerate', String(FPS), '-i', path.join(dir, '%03d.png'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out], { timeout: 90000 });
    return fs.readFileSync(out);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

export default {
  command: ['pkmruleta', 'pokeruleta'],
  category: 'pokemon',
  description: `Gira la ruleta Pokémon por ${PRECIO} coins y gana el Pokémon que caiga en la flecha.`,
  run: async ({ msg, sock, usedPrefix, command }) => {
    const chat = msg.chat;
    try {
      if (!msg.isGroup) return msg.reply('ꕥ Este comando solo funciona en grupos.');
      if (!isEnabled(chat)) return msg.reply(offText(usedPrefix));
      const settings = db.getChat(chat);
      if (settings.adminonly || !settings.economy) {
        return msg.reply(`ꕥ Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}economy on*`);
      }
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const currency = db.getSettings(botId)?.currency || 'coins';
      const user = getUserData(senderOf(msg));

      const left = (user.lastRuleta || 0) + COOLDOWN_MS - Date.now();
      if (left > 0) return msg.reply(`ꕥ Espera *${Math.floor(Math.ceil(left / 1000) / 60)}m ${Math.ceil(left / 1000) % 60}s* para girar la ruleta otra vez.`);

      const coins = db.getChatUser(chat, msg.sender)?.coins || 0;
      if (coins < PRECIO) {
        return msg.reply(`ꕥ Necesitas *¥${PRECIO.toLocaleString()} ${currency}* para girar la ruleta.\n> Tienes *¥${coins.toLocaleString()} ${currency}*.`);
      }

      // Se cobra y se bloquea el cooldown antes de empezar
      db.setChatUser(chat, msg.sender, 'coins', coins - PRECIO);
      user.lastRuleta = Date.now();
      save();

      let items;
      let ganador;
      try {
        const usados = new Set(user.pokemon.map((x) => x.id));
        items = [];
        for (let i = 0; i < N; i++) {
          const p = await randomPokemon(usados);
          if (!p) break;
          usados.add(p.id);
          items.push({ p, nombre: p.name });
        }
        if (items.length < 2) throw new Error('Ya tienes casi todos los Pokémon, no hay suficientes para la ruleta');
        await Promise.all(items.map(async (it) => { it.img = await cargarImagen(it.p.image); }));

        const n = items.length;
        const seg = (Math.PI * 2) / n;
        ganador = Math.floor(Math.random() * n);
        // La flecha está arriba (3π/2): el centro del segmento ganador debe terminar ahí
        const centro = ganador * seg + seg / 2;
        const jitter = (Math.random() - 0.5) * seg * 0.6;
        const rotFinal = Math.PI * 2 * VUELTAS + ((Math.PI * 1.5 - centro) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) + jitter;

        const rueda = dibujarRueda(items);
        const frames = [];
        for (let f = 0; f < FRAMES_GIRO; f++) {
          const t = (f + 1) / FRAMES_GIRO;
          const ease = 1 - Math.pow(1 - t, 3);
          frames.push(dibujarFrame(rueda, rotFinal * ease));
        }
        const ultimo = dibujarFrame(rueda, rotFinal);
        for (let f = 0; f < FRAMES_FINAL; f++) frames.push(ultimo);

        const video = await aMp4(frames);
        await sock.sendMessage(chat, {
          video,
          gifPlayback: true,
          caption: `🎡 *@${msg.sender.split('@')[0]}* gira la ruleta Pokémon...\n> ₊·✿ Costo » *¥${PRECIO.toLocaleString()} ${currency}*`,
          mentions: [msg.sender]
        }, { quoted: msg });
      } catch (e) {
        // Si algo falla antes de dar el premio, se devuelve el dinero
        const ahora = db.getChatUser(chat, msg.sender)?.coins || 0;
        db.setChatUser(chat, msg.sender, 'coins', ahora + PRECIO);
        user.lastRuleta = 0;
        save();
        throw e;
      }

      // Premio: el Pokémon que quedó en la flecha
      const gan = items[ganador].p;
      user.pokemon.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: gan.id, name: gan.name, level: 1, xp: 0, shiny: false, at: Date.now() });
      save();

      await esperar(((FRAMES_GIRO + FRAMES_FINAL) / FPS) * 1000 + 2500);
      const caption = card(gan, { title: '¡Ruleta Pokémon!', shiny: false, level: 1 }) + `\n\n🎡 *@${msg.sender.split('@')[0]}* ganó a *${gan.name}*\n> ₊·✿ Ya tienes *${user.pokemon.length}* Pokémon.`;
      try {
        await sock.sendMessage(chat, { image: { url: imageOf(gan, false) }, caption, mentions: [msg.sender] }, { quoted: msg });
      } catch {
        await sock.sendMessage(chat, { text: caption, mentions: [msg.sender] }, { quoted: msg });
      }
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  }
};
