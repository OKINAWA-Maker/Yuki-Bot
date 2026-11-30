import Jimp from 'jimp';

const W = 720, H = 980;
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
let seed = 11;
const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const LUCES = ['#ff3b3b', '#ffd23f', '#3bd16f', '#3ba7ff', '#ff7ad9'].map(hex);
const SUB = [[.25, .25], [.75, .25], [.25, .75], [.75, .75]];

function inPoly(pts, px, py) {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

function bez(p0, c, p1, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
  }
  return out;
}

function lienzo() {
  const img = new Jimp(W, H, 0x000000ff);
  const d = img.bitmap.data;
  const blend = (x, y, c, a) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H || !(a > 0)) return;
    const i = (y * W + x) * 4, k = a > 1 ? 1 : a;
    d[i] = d[i] + (c[0] - d[i]) * k;
    d[i + 1] = d[i + 1] + (c[1] - d[i + 1]) * k;
    d[i + 2] = d[i + 2] + (c[2] - d[i + 2]) * k;
    d[i + 3] = 255;
  };
  const disc = (cx, cy, r, c, a = 1) => {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++)
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const cov = clamp(r - Math.hypot(x + .5 - cx, y + .5 - cy) + .5);
        if (cov > 0) blend(x, y, c, cov * a);
      }
  };
  const glow = (cx, cy, r, c, s) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const t = 1 - Math.hypot(x + .5 - cx, y + .5 - cy) / r;
        if (t > 0) blend(x, y, c, s * t * t);
      }
  };
  const ring = (cx, cy, r, t, c, a = 1) => {
    const o = r + t / 2 + 1;
    for (let y = Math.floor(cy - o); y <= Math.ceil(cy + o); y++)
      for (let x = Math.floor(cx - o); x <= Math.ceil(cx + o); x++) {
        const cov = clamp(t / 2 - Math.abs(Math.hypot(x + .5 - cx, y + .5 - cy) - r) + .5);
        if (cov > 0) blend(x, y, c, cov * a);
      }
  };
  const poly = (pts, c, a = 1) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
      for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
        let n = 0;
        for (const [ox, oy] of SUB) if (inPoly(pts, x + ox, y + oy)) n++;
        if (n) blend(x, y, c, (a * n) / 4);
      }
  };
  const linea = (x1, y1, x2, y2, t, c, a = 1) => {
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
    for (let i = 0; i <= n; i++) disc(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, t / 2, c, a);
  };
  const rrect = (x, y, w, h, r, c, a = 1, borde = 0) => {
    const cx = x + w / 2, cy = y + h / 2;
    for (let j = Math.floor(y - 2); j <= Math.ceil(y + h + 2); j++)
      for (let i = Math.floor(x - 2); i <= Math.ceil(x + w + 2); i++) {
        const qx = Math.abs(i + .5 - cx) - (w / 2 - r), qy = Math.abs(j + .5 - cy) - (h / 2 - r);
        const dist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
        const cov = borde ? clamp(borde / 2 - Math.abs(dist) + .5) : clamp(.5 - dist);
        if (cov > 0) blend(i, j, c, cov * a);
      }
  };
  const chispa = (x, y, s, c, a = 1) =>
    poly([[x, y - s], [x + s * .2, y - s * .2], [x + s, y], [x + s * .2, y + s * .2], [x, y + s], [x - s * .2, y + s * .2], [x - s, y], [x - s * .2, y - s * .2]], c, a);
  return { img, d, blend, disc, glow, ring, poly, linea, rrect, chispa };
}

function fondo(g) {
  const a = hex('#07102a'), b = hex('#10315a'), c = hex('#0d3b2e');
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    const col = t < .55 ? mix(a, b, t / .55) : mix(b, c, (t - .55) / .45);
    for (let x = 0; x < W; x++) g.blend(x, y, col, 1);
  }
  for (let i = 0; i < 110; i++) {
    const x = rnd() * W, y = rnd() * 560, r = .6 + rnd() * 1.5;
    g.disc(x, y, r, [255, 250, 225], .35 + rnd() * .55);
    if (i % 9 === 0) g.chispa(x, y, 5 + rnd() * 5, [255, 240, 190], .8);
  }
  g.glow(W / 2, 470, 380, [255, 214, 120], .5);
}

function colina(g, base, amp, col, a) {
  for (let x = 0; x < W; x++) {
    const gy = base + amp * Math.sin(x / 70) + amp * .6 * Math.sin(x / 27 + 1);
    for (let y = Math.floor(gy); y < H; y++) {
      const t = clamp((y - gy) / (H - gy));
      g.blend(x, y, mix(col[0], col[1], t), a);
    }
  }
}

function pino(g, x, by, h, w) {
  g.poly([[x - w * .07, by], [x + w * .07, by], [x + w * .07, by - h * .14], [x - w * .07, by - h * .14]], hex('#5a3a1e'));
  for (let k = 3; k >= 0; k--) {
    const top = by - h + k * h * .2, bot = top + h * .36, hw = w * (.34 + .2 * k);
    g.poly([[x, top], [x - hw, bot], [x, bot - 8]], hex('#0e4a2c'));
    g.poly([[x, top], [x + hw, bot], [x, bot - 8]], hex('#17703f'));
    const m = top + (bot - top) * .45;
    g.poly([[x, top], [x - hw * .42, m], [x - hw * .2, m - 8], [x, m + 4], [x + hw * .22, m - 8], [x + hw * .42, m]], [250, 252, 255], .92);
    for (let q = -1; q <= 1; q++) {
      const lx = x + q * hw * .6, ly = bot - 10 - Math.abs(q) * 4, col = LUCES[(k * 3 + q + 1) % 5];
      g.glow(lx, ly, 16, col, .55);
      g.disc(lx, ly, 4.5, col);
    }
  }
  const ty = by - h - 6;
  g.glow(x, ty, 40, [255, 220, 120], .7);
  g.chispa(x, ty, 24, [255, 214, 90]);
}

function guirnalda(g) {
  for (let x = 0; x < W; x++) g.disc(x, 34 + 46 * Math.sin((Math.PI * (x % 240)) / 240), 1.8, [16, 56, 36]);
  let n = 0;
  for (let x = 20; x < W; x += 40, n++) {
    const y = 34 + 46 * Math.sin((Math.PI * (x % 240)) / 240), col = LUCES[n % 5];
    g.poly([[x - 3, y], [x + 3, y], [x + 3, y + 9], [x - 3, y + 9]], [30, 30, 36]);
    g.glow(x, y + 20, 30, col, .6);
    g.disc(x, y + 20, 9, col);
    g.disc(x - 3, y + 16, 3, [255, 255, 255], .75);
  }
}

function avatar(g, av, cx, cy, R) {
  const D = R * 2;
  av.cover(D, D);
  const s = av.bitmap.data;
  for (let y = 0; y < D; y++)
    for (let x = 0; x < D; x++) {
      const cov = clamp(R - Math.hypot(x + .5 - R, y + .5 - R) + .5);
      if (cov <= 0) continue;
      const i = (y * D + x) * 4;
      g.blend(cx - R + x, cy - R + y, [s[i], s[i + 1], s[i + 2]], (cov * s[i + 3]) / 255);
    }
  g.ring(cx, cy, R + 6, 12, hex('#e9b949'));
  g.ring(cx, cy, R + 6, 4, hex('#fff2b8'), .8);
  g.ring(cx, cy, R - 3, 3, [255, 255, 255], .35);
  const RL = R + 36;
  g.ring(cx, cy, RL, 3, hex('#10382a'));
  const N = 30;
  for (let i = 0; i < N; i++) {
    const an = (i / N) * Math.PI * 2, x = cx + RL * Math.cos(an), y = cy + RL * Math.sin(an), col = LUCES[i % 5];
    g.glow(x, y, 26, col, .6);
    g.disc(x, y, 8, col);
    g.disc(x - 2.5, y - 2.5, 2.6, [255, 255, 255], .8);
  }
  for (let i = 0; i < 9; i++) {
    const an = rnd() * Math.PI * 2, rr = RL + 28 + rnd() * 30;
    g.chispa(cx + rr * Math.cos(an), cy + rr * Math.sin(an), 6 + rnd() * 6, [255, 236, 170], .9);
  }
}

function gorro(g, ox, oy) {
  const s = .8, an = .2, ca = Math.cos(an), sa = Math.sin(an);
  const T = ([x, y]) => [ox + (x * ca - y * sa) * s, oy + (x * sa + y * ca) * s];
  const P = (pts) => pts.map(T);
  const cuerpo = [
    ...bez([-110, 0], [-100, -160], [70, -170]),
    ...bez([70, -170], [170, -180], [185, -70]),
    ...bez([185, -70], [160, -30], [110, 0]),
    [-110, 0]
  ];
  g.poly(P(cuerpo), [214, 31, 48]);
  g.poly(P([...bez([70, -170], [170, -180], [185, -70]), ...bez([185, -70], [160, -30], [110, 0]), [30, 0], ...bez([30, 0], [60, -80], [70, -170])]), [150, 12, 34], .5);
  for (const [x, y] of bez([-96, -20], [-88, -128], [30, -150], 12)) { const p = T([x + 16, y + 6]); g.disc(p[0], p[1], 3.2, [255, 120, 130], .35); }
  g.poly(P([[-122, -8], [122, -8], [122, 28], [-122, 28]]), [0, 0, 0], .22);
  g.poly(P([[-122, -16], [122, -16], [122, 20], [-122, 20]]), [250, 250, 255]);
  for (const x of [-122, 122]) { const p = T([x, 2]); g.disc(p[0], p[1], 18 * s, [250, 250, 255]); }
  for (let i = 0; i < 26; i++) { const p = T([-120 + rnd() * 240, -14 + rnd() * 30]); g.disc(p[0], p[1], 2.5, [200, 205, 225], .35); }
  const pp = T([185, -70]);
  g.disc(pp[0] + 3, pp[1] + 4, 30 * s, [0, 0, 0], .15);
  g.disc(pp[0], pp[1], 30 * s, [252, 252, 255]);
  for (let i = 0; i < 12; i++) { const a2 = (i / 12) * Math.PI * 2; g.disc(pp[0] + 24 * s * Math.cos(a2), pp[1] + 24 * s * Math.sin(a2), 8 * s, [252, 252, 255]); }
  g.disc(pp[0] + 6, pp[1] + 6, 12, [200, 205, 225], .25);
}

const limpio = (t) => String(t || '').replace(/[^\u0020-\u00FF]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);

async function crearTarjeta(foto, nombre) {
  seed = 11;
  const g = lienzo();
  fondo(g);
  colina(g, 862, 10, [[150, 180, 222], [120, 150, 200]], .85);
  pino(g, 70, 930, 400, 160);
  pino(g, 655, 930, 340, 140);
  pino(g, 160, 925, 210, 100);
  pino(g, 575, 925, 190, 90);
  colina(g, 905, 12, [[250, 253, 255], [190, 212, 240]], 1);
  for (let i = 0; i < 60; i++) g.disc(rnd() * W, rnd() * H, 1.5 + rnd() * 3.5, [255, 255, 255], .45 + rnd() * .45);
  guirnalda(g);

  const cx = W / 2, cy = 480, R = 190;
  let av = foto;
  if (!av) {
    av = new Jimp(R * 2, R * 2, 0x000000ff);
    const f = await Jimp.loadFont(Jimp.FONT_SANS_64_WHITE);
    const a = hex('#b3202a'), b = hex('#176a3c'), dd = av.bitmap.data;
    for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) { const c = mix(a, b, (x + y) / (R * 4)), i = (y * R * 2 + x) * 4; dd[i] = c[0]; dd[i + 1] = c[1]; dd[i + 2] = c[2]; }
    av.print(f, 0, 0, { text: (limpio(nombre)[0] || '*').toUpperCase(), alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER, alignmentY: Jimp.VERTICAL_ALIGN_MIDDLE }, R * 2, R * 2);
  }
  avatar(g, av, cx, cy, R);
  gorro(g, cx + 58, cy - R + 30);

  g.rrect(70, 712, 580, 180, 34, [8, 16, 40], .6);
  g.rrect(70, 712, 580, 180, 34, hex('#e9b949'), .95, 3);
  g.rrect(80, 722, 560, 160, 26, [255, 255, 255], .35, 1);
  for (const [x, y] of [[96, 740], [624, 740], [96, 864], [624, 864]]) g.chispa(x, y, 9, [255, 232, 150]);

  const f64 = await Jimp.loadFont(Jimp.FONT_SANS_64_WHITE);
  const f32 = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
  const f16 = await Jimp.loadFont(Jimp.FONT_SANS_16_WHITE);
  const C = Jimp.HORIZONTAL_ALIGN_CENTER;
  g.img.print(f32, 0, 126, { text: 'F E L I Z   N A V I D A D', alignmentX: C }, W);
  g.chispa(120, 142, 12, [255, 232, 150]); g.chispa(600, 142, 12, [255, 232, 150]);
  const nom = limpio(nombre) || 'Amigo';
  g.img.print(nom.length > 13 ? f32 : f64, 0, nom.length > 13 ? 740 : 726, { text: nom, alignmentX: C }, W);
  g.img.print(f32, 0, 806, { text: 'Que esta Navidad brille contigo', alignmentX: C }, W);
  g.img.print(f16, 0, 856, { text: '- Hasumi Bot -', alignmentX: C }, W);
  return g.img.quality(92).getBufferAsync(Jimp.MIME_JPEG);
}

async function bajarFoto(sock, jid) {
  let url = null;
  try { url = await sock.profilePictureUrl(jid, 'image'); } catch {}
  if (!url) return null;
  try {
    const r = await fetch(url);
    return await Jimp.read(Buffer.from(await r.arrayBuffer()));
  } catch {
    try { return await Jimp.read(url); } catch { return null; }
  }
}

const borde = '♡♡ ⟡ ︵‿︵‿︵‿︵ 🎄 ︵‿︵‿︵‿︵ ⟡ ♡♡';
const nieve = '₊ ˚ ❆ ⋆ ˖ ❅ ⋆ ˚ ❆ ₊';

export default {
  command: ['navidad'],
  category: 'navidad',
  description: 'Decora tu perfil, o el de alguien mencionado o citado, con un diseño navideño.',
  usage: '<mention>',

  run: async ({ msg, sock }) => {
    try {
      await msg.react('🎄');
      const ctx = msg.message?.extendedTextMessage?.contextInfo || msg.msg?.contextInfo || msg.contextInfo || {};
      const target = msg.mentionedJid?.[0] || ctx.mentionedJid?.[0] || msg.quoted?.sender || msg.quoted?.participant ||
        ctx.participant || msg.sender || msg.key?.participant || msg.key?.remoteJid;
      const num = String(target).split('@')[0].split(':')[0];

      let nombre = null;
      try { nombre = await sock.getName?.(target); } catch {}
      nombre = nombre || (target === msg.sender ? msg.pushName : msg.quoted?.pushName) || num;

      const foto = await bajarFoto(sock, target);
      const buffer = await crearTarjeta(foto, nombre);

      const caption = `🎅 ◌ ˚ *p̲e̲r̲f̲i̲l̲ n̲a̲v̲i̲d̲e̲ñ̲o̲* ˚ ◌ 🎁
₊ ˚ ❆ ⋆ ˖ ❅ ⋆ ˚ ❆ ₊`;

      await sock.sendMessage(msg.chat, { image: buffer, mimetype: 'image/jpeg', caption, mentions: [target] }, { quoted: msg });
      await msg.react('❄️');
    } catch (error) {
      await msg.react('✖️').catch(() => {});
      await msg.reply(`> ❄ Error navideño:\n> [Error: *${error.message}*]`);
    }
  }
};
