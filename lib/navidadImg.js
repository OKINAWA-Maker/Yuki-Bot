import Jimp from 'jimp';

const W = 600, H = 600;
const RGB = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

function tools(img) {
  const { width: w, height: h, data } = img.bitmap;
  const put = (x, y, c) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  };
  const rect = (x, y, rw, rh, c) => {
    for (let j = Math.floor(y); j < Math.ceil(y + rh); j++) for (let i = Math.floor(x); i < Math.ceil(x + rw); i++) put(i, j, c);
  };
  const circle = (cx, cy, r, c) => {
    const r2 = r * r;
    for (let j = Math.floor(cy - r); j <= Math.ceil(cy + r); j++) {
      for (let i = Math.floor(cx - r); i <= Math.ceil(cx + r); i++) {
        const dx = i - cx, dy = j - cy;
        if (dx * dx + dy * dy <= r2) put(i, j, c);
      }
    }
  };
  const poly = (pts, c) => {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    for (let j = Math.floor(Math.min(...ys)); j <= Math.ceil(Math.max(...ys)); j++) {
      for (let i = Math.floor(Math.min(...xs)); i <= Math.ceil(Math.max(...xs)); i++) {
        let inside = false;
        for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
          const [xi, yi] = pts[a], [xj, yj] = pts[b];
          if ((yi > j + 0.5) !== (yj > j + 0.5) && i + 0.5 < ((xj - xi) * (j + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) put(i, j, c);
      }
    }
  };
  const frame = (off, thick, c) => {
    rect(off, off, w - off * 2, thick, c);
    rect(off, h - off - thick, w - off * 2, thick, c);
    rect(off, off, thick, h - off * 2, c);
    rect(w - off - thick, off, thick, h - off * 2, c);
  };
  return { put, rect, circle, poly, frame };
}

function background() {
  const bg = new Jimp(W, H, 0x000000ff);
  const d = bg.bitmap.data;
  const top = RGB('#a11d1d'), bot = RGB('#0f4d2a');
  const gx = W / 2, gy = 330, gr = 270, glow = [255, 236, 170];
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      let r = top[0] + (bot[0] - top[0]) * t;
      let g = top[1] + (bot[1] - top[1]) * t;
      let b = top[2] + (bot[2] - top[2]) * t;
      const dist = Math.hypot(x - gx, y - gy);
      if (dist < gr) {
        const a = 0.35 * Math.pow(1 - dist / gr, 2);
        r += (glow[0] - r) * a; g += (glow[1] - g) * a; b += (glow[2] - b) * a;
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  return bg;
}

function lights(t) {
  const cols = ['#ff3b30', '#ffd60a', '#34c759', '#0a84ff', '#ff9f0a'].map(RGB);
  const wire = RGB('#1b1b1b');
  const y = (x) => 26 + 28 * Math.sin(Math.PI * x / W);
  for (let x = 0; x <= W; x += 3) t.circle(x, y(x), 1.6, wire);
  for (let k = 0, x = 25; x < W; x += 55, k++) {
    const by = y(x) + 10;
    t.rect(x - 3, y(x), 6, 8, wire);
    t.circle(x, by + 6, 9, cols[k % cols.length]);
    t.circle(x - 3, by + 3, 3, [255, 255, 255]);
  }
}

function gift(t, x, y, s, body, rib) {
  t.rect(x, y + s * 0.3, s, s * 0.7, body);
  t.rect(x - s * 0.06, y + s * 0.22, s * 1.12, s * 0.2, rib);
  t.rect(x + s * 0.42, y + s * 0.22, s * 0.16, s * 0.78, rib);
  t.circle(x + s * 0.32, y + s * 0.12, s * 0.16, rib);
  t.circle(x + s * 0.68, y + s * 0.12, s * 0.16, rib);
  t.circle(x + s * 0.5, y + s * 0.17, s * 0.1, body);
}

function topInfo(art) {
  const { width: w, height: h, data } = art.bitmap;
  let minY = -1, minX = w, maxX = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 40) {
        if (minY < 0) minY = y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  if (minY < 0) return { minY: 0, cx: w / 2, bw: w };
  let sum = 0, n = 0;
  const lim = Math.min(h - 1, minY + Math.max(4, Math.round(h * 0.05)));
  for (let y = minY; y <= lim; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 40) { sum += x; n++; }
    }
  }
  return { minY, cx: n ? sum / n : w / 2, bw: maxX - minX };
}

function santaHat(hw) {
  const hh = Math.round(hw * 0.95);
  const hat = new Jimp(hw, hh, 0x00000000);
  const t = tools(hat);
  const red = RGB('#d32f2f'), dark = RGB('#b71c1c'), white = RGB('#fafafa');
  t.poly([[hw * 0.05, hh * 0.8], [hw * 0.95, hh * 0.8], [hw * 0.78, hh * 0.08]], red);
  t.poly([[hw * 0.5, hh * 0.8], [hw * 0.95, hh * 0.8], [hw * 0.78, hh * 0.08]], dark);
  const r = hh * 0.13;
  t.rect(r, hh * 0.74, hw - r * 2, hh * 0.26, white);
  t.circle(r, hh * 0.87, r, white);
  t.circle(hw - r, hh * 0.87, r, white);
  t.circle(hw * 0.78, hh * 0.08, hw * 0.09, white);
  return hat;
}

// Devuelve un Buffer JPEG: fondo navideño + Pokémon con gorro de Santa
export async function navidadCard(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Imagen ${res.status}`);
  const art = await Jimp.read(Buffer.from(await res.arrayBuffer()));
  art.scaleToFit(400, 360);
  const aw = art.bitmap.width, ah = art.bitmap.height;
  const ax = Math.round((W - aw) / 2), ay = H - 85 - ah;

  const bg = background();
  const t = tools(bg);
  for (let k = 0; k < 80; k++) t.circle(Math.random() * W, Math.random() * H, 1.5 + Math.random() * 2.5, [255, 255, 255]);
  lights(t);
  t.circle(W * 0.3, H + 215, 300, RGB('#f4f9ff'));
  t.circle(W * 0.75, H + 235, 300, RGB('#e6f0fa'));

  bg.composite(art, ax, ay);

  const info = topInfo(art);
  const hw = Math.round(Math.min(150, Math.max(90, info.bw * 0.42)));
  const hat = santaHat(hw);
  const hx = Math.round(ax + info.cx - hw / 2);
  const hy = Math.max(4, Math.round(ay + info.minY + hat.bitmap.height * 0.18 - hat.bitmap.height));
  bg.composite(hat, hx, hy);

  const t2 = tools(bg);
  gift(t2, 28, H - 100, 70, RGB('#c62828'), RGB('#ffd54f'));
  gift(t2, W - 88, H - 88, 58, RGB('#1565c0'), RGB('#fafafa'));
  t2.frame(0, 12, RGB('#c62828'));
  t2.frame(12, 5, RGB('#2e7d32'));

  return bg.quality(88).getBufferAsync(Jimp.MIME_JPEG);
}
