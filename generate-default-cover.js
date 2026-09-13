import { createCanvas } from 'canvas';
import fs from 'fs';

const W = 900, H = 500;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

const gradient = ctx.createLinearGradient(0, 0, W, H);
gradient.addColorStop(0, '#ff8fc7');
gradient.addColorStop(1, '#6a5acd');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, W, H);

fs.writeFileSync('assets/default-cover.jpg', canvas.toBuffer('image/jpeg'));
console.log('✓ default-cover.jpg generado');
