import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fetch from 'node-fetch';
import db from '#db';
import { esOwner, MSG_OWNER } from '../../lib/nsfwOwner.js';

const run = promisify(execFile);
const symbols = ['(⁠◠⁠‿⁠◕⁠)', '˃͈◡˂͈', '૮(˶ᵔᵕᵔ˶)ა', '(づ｡◕‿‿◕｡)づ', '(✿◡‿◡)', '(*≧ω≦)', '(✧ω✧)', '✿(◕ ‿◕)✿', '(✪ω✪)', '(•̀ᴗ•́)و ̑̑'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// clave: [[comandos], descripción del menú, texto solo, texto con alguien, categorías de PurrBot]
const R = {
  solo: [['solo', 'solitario'], 'Reacción NSFW (+18) en solitario', 'se está dando placer a sí mismo.', 'se está dando placer mientras mira a', ['solo']],
  trio: [['threesome', 'trio'], 'Reacción NSFW (+18) de trío', 'está montando un trío imaginario.', 'está armando un trío con', ['threesome_fff', 'threesome_ffm', 'threesome_mmf']],
};

export const menuEntries = Object.keys(R).map((k) => ({
  command: R[k][0].slice(0, 3),
  description: R[k][1],
  usage: k === 'solo' ? undefined : '<mention>',
}));

async function gifToMp4(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`GIF ${res.status}`);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const input = path.join(os.tmpdir(), `pb_${id}.gif`);
  const output = path.join(os.tmpdir(), `pb_${id}.mp4`);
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
  command: Object.values(R).flatMap((r) => r[0]),
  category: 'nsfw',
  description: 'Reacciones NSFW extra (PurrBot).',
  usage: '<mention>',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const chat = db.getChat(msg.chat);
    if (!chat.nsfw) return msg.reply(`ꕥ El contenido *NSFW* está desactivado en este grupo.\n\nUn *administrador* puede activarlo con el comando:\n» *${usedPrefix}nsfw on*`);
    const key = Object.keys(R).find((k) => R[k][0].includes(command));
    if (!key) return;
    const who = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    if (who !== msg.sender && await esOwner(sock, msg.chat, who)) return msg.reply(MSG_OWNER);
    const fromName = db.getUser(msg.sender)?.name || '@' + msg.sender.split('@')[0];
    const toName = db.getUser(who)?.name || '@' + who.split('@')[0];
    const [, , solo, con, apis] = R[key];
    const caption = who !== msg.sender
      ? `\`${fromName}\` ${con} \`${toName}.\` ${pick(symbols)}.`
      : `\`${fromName}\` ${solo} ${pick(symbols)}.`;
    try {
      const res = await fetch(`https://api.purrbot.site/v2/img/nsfw/${pick(apis)}/gif`, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`PurrBot ${res.status}`);
      const json = await res.json();
      if (json?.error || !json?.link) throw new Error('Sin resultado de la API.');
      const video = await gifToMp4(json.link);
      await sock.sendMessage(msg.chat, { video, gifPlayback: true, caption, mentions: [who, msg.sender] }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
