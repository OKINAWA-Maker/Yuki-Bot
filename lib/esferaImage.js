import { createCanvas } from 'canvas';

function drawStar(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function generarEsferaBuffer(numero) {
  const S = 300;
  const canvas = createCanvas(S, S);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(S * 0.35, S * 0.35, S * 0.1, S / 2, S / 2, S / 2);
  grad.addColorStop(0, '#ffdf8f');
  grad.addColorStop(0.5, '#ff9f1c');
  grad.addColorStop(1, '#e0650a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S / 2 - 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8a3d00';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(S * 0.35, S * 0.3, S * 0.12, S * 0.07, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fill();

  const positions = {
    1: [[0.5, 0.5]],
    2: [[0.4, 0.5], [0.6, 0.5]],
    3: [[0.5, 0.35], [0.38, 0.6], [0.62, 0.6]],
    4: [[0.38, 0.38], [0.62, 0.38], [0.38, 0.62], [0.62, 0.62]],
    5: [[0.5, 0.32], [0.32, 0.45], [0.68, 0.45], [0.4, 0.68], [0.6, 0.68]],
    6: [[0.35, 0.35], [0.65, 0.35], [0.35, 0.5], [0.65, 0.5], [0.35, 0.65], [0.65, 0.65]],
    7: [[0.5, 0.28], [0.3, 0.42], [0.7, 0.42], [0.35, 0.6], [0.65, 0.6], [0.42, 0.78], [0.58, 0.78]],
  };

  const puntos = positions[numero] || positions[1];
  const starR = numero >= 6 ? 14 : numero >= 4 ? 17 : 22;

  for (const [px, py] of puntos) {
    drawStar(ctx, S * px, S * py, starR, '#c1121f');
  }

  return canvas.toBuffer('image/png');
}

export function generarColeccionBuffer(unicas) {
  const cols = 4;
  const rows = 2;
  const cellSize = 180;
  const W = cellSize * cols;
  const H = cellSize * rows;

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, W, H);

  for (let n = 1; n <= 7; n++) {
    const idx = n - 1;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = col * cellSize;
    const y = row * cellSize;
    const cx = x + cellSize / 2;
    const cy = y + cellSize / 2;
    const radius = cellSize / 2 - 15;

    if (unicas.includes(n)) {
      const mini = generarEsferaBuffer(n);
      // Dibuja directamente en vez de cargar buffer para simplicidad
      const grad = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
      grad.addColorStop(0, '#ffdf8f');
      grad.addColorStop(0.5, '#ff9f1c');
      grad.addColorStop(1, '#e0650a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a3d00';
      ctx.lineWidth = 3;
      ctx.stroke();

      const positions = {
        1: [[0, 0]], 2: [[-0.3, 0], [0.3, 0]],
        3: [[0, -0.35], [-0.3, 0.2], [0.3, 0.2]],
        4: [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]],
        5: [[0, -0.4], [-0.35, -0.05], [0.35, -0.05], [-0.2, 0.35], [0.2, 0.35]],
        6: [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0], [0.3, 0], [-0.3, 0.3], [0.3, 0.3]],
        7: [[0, -0.45], [-0.35, -0.15], [0.35, -0.15], [-0.25, 0.15], [0.25, 0.15], [-0.15, 0.45], [0.15, 0.45]],
      };
      const puntos = positions[n] || positions[1];
      for (const [dx, dy] of puntos) {
        drawStar(ctx, cx + dx * radius, cy + dy * radius, radius * 0.18, '#c1121f');
      }
    } else {
      ctx.fillStyle = '#3a3a4a';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5a5a6a';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#7a7a8a';
      ctx.font = `bold ${radius}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', cx, cy);
    }

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`#${n}`, cx, y + cellSize - 12);
  }

  return canvas.toBuffer('image/png');
}

export function generarShenronBuffer({ recompensa, monedas, shenronCount }) {
  const W = 900, H = 500;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d1b2a');
  bg.addColorStop(1, '#1b263b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 6; i++) {
    const cx = 80 + i * 150;
    const cy = 60 + (i % 2) * 40;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 50, cy + 10, 50, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cuerpo del dragón: curva serpenteante hecha de segmentos circulares
  const segments = [];
  const segCount = 9;
  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const x = 100 + t * (W - 200);
    const y = H / 2 + Math.sin(t * Math.PI * 2.2) * 90;
    segments.push({ x, y, r: 46 - i * 2.5 });
  }

  const bodyGrad = ctx.createLinearGradient(0, H / 2 - 100, 0, H / 2 + 100);
  bodyGrad.addColorStop(0, '#2ecc71');
  bodyGrad.addColorStop(1, '#0e7a3f');

  ctx.strokeStyle = bodyGrad;
  ctx.lineCap = 'round';
  for (let i = 0; i < segments.length - 1; i++) {
    const a = segments[i];
    const b = segments[i + 1];
    ctx.lineWidth = (a.r + b.r) / 2 * 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Espinas dorsales
  ctx.fillStyle = '#145a32';
  for (const seg of segments) {
    ctx.beginPath();
    ctx.moveTo(seg.x - 10, seg.y - seg.r * 0.9);
    ctx.lineTo(seg.x, seg.y - seg.r * 1.6);
    ctx.lineTo(seg.x + 10, seg.y - seg.r * 0.9);
    ctx.closePath();
    ctx.fill();
  }

  // Cabeza del dragón (al final del cuerpo)
  const head = segments[segments.length - 1];
  ctx.fillStyle = '#27ae60';
  ctx.beginPath();
  ctx.ellipse(head.x + 35, head.y, 42, 30, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Cuernos
  ctx.fillStyle = '#f1c40f';
  ctx.beginPath();
  ctx.moveTo(head.x + 20, head.y - 22);
  ctx.lineTo(head.x + 10, head.y - 55);
  ctx.lineTo(head.x + 32, head.y - 20);
  ctx.closePath();
  ctx.fill();

  // Ojos rojos brillantes
  ctx.fillStyle = '#ff2e2e';
  ctx.shadowColor = '#ff2e2e';
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.ellipse(head.x + 45, head.y - 8, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Barba/melena
  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(head.x - 5 + i * 6, head.y + 20);
    ctx.quadraticCurveTo(head.x - 20 + i * 6, head.y + 45, head.x - 15 + i * 6, head.y + 60);
    ctx.stroke();
  }

  // Texto de invocación
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8;
  ctx.fillText('SHENRON HA SIDO INVOCADO', W / 2, 60);

  ctx.font = 'bold 34px sans-serif';
  ctx.fillStyle = '#f1c40f';
  ctx.fillText(`+ ¥${recompensa.toLocaleString()} ${monedas}`, W / 2, H - 50);

  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#cfd8dc';
  ctx.fillText(`Invocación número ${shenronCount}`, W / 2, H - 20);
  ctx.shadowBlur = 0;

  return canvas.toBuffer('image/png');
}
