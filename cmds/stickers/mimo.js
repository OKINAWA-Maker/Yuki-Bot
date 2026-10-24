import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import db from '#db';

const lib = await import('@napi-rs/canvas').catch(() => import('canvas'));
const { createCanvas, loadImage } = lib.createCanvas ? lib : lib.default;

const run = promisify(execFile);
const SPR = path.resolve('assets/petpet');
const S = 384;
const REPETIR = 3;
const FPS = 20;
let sprites = null;

async function cargarSprites() {
  if (sprites) return sprites;
  const files = fs.readdirSync(SPR)
    .filter((f) => /^pet\d+\.gif$/.test(f))
    .sort((a, b) => parseInt(a.slice(3)) - parseInt(b.slice(3)));
  if (!files.length) throw new Error('No encontré las imágenes de la mano en assets/petpet');
  sprites = [];
  for (const f of files) sprites.push(await loadImage(path.join(SPR, f)));
  return sprites;
}

function cuadro(avatar, inicial, i, n, hands) {
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffe9f1';
  ctx.fillRect(0, 0, S, S);

  const j = i < n / 2 ? i : n - i;
  const k = 10 / n;
  const w = 0.8 + j * 0.02 * k;
  const h = 0.8 - j * 0.05 * k;
  const x = (1 - w) * 0.5 + 0.1;
  const y = (1 - h) - 0.08;

  if (avatar) {
    ctx.drawImage(avatar, x * S, y * S, w * S, h * S);
  } else {
    const cols = ['#e57373', '#f06292', '#ba68c8', '#7986cb', '#4fc3f7', '#4db6ac', '#81c784', '#ffb74d'];
    ctx.fillStyle = cols[(inicial.charCodeAt(0) || 0) % cols.length];
    ctx.fillRect(x * S, y * S, w * S, h * S);
    ctx.fillStyle = '#ffffff';
    ctx.font = '100px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(inicial, (x + w / 2) * S, (y + h / 2) * S);
  }

  ctx.drawImage(hands[i], 0, 0, S, S);
  return canvas.toBuffer('image/png');
}

async function aMp4(frames) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pet-'));
  const out = path.join(dir, 'out.mp4');
  try {
    let total = 0;
    for (let r = 0; r < REPETIR; r++) {
      for (const f of frames) fs.writeFileSync(path.join(dir, String(total++).padStart(3, '0') + '.png'), f);
    }
    await run('ffmpeg', ['-y', '-framerate', String(FPS), '-i', path.join(dir, '%03d.png'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out], { timeout: 60000 });
    return fs.readFileSync(out);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export const menuEntries = [
  { command: ['mimo', 'mimos'], description: 'Una mano acaricia la foto de perfil de alguien', usage: '<mention>' },
];

export default {
  command: ['mimo', 'petpet', 'mimos'],
  category: 'stickers',
  description: 'Una mano acaricia la foto de perfil de alguien.',
  usage: '<mention>',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const react = (text) => sock.sendMessage(msg.chat, { react: { text, key: msg.key } }).catch(() => {});
    try {
      await react('🕒');
      const who = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
      const nombre = db.getUser(who)?.name?.trim() || who.split('@')[0];
      const inicial = String(nombre).charAt(0).toUpperCase();

      let avatar = null;
      try {
        const url = await sock.profilePictureUrl(who, 'image');
        const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
        avatar = await loadImage(Buffer.from(await res.arrayBuffer()));
      } catch {}

      const hands = await cargarSprites();
      const n = hands.length;
      const frames = [];
      for (let i = 0; i < n; i++) frames.push(cuadro(avatar, inicial, i, n, hands));
      const video = await aMp4(frames);

      const senderNum = msg.sender.split('@')[0];
      const propio = who === msg.sender;
      const caption = propio
        ? `₊·✿ @${senderNum} está acariciando su foto de perfil`
        : `₊·✿ @${senderNum} está acariciando a @${who.split('@')[0]}`;
      await sock.sendMessage(msg.chat, { video, gifPlayback: true, caption, mentions: propio ? [msg.sender] : [msg.sender, who] }, { quoted: msg });
      await react('✅');
    } catch (e) {
      await react('❌');
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  }
};
