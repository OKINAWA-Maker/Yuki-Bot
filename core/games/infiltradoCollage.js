import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';
import db from '#db';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const fontsDir = path.join(__dirname, '..', '..', 'fonts');

if (!GlobalFonts.has('Roboto')) {
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Roboto-Regular.ttf'), 'Roboto');
}
if (!GlobalFonts.has('RobotoBold')) {
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Roboto-Bold.ttf'), 'RobotoBold');
}

async function getAvatarImage(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, 'image');
    const res = await axios.get(url, { responseType: 'arraybuffer' });
    return await loadImage(Buffer.from(res.data));
  } catch {
    return null;
  }
}

function drawFallbackAvatar(ctx, x, y, size, jid) {
  const nombre = db.getUser(jid)?.name || jid.split('@')[0];
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?';

  let hash = 0;
  for (let i = 0; i < jid.length; i++) hash = jid.charCodeAt(i) + ((hash << 5) - hash);
  const hue = Math.abs(hash) % 360;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = `hsl(${hue}, 45%, 40%)`;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.floor(size * 0.45)}px RobotoBold`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(inicial, x + size / 2, y + size / 2 + size * 0.05);
  ctx.restore();
}

function gridSize(count) {
  if (count === 1) return 1;
  if (count <= 4) return 2;
  if (count <= 9) return 3;
  return 4;
}

export async function generarCollageGanadores(sock, winnerIds, equipo) {
  const cols = gridSize(winnerIds.length);
  const rows = Math.ceil(winnerIds.length / cols);
  const cellSize = 260;
  const padding = 20;
  const headerHeight = 100;

  const W = cols * cellSize + padding * (cols + 1);
  const H = headerHeight + rows * cellSize + padding * (rows + 1);

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#12141c';
  ctx.fillRect(0, 0, W, H);

  const titulo = equipo === 'tripulantes' ? 'GANARON LOS TRIPULANTES' : 'GANARON LOS INFILTRADOS';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px RobotoBold';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titulo, W / 2, headerHeight / 2);

  for (let i = 0; i < winnerIds.length; i++) {
    const jid = winnerIds[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padding + col * (cellSize + padding);
    const y = headerHeight + padding + row * (cellSize + padding);

    const avatarSize = cellSize - 40;
    const avatarX = x + 20;
    const avatarY = y + 10;

    const img = await getAvatarImage(sock, jid);

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (img) {
      ctx.drawImage(img, avatarX, avatarY, avatarSize, avatarSize);
    }
    ctx.restore();

    if (!img) {
      drawFallbackAvatar(ctx, avatarX, avatarY, avatarSize, jid);
    }

    const nombre = db.getUser(jid)?.name || jid.split('@')[0];
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px Roboto';
    ctx.textAlign = 'center';
    ctx.fillText(nombre.slice(0, 18), x + cellSize / 2, y + cellSize - 15);
  }

  return canvas.toBuffer('image/png');
}
