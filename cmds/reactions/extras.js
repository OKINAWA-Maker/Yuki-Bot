import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import https from 'https';
import nodeFetch from 'node-fetch';
// waifu.pics falla en esta red por un certificado self-signed: solo se acepta para ese dominio
const insecureAgent = new https.Agent({ rejectUnauthorized: false });
const WP = { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36', Accept: 'application/json, image/*, */*' };
const fetch = (url, opts = {}) => nodeFetch(url, String(url).includes('waifu.pics') ? { ...opts, agent: insecureAgent, headers: { ...WP, ...(opts.headers || {}) } } : opts);
import db from '#db';

const run = promisify(execFile);
const symbols = ['(⁠◠⁠‿⁠◕⁠)', '˃͈◡˂͈', '૮(˶ᵔᵕᵔ˶)ა', '(づ｡◕‿‿◕｡)づ', '(✿◡‿◡)', '(*≧ω≦)', '(✧ω✧)', '✿(◕ ‿◕)✿', '(✪ω✪)', '(•̀ᴗ•́)و ̑̑'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Reacciones: clave de la API: [[comandos], descripción, texto solo, texto con alguien, fuente]
const R = {
  mad: [['mad', 'furioso'], 'Estar furioso', 'está furioso.', 'está furioso con', 'otaku'],
  shout: [['shout', 'vociferar'], 'Gritar con fuerza', 'gritó con todas sus fuerzas.', 'le gritó con todas sus fuerzas a', 'otaku'],
  no: [['no', 'negar'], 'Decir que no', 'dijo que no.', 'le dijo que no a', 'otaku'],
  yes: [['yes', 'afirmar'], 'Decir que sí', 'dijo que sí.', 'le dijo que sí a', 'otaku'],
};

// Imágenes al azar: clave: [[comandos], descripción, fuente]
const I = {
  kitsune: [['kitsune', 'zorra'], 'Imagen al azar de una kitsune', 'nekosbest'],
  husbando: [['husbando'], 'Imagen al azar de un husbando', 'nekosbest'],
};

export const menuEntries = [
  ...Object.keys(R).map((k) => ({ command: R[k][0].slice(0, 3), description: R[k][1], usage: '<mention>' })),
  ...Object.keys(I).map((k) => ({ command: I[k][0].slice(0, 3), description: I[k][1] })),
];

async function getUrl(src, key) {
  const opts = { signal: AbortSignal.timeout(15000) };
  if (src === 'otaku') {
    const res = await fetch(`https://api.otakugifs.xyz/gif?reaction=${key}&format=gif`, opts);
    if (!res.ok) throw new Error(`OtakuGIFS ${res.status}`);
    const j = await res.json();
    return j?.url || j?.result || j?.data;
  }
  if (src === 'waifupics') {
    const res = await fetch(`https://api.waifu.pics/sfw/${key}`, opts);
    if (!res.ok) throw new Error(`waifu.pics ${res.status}`);
    return (await res.json())?.url;
  }
  const res = await fetch(`https://nekos.best/api/v2/${key}`, opts);
  if (!res.ok) throw new Error(`nekos.best ${res.status}`);
  return (await res.json())?.results?.[0]?.url;
}

async function gifToMp4(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`GIF ${res.status}`);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const input = path.join(os.tmpdir(), `ex_${id}.gif`);
  const output = path.join(os.tmpdir(), `ex_${id}.mp4`);
  fs.writeFileSync(input, Buffer.from(await res.arrayBuffer()));
  try {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, '-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', output], { timeout: 30000 });
    return fs.readFileSync(output);
  } finally {
    fs.rmSync(input, { force: true });
    fs.rmSync(output, { force: true });
  }
}

export default {
  command: [...Object.values(R).flatMap((r) => r[0]), ...Object.values(I).flatMap((r) => r[0])],
  category: 'anime',
  description: 'Reacciones e imágenes de anime extra.',
  usage: '<mention>',
  run: async ({ msg, sock, usedPrefix, command }) => {
    try {
      const imgKey = Object.keys(I).find((k) => I[k][0].includes(command));
      if (imgKey) {
        const url = await getUrl(I[imgKey][2], imgKey);
        if (!url) throw new Error('Sin resultado de la API.');
        return await sock.sendMessage(msg.chat, { image: { url }, caption: `> ₊·✿ Aquí tienes tu imagen de *${imgKey}* ${pick(symbols)}.` }, { quoted: msg });
      }
      const key = Object.keys(R).find((k) => R[k][0].includes(command));
      if (!key) return;
      const who = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
      const fromName = db.getUser(msg.sender)?.name || '@' + msg.sender.split('@')[0];
      const toName = db.getUser(who)?.name || '@' + who.split('@')[0];
      const [, , solo, con, src] = R[key];
      const caption = who !== msg.sender
        ? `\`${fromName}.\` ${con} \`${toName}.\` ${pick(symbols)}.`
        : `\`${fromName}\` ${solo} ${pick(symbols)}.`;
      let video, lastError;
      for (let i = 0; i < 4 && !video; i++) {
        try {
          const url = await getUrl(src, key);
          if (!url) throw new Error('Sin resultado de la API.');
          video = await gifToMp4(url);
        } catch (e) {
          lastError = e;
        }
      }
      if (!video) throw lastError;
      await sock.sendMessage(msg.chat, { video, gifPlayback: true, caption, mentions: [who, msg.sender] }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
