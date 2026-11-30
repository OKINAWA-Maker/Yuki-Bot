import sharp from 'sharp';

export async function obtenerFoto(msg, sock) {
  // Primero intenta utilizar la imagen respondida.
  if (msg.quoted?.download) {
    try {
      const buffer = await msg.quoted.download();
      if (Buffer.isBuffer(buffer)) {
        await sharp(buffer).metadata();
        return buffer;
      }
    } catch {}
  }

  // Si no hay imagen, utiliza una foto de perfil.
  const jid =
    msg.mentionedJid?.[0] ||
    msg.quoted?.sender ||
    msg.sender;

  const url = await sock.profilePictureUrl(jid, 'image')
    .catch(() => null);

  if (!url) {
    throw new Error('No pude obtener la fotografía del usuario.');
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('No pude descargar la fotografía.');
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await sharp(buffer).metadata();

  return buffer;
}

async function prepararImagen(buffer) {
  const base = await sharp(buffer)
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: 'inside',
      withoutEnlargement: true
    })
    .png()
    .toBuffer();

  const metadata = await sharp(base).metadata();

  return { base, width: metadata.width, height: metadata.height };
}

// ───────── Decoración navideña (estilo mejorado) ─────────
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => +Number(n).toFixed(1);

function copo6(cx, cy, r, op) {
  let d = '';
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const ca = Math.cos(a), sa = Math.sin(a);
    d += `M${f(cx)} ${f(cy)}L${f(cx + ca * r)} ${f(cy + sa * r)}`;
    const bx = cx + ca * r * 0.6, by = cy + sa * r * 0.6;
    for (const side of [-1, 1]) {
      const a2 = a + (side * Math.PI) / 5;
      d += `M${f(bx)} ${f(by)}L${f(bx + Math.cos(a2) * r * 0.35)} ${f(by + Math.sin(a2) * r * 0.35)}`;
    }
  }
  return `<path d="${d}" stroke="#fff" stroke-width="${f(Math.max(1, r * 0.11))}" stroke-linecap="round" fill="none" opacity="${op}"/>`;
}

function estrella4(x, y, r, op) {
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 2.4)}" fill="url(#sparkGlow)" opacity="${op}"/>
  <path d="M${f(x)} ${f(y - r)} L${f(x + r * 0.2)} ${f(y - r * 0.2)} L${f(x + r)} ${f(y)} L${f(x + r * 0.2)} ${f(y + r * 0.2)} L${f(x)} ${f(y + r)} L${f(x - r * 0.2)} ${f(y + r * 0.2)} L${f(x - r)} ${f(y)} L${f(x - r * 0.2)} ${f(y - r * 0.2)} Z" fill="#fff8d6" opacity="${op}"/>`;
}

function hojaAcebo(x, y, ang, L) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})">
    <path d="M0 0 Q${f(L * 0.2)} ${f(-L * 0.28)} ${f(L * 0.4)} ${f(-L * 0.18)} Q${f(L * 0.5)} ${f(-L * 0.32)} ${f(L * 0.62)} ${f(-L * 0.16)} Q${f(L * 0.8)} ${f(-L * 0.2)} ${f(L * 0.9)} ${f(-L * 0.05)} L${f(L)} 0 L${f(L * 0.9)} ${f(L * 0.05)} Q${f(L * 0.8)} ${f(L * 0.2)} ${f(L * 0.62)} ${f(L * 0.16)} Q${f(L * 0.5)} ${f(L * 0.32)} ${f(L * 0.4)} ${f(L * 0.18)} Q${f(L * 0.2)} ${f(L * 0.28)} 0 0 Z" fill="url(#holly)" stroke="#0d3b1e" stroke-width="${f(L * 0.025)}"/>
    <path d="M${f(L * 0.04)} 0 L${f(L * 0.92)} 0" stroke="#8fe0a8" stroke-width="${f(L * 0.02)}" opacity=".6"/>
  </g>`;
}

function aceboEsquina(x, y, s, flip) {
  const L = s * 0.09;
  let out = '';
  for (const a of [-8, -42, -76, -112]) {
    out += hojaAcebo(x, y, flip ? 180 - a : a, L);
  }
  const r = s * 0.0145;
  const sg = flip ? -1 : 1;
  const bayas = [[0, -r * 0.2], [sg * r * 1.9, -r * 0.9], [sg * r * 0.6, -r * 2.1]];
  for (const [dx, dy] of bayas) {
    out += `<circle cx="${f(x + dx)}" cy="${f(y + dy)}" r="${f(r)}" fill="url(#berry)" stroke="#5a0614" stroke-width="${f(r * 0.12)}"/>
    <circle cx="${f(x + dx - r * 0.3)}" cy="${f(y + dy - r * 0.35)}" r="${f(r * 0.28)}" fill="#fff" opacity=".75"/>`;
  }
  return out;
}

function bola(x, y, r, grad, hang) {
  const top = y - r * 1.18;
  const hx = f(x - r * 0.32), hy = f(y - r * 0.38);
  return `<line x1="${f(x)}" y1="${f(top - hang)}" x2="${f(x)}" y2="${f(top)}" stroke="#e8cf8a" stroke-width="${f(Math.max(1, r * 0.1))}"/>
  <rect x="${f(x - r * 0.28)}" y="${f(top)}" width="${f(r * 0.56)}" height="${f(r * 0.3)}" rx="${f(r * 0.08)}" fill="#e6c36a"/>
  <circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${grad})"/>
  <ellipse cx="${hx}" cy="${hy}" rx="${f(r * 0.28)}" ry="${f(r * 0.18)}" fill="#fff" opacity=".6" transform="rotate(-35 ${hx} ${hy})"/>`;
}

function ramaPino(x0, y0, ang, len, s, rand) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  let dark = '', light = '';
  const n = 26;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const px = x0 + dx * len * t, py = y0 + dy * len * t;
    const nl = s * 0.075 * (1 - t * 0.65) + s * 0.01;
    for (const side of [-1, 1]) {
      const a = ang + side * (0.9 + rand() * 0.25);
      const seg = `M${f(px)} ${f(py)}L${f(px + Math.cos(a) * nl)} ${f(py + Math.sin(a) * nl)}`;
      if (i % 2) dark += seg; else light += seg;
    }
  }
  const ex = x0 + dx * len, ey = y0 + dy * len;
  return `<path d="M${f(x0)} ${f(y0)}L${f(ex)} ${f(ey)}" stroke="#4a2f1a" stroke-width="${f(s * 0.006)}" stroke-linecap="round"/>
  <path d="${dark}" stroke="#14532d" stroke-width="${f(s * 0.0075)}" stroke-linecap="round"/>
  <path d="${light}" stroke="#34a057" stroke-width="${f(s * 0.0052)}" stroke-linecap="round"/>`;
}

export async function decorarNavidad(buffer) {
  const { base, width: w, height: h } = await prepararImagen(buffer);
  const s = Math.min(w, h);
  const rand = rng(1225);
  const colores = ['#ff3b3b', '#ffd84a', '#46e08a', '#4fc3ff'];

  // Luces desenfocadas (bokeh)
  let bokeh = '';
  for (let i = 0; i < 16; i++) {
    const x = rand() * w, y = rand() * h * 0.7;
    const r = s * (0.025 + rand() * 0.05);
    bokeh += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${colores[i % 4]}" opacity="${(0.1 + rand() * 0.12).toFixed(2)}"/>`;
  }

  // Nieve en capas
  let nieveChica = '';
  for (let i = 0; i < 140; i++) {
    const r = Math.max(1, s * (0.0012 + rand() * 0.0028));
    nieveChica += `<circle cx="${f(rand() * w)}" cy="${f(rand() * h)}" r="${f(r)}" fill="#fff" opacity="${(0.45 + rand() * 0.45).toFixed(2)}"/>`;
  }
  let nieveMedia = '';
  for (let i = 0; i < 50; i++) {
    const r = s * (0.004 + rand() * 0.004);
    nieveMedia += `<circle cx="${f(rand() * w)}" cy="${f(rand() * h)}" r="${f(r)}" fill="#fff" opacity="${(0.6 + rand() * 0.35).toFixed(2)}"/>`;
  }
  let copos = '';
  for (let i = 0; i < 8; i++) {
    copos += copo6(rand() * w, rand() * h * 0.9, s * (0.02 + rand() * 0.025), (0.65 + rand() * 0.3).toFixed(2));
  }
  let nieveGrande = '';
  for (let i = 0; i < 16; i++) {
    const r = s * (0.012 + rand() * 0.018);
    nieveGrande += `<circle cx="${f(rand() * w)}" cy="${f(rand() * h)}" r="${f(r)}" fill="#fff" opacity="${(0.35 + rand() * 0.35).toFixed(2)}"/>`;
  }

  // Destellos
  let destellos = '';
  for (let i = 0; i < 14; i++) {
    destellos += estrella4(rand() * w, rand() * h * 0.85, s * (0.008 + rand() * 0.012), (0.6 + rand() * 0.4).toFixed(2));
  }

  // Guirnalda de luces con brillo
  const nSwags = Math.max(3, Math.round((w - s * 0.32) / (s * 0.26)));
  const gx0 = s * 0.16, gx1 = w - s * 0.16;
  const swW = (gx1 - gx0) / nSwags;
  const gy = s * 0.032, drop = s * 0.05;
  const br = s * 0.0115;
  let cable = '', bombillos = '';
  for (let k = 0; k < nSwags; k++) {
    const x0 = gx0 + swW * k, x1 = x0 + swW, xm = (x0 + x1) / 2, yq = gy + drop * 2;
    cable += `<path d="M${f(x0)} ${f(gy)} Q${f(xm)} ${f(yq)} ${f(x1)} ${f(gy)}" stroke="#143323" stroke-width="${f(Math.max(2, s * 0.0045))}" fill="none" stroke-linecap="round"/>`;
    for (let j = 0; j < 6; j++) {
      const t = (j + 0.5) / 6;
      const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * xm + t * t * x1;
      const by = (1 - t) * (1 - t) * gy + 2 * (1 - t) * t * yq + t * t * gy;
      const c = (k * 6 + j) % 4;
      const cy = by + br * 1.25;
      bombillos += `<circle cx="${f(bx)}" cy="${f(cy)}" r="${f(br * 4.2)}" fill="url(#glow${c})"/>
      <rect x="${f(bx - br * 0.45)}" y="${f(by - br * 0.1)}" width="${f(br * 0.9)}" height="${f(br * 0.7)}" rx="${f(br * 0.15)}" fill="#2c3a2e"/>
      <ellipse cx="${f(bx)}" cy="${f(cy + br * 0.15)}" rx="${f(br * 0.75)}" ry="${f(br * 1.05)}" fill="${colores[c]}"/>
      <ellipse cx="${f(bx - br * 0.25)}" cy="${f(cy - br * 0.2)}" rx="${f(br * 0.22)}" ry="${f(br * 0.38)}" fill="#fff" opacity=".75"/>`;
    }
  }

  // Ramas de pino con adornos en las esquinas superiores
  const pr = (x0, y0, ang, len, t) => [x0 + Math.cos(ang) * len * t, y0 + Math.sin(ang) * len * t];
  const L1 = [-s * 0.03, s * 0.02, 0.42, s * 0.48];
  const L2 = [-s * 0.02, s * 0.06, 1.12, s * 0.34];
  const R1 = [w + s * 0.03, s * 0.02, Math.PI - 0.42, s * 0.48];
  const R2 = [w + s * 0.02, s * 0.06, Math.PI - 1.12, s * 0.34];
  let ramas = '';
  for (const b of [L2, R2, L1, R1]) ramas += ramaPino(b[0], b[1], b[2], b[3], s, rand);

  const hang = s * 0.02, rb = s * 0.022;
  const adorno = (b, t, grad) => {
    const [px, py] = pr(b[0], b[1], b[2], b[3], t);
    return bola(px, py + hang + rb * 1.18, rb, grad, hang);
  };
  const adornos =
    adorno(L1, 0.5, 'bRed') + adorno(L1, 0.8, 'bGold') + adorno(L2, 0.65, 'bBlue') +
    adorno(R1, 0.5, 'bBlue') + adorno(R1, 0.8, 'bRed') + adorno(R2, 0.65, 'bGold');

  // Montículo de nieve
  const driftH = s * 0.06;
  const ptsFront = [], ptsBack = [];
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const x = (w * i) / steps;
    const u = x / w;
    const yF = h - driftH - Math.sin(u * Math.PI * 3) * driftH * 0.35 - Math.sin(u * Math.PI * 7 + 1) * driftH * 0.15;
    const yB = h - driftH * 1.5 - Math.sin(u * Math.PI * 2.2 + 2) * driftH * 0.3;
    ptsFront.push(`${f(x)} ${f(yF)}`);
    ptsBack.push(`${f(x)} ${f(yB)}`);
  }
  const driftFront = `M0 ${h} L${ptsFront.join(' L')} L${w} ${h} Z`;
  const driftBack = `M0 ${h} L${ptsBack.join(' L')} L${w} ${h} Z`;

  // Cinta con texto
  const bh = s * 0.08, bw = w * 0.62;
  const cx = w / 2, cyR = h - driftH * 1.05 - bh * 0.1;
  const x0r = cx - bw / 2, x1r = cx + bw / 2;
  const cinta = `
    <polygon points="${f(x0r - bh * 1.1)},${f(cyR - bh * 0.35)} ${f(x0r + bh * 0.3)},${f(cyR - bh * 0.35)} ${f(x0r + bh * 0.3)},${f(cyR + bh * 0.65)} ${f(x0r - bh * 1.1)},${f(cyR + bh * 0.65)} ${f(x0r - bh * 0.7)},${f(cyR + bh * 0.15)}" fill="#8a1226"/>
    <polygon points="${f(x1r + bh * 1.1)},${f(cyR - bh * 0.35)} ${f(x1r - bh * 0.3)},${f(cyR - bh * 0.35)} ${f(x1r - bh * 0.3)},${f(cyR + bh * 0.65)} ${f(x1r + bh * 1.1)},${f(cyR + bh * 0.65)} ${f(x1r + bh * 0.7)},${f(cyR + bh * 0.15)}" fill="#8a1226"/>
    <polygon points="${f(x0r)},${f(cyR + bh / 2)} ${f(x0r + bh * 0.3)},${f(cyR + bh / 2)} ${f(x0r + bh * 0.3)},${f(cyR + bh * 0.65)}" fill="#4a0612"/>
    <polygon points="${f(x1r)},${f(cyR + bh / 2)} ${f(x1r - bh * 0.3)},${f(cyR + bh / 2)} ${f(x1r - bh * 0.3)},${f(cyR + bh * 0.65)}" fill="#4a0612"/>
    <rect x="${f(x0r)}" y="${f(cyR - bh / 2)}" width="${f(bw)}" height="${f(bh)}" fill="url(#ribbon)" stroke="#f2d48a" stroke-width="${f(Math.max(1.5, s * 0.0035))}"/>
    <text x="${f(cx + 1.5)}" y="${f(cyR + 2)}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-weight="bold" font-size="${f(bh * 0.52)}" letter-spacing="${f(bh * 0.06)}" fill="#3a0510" opacity=".55">FELIZ NAVIDAD</text>
    <text x="${f(cx)}" y="${f(cyR)}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-weight="bold" font-size="${f(bh * 0.52)}" letter-spacing="${f(bh * 0.06)}" fill="#fff3ce">FELIZ NAVIDAD</text>`;

  // Acebo en las esquinas inferiores
  const acebo = aceboEsquina(s * 0.07, h - s * 0.075, s, false) + aceboEsquina(w - s * 0.07, h - s * 0.075, s, true);

  const m1 = s * 0.012, m2 = s * 0.026;

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff1a6"/><stop offset=".45" stop-color="#c28a28"/>
        <stop offset=".7" stop-color="#fff0b0"/><stop offset="1" stop-color="#a66b16"/>
      </linearGradient>
      <linearGradient id="ribbon" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e03040"/><stop offset="1" stop-color="#8a1226"/>
      </linearGradient>
      <linearGradient id="holly" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#46b86b"/><stop offset="1" stop-color="#145a2c"/>
      </linearGradient>
      <linearGradient id="snowDrift" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6e6f5"/>
      </linearGradient>
      <linearGradient id="topWarm" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffb347" stop-opacity=".30"/>
        <stop offset=".4" stop-color="#ffb347" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="vig" cx=".5" cy=".5" r=".72">
        <stop offset=".55" stop-color="#0a1e3c" stop-opacity="0"/>
        <stop offset="1" stop-color="#0a1e3c" stop-opacity=".5"/>
      </radialGradient>
      <radialGradient id="berry" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#ff7a7a"/><stop offset=".55" stop-color="#d4202f"/><stop offset="1" stop-color="#7a0a1a"/>
      </radialGradient>
      <radialGradient id="bRed" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#ff8a8a"/><stop offset=".5" stop-color="#d4202f"/><stop offset="1" stop-color="#6e0a18"/>
      </radialGradient>
      <radialGradient id="bGold" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#d9a628"/><stop offset="1" stop-color="#7a5410"/>
      </radialGradient>
      <radialGradient id="bBlue" cx=".35" cy=".3" r=".8">
        <stop offset="0" stop-color="#b8e4ff"/><stop offset=".5" stop-color="#2f86d6"/><stop offset="1" stop-color="#123a73"/>
      </radialGradient>
      <radialGradient id="sparkGlow">
        <stop offset="0" stop-color="#fff8d6" stop-opacity=".8"/><stop offset="1" stop-color="#fff8d6" stop-opacity="0"/>
      </radialGradient>
      ${colores.map((c, i) => `<radialGradient id="glow${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}
      <filter id="blurB" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">
        <feGaussianBlur stdDeviation="${f(s * 0.014)}"/>
      </filter>
      <filter id="blurS" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">
        <feGaussianBlur stdDeviation="${f(Math.max(1.5, s * 0.004))}"/>
      </filter>
    </defs>

    <rect width="${w}" height="${h}" fill="url(#vig)"/>
    <rect width="${w}" height="${h}" fill="url(#topWarm)"/>
    <g filter="url(#blurB)">${bokeh}</g>

    <rect x="${f(m1)}" y="${f(m1)}" width="${f(w - 2 * m1)}" height="${f(h - 2 * m1)}" rx="${f(s * 0.03)}" fill="none" stroke="url(#gold)" stroke-width="${f(Math.max(3, s * 0.007))}"/>
    <rect x="${f(m2)}" y="${f(m2)}" width="${f(w - 2 * m2)}" height="${f(h - 2 * m2)}" rx="${f(s * 0.022)}" fill="none" stroke="#fff1c4" stroke-opacity=".6" stroke-width="${f(Math.max(1.5, s * 0.0015))}" stroke-dasharray="${f(s * 0.006)} ${f(s * 0.01)}"/>

    ${nieveChica}
    ${nieveMedia}
    ${copos}

    ${cable}
    ${bombillos}

    ${ramas}
    ${adornos}

    <path d="${driftBack}" fill="#cfe0f1" opacity=".8"/>
    <path d="${driftFront}" fill="url(#snowDrift)"/>
    ${cinta}
    ${acebo}

    <g filter="url(#blurS)">${nieveGrande}</g>
    ${destellos}
  </svg>`;

  return sharp(base)
    .modulate({ brightness: 1.04, saturation: 1.15 })
    .composite([{ input: Buffer.from(svg) }])
    .png()
    .toBuffer();
}

export async function ponerSantaHat(buffer) {
  const { base, width: w, height: h } = await prepararImagen(buffer);

  // Tamaño adaptado a las dimensiones de la fotografía.
  const hatWidth = Math.round(Math.min(w * 0.78, h * 0.78));
  const hatHeight = Math.round(hatWidth * 0.716);

  const x = Math.round((w - hatWidth) / 2);
  const y = Math.round(h * 0.035);

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg"
    width="600" height="430" viewBox="0 0 600 430">

    <defs>
      <linearGradient id="red" x1="0" y1="0" x2=".8" y2="1">
        <stop offset="0" stop-color="#ff5555"/>
        <stop offset=".35" stop-color="#e51c30"/>
        <stop offset=".75" stop-color="#b90022"/>
        <stop offset="1" stop-color="#790b20"/>
      </linearGradient>

      <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff"/>
        <stop offset=".5" stop-color="#f5f2eb"/>
        <stop offset="1" stop-color="#cfcac3"/>
      </linearGradient>

      <radialGradient id="pom" cx=".3" cy=".25" r=".8">
        <stop offset="0" stop-color="#fff"/>
        <stop offset=".65" stop-color="#f6f4ed"/>
        <stop offset="1" stop-color="#c9c5be"/>
      </radialGradient>

      <filter id="shadow" x="-30%" y="-30%" width="160%" height="170%">
        <feGaussianBlur stdDeviation="9"/>
      </filter>

      <pattern id="texture" width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="4" r="1.3" fill="#fff" opacity=".12"/>
        <circle cx="10" cy="11" r="1" fill="#55000c" opacity=".12"/>
      </pattern>
    </defs>

    <!-- Sombra -->
    <path d="M35 333 Q270 365 560 313"
      stroke="#000" stroke-width="35" opacity=".3"
      filter="url(#shadow)" fill="none"/>

    <!-- Cuerpo del gorro -->
    <path d="
      M48 323
      C95 240 190 133 365 38
      C435 0 505 15 533 58
      C565 112 516 174 540 245
      C550 281 565 302 577 321
      C410 359 198 372 48 323 Z"
      fill="url(#red)" stroke="#850b20" stroke-width="8"/>

    <!-- Brillo del tejido -->
    <path d="
      M82 307
      C165 208 265 113 407 45
      C316 135 212 237 145 326 Z"
      fill="#ffaaaa" opacity=".18"/>

    <path d="
      M48 323
      C95 240 190 133 365 38
      C435 0 505 15 533 58
      C565 112 516 174 540 245
      C550 281 565 302 577 321
      C410 359 198 372 48 323 Z"
      fill="url(#texture)"/>

    <!-- Costuras decorativas -->
    <path d="M125 296 Q280 128 463 57"
      stroke="#ffb0a8" stroke-width="4"
      stroke-dasharray="8 13" opacity=".55" fill="none"/>

    <!-- Borde de pelo -->
    <path d="
      M37 315
      Q57 287 85 307
      Q111 280 139 305
      Q169 281 196 303
      Q224 278 252 301
      Q281 276 310 299
      Q342 273 369 297
      Q400 273 426 295
      Q459 270 486 295
      Q523 275 545 299
      Q574 286 590 320
      Q580 357 551 360
      Q526 382 497 359
      Q468 386 438 361
      Q406 385 378 362
      Q345 386 316 361
      Q284 385 253 360
      Q221 382 192 358
      Q161 379 131 351
      Q99 370 75 344
      Q44 354 37 315 Z"
      fill="url(#fur)" stroke="#d5d0c7" stroke-width="6"/>

    <!-- Textura afelpada -->
    <path d="M55 322 Q300 372 572 320"
      stroke="#fff" stroke-width="9" opacity=".8"
      stroke-linecap="round" fill="none"/>

    <path d="M75 339 Q300 387 548 341"
      stroke="#c4beb5" stroke-width="5"
      stroke-dasharray="5 12" fill="none" opacity=".65"/>

    <!-- Pompón -->
    <circle cx="531" cy="54" r="49"
      fill="url(#pom)" stroke="#d7d2ca" stroke-width="6"/>

    <g fill="#fff" opacity=".8">
      <circle cx="509" cy="29" r="12"/>
      <circle cx="551" cy="30" r="13"/>
      <circle cx="520" cy="69" r="14"/>
      <circle cx="550" cy="71" r="11"/>
      <circle cx="536" cy="48" r="13"/>
    </g>

    <!-- Brillo final -->
    <path d="M150 258 Q265 135 395 69"
      stroke="#fff" stroke-width="8" opacity=".22"
      stroke-linecap="round" fill="none"/>
  </svg>`;

  const hat = await sharp(Buffer.from(svg))
    .resize(hatWidth, hatHeight)
    .png()
    .toBuffer();

  return sharp(base)
    .composite([{ input: hat, left: x, top: y }])
    .png()
    .toBuffer();
}
