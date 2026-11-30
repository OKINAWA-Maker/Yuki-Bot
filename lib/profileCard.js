import { createCanvas, loadImage } from 'canvas';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);
const W = 900, H = 500;

// Dibuja velo oscuro + avatar + nombre (lo que va encima del cover)
async function drawOverlay(ctx, { name, avatarUrl }) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, W, H);

  const avSize = 150, avX = 40, avY = 40;
  const avatarImg = await loadImage(avatarUrl);
  ctx.save();
  ctx.beginPath();
  ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(avatarImg, avX, avY, avSize, avSize);
  ctx.restore();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(name, avX + avSize + 20, avY + avSize / 2 + 12);
}

// Tarjeta estática (cover de imagen)
export async function generateProfileCard({
  name, level, rank, progreso, xp, porcentaje,
  coins, currency, haremCount, haremValue,
  avatarUrl, coverPath
}) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  const bgPath = fs.existsSync(coverPath) ? coverPath : 'assets/default-cover.jpg';
  const coverImg = await loadImage(bgPath);
  ctx.drawImage(coverImg, 0, 0, W, H);

  await drawOverlay(ctx, { name, avatarUrl });

  return canvas.toBuffer('image/png');
}

// Tarjeta animada (cover de video/gif): devuelve un Buffer mp4
export async function generateAnimatedProfileCard({ name, avatarUrl, coverPath }) {
  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const overlayPath = path.join(os.tmpdir(), `card_overlay_${id}.png`);
  const outPath = path.join(os.tmpdir(), `card_out_${id}.mp4`);

  try {
    const canvas = createCanvas(W, H); // fondo transparente
    const ctx = canvas.getContext('2d');
    await drawOverlay(ctx, { name, avatarUrl });
    fs.writeFileSync(overlayPath, canvas.toBuffer('image/png'));

    const filter =
      `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}[bg];` +
      `[bg][1:v]overlay=0:0,format=yuv420p`;

    await execFileAsync('ffmpeg', [
      '-y',
      '-i', coverPath,
      '-i', overlayPath,
      '-filter_complex', filter,
      '-t', '5',
      '-an',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '28',
      '-movflags', '+faststart',
      outPath
    ], { timeout: 60000 });

    return fs.readFileSync(outPath);
  } finally {
    for (const p of [overlayPath, outPath]) {
      try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch {}
    }
  }
}
