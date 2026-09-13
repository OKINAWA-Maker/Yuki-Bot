import { createCanvas, loadImage } from 'canvas';
import fs from 'fs';

function roundRect(ctx, x, y, w, h, r) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

export async function generateProfileCard({
  name, level, rank, progreso, xp, porcentaje,
  coins, currency, haremCount, haremValue,
  avatarUrl, coverPath
}) {
  const W = 900, H = 500;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  const bgPath = fs.existsSync(coverPath) ? coverPath : 'assets/default-cover.jpg';
  const coverImg = await loadImage(bgPath);
  ctx.drawImage(coverImg, 0, 0, W, H);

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
  ctx.fillText(name, avX + avSize + 20, avY + 60);
  ctx.font = '24px sans-serif';
  ctx.fillText(`Nivel ${level}  •  Puesto #${rank}`, avX + avSize + 20, avY + 100);

  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText(`${progreso} / ${xp} XP (${porcentaje}%)`, 40, H - 96);
  ctx.font = '20px sans-serif';
  ctx.fillText(`Coins: ¥${coins.toLocaleString()} ${currency}`, 40, H - 60);
  ctx.fillText(`Harem: ${haremCount} (valor ${haremValue.toLocaleString()})`, 40, H - 30);

  return canvas.toBuffer('image/png');
}
