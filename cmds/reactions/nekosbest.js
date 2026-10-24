import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fetch from 'node-fetch';
import db from '#db';

const run = promisify(execFile);
const symbols = ['(⁠◠⁠‿⁠◕⁠)', '˃͈◡˂͈', '૮(˶ᵔᵕᵔ˶)ა', '(づ｡◕‿‿◕｡)づ', '(✿◡‿◡)', '(*≧ω≦)', '(✧ω✧)', '✿(◕ ‿◕)✿', '(✪ω✪)', '(•̀ᴗ•́)و ̑̑'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// categoría de nekos.best: [[comandos], descripción del menú, texto solo, texto con alguien]
const R = {
  facepalm: [['facepalm'], 'Taparte la cara de la vergüenza', 'se tapó la cara de la vergüenza.', 'se dio un facepalm por culpa de'],
  shrug: [['shrug', 'encogerse'], 'Encogerte de hombros', 'se encogió de hombros.', 'se encogió de hombros ante'],
  yawn: [['yawn', 'bostezar'], 'Bostezar de sueño', 'está bostezando del sueño.', 'bosteza frente a'],
  nod: [['nod', 'asentir'], 'Asentir con la cabeza', 'asiente con la cabeza.', 'asiente de acuerdo con'],
  thumbsup: [['thumbsup', 'pulgar'], 'Levantar el pulgar', 'levantó el pulgar.', 'le dio un pulgar arriba a'],
  handshake: [['handshake', 'apreton'], 'Estrechar la mano', 'se estrechó la mano frente al espejo.', 'le estrechó la mano a'],
  baka: [['baka', 'tonto'], 'Decir baka', 'grita «¡baka!» al aire.', 'le dijo baka a'],
  feed: [['feed', 'darcomida'], 'Dar de comer', 'se está dando de comer.', 'le está dando de comer a'],
  peck: [['peck', 'piquito'], 'Dar un piquito', 'mandó un besito rápido al aire.', 'le dio un piquito a'],
  yeet: [['yeet', 'lanzar'], 'Lanzar por los aires', 'lanzó algo muy lejos.', 'lanzó por los aires a'],
  lurk: [['lurk', 'acechar'], 'Acechar', 'acecha desde las sombras.', 'está acechando a'],
  shoot: [['shoot', 'disparar'], 'Disparar', 'disparó al aire.', 'le disparó a'],
};

export const menuEntries = Object.keys(R).map((k) => ({
  command: R[k][0].slice(0, 3),
  description: R[k][1],
  usage: '<mention>',
}));

async function gifToMp4(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`GIF ${res.status}`);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const input = path.join(os.tmpdir(), `nb_${id}.gif`);
  const output = path.join(os.tmpdir(), `nb_${id}.mp4`);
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
  category: 'anime',
  description: 'Reacciones de anime (nekos.best).',
  usage: '<mention>',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const key = Object.keys(R).find((k) => R[k][0].includes(command));
    if (!key) return;
    const who = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    const fromName = db.getUser(msg.sender)?.name || '@' + msg.sender.split('@')[0];
    const toName = db.getUser(who)?.name || '@' + who.split('@')[0];
    const [, , solo, con] = R[key];
    let caption = who !== msg.sender
      ? `\`${fromName}.\` ${con} \`${toName}.\` ${pick(symbols)}.`
      : `\`${fromName}\` ${solo} ${pick(symbols)}.`;
    try {
      let video, lastError;
      for (let i = 0; i < 4 && !video; i++) {
        try {
          const res = await fetch(`https://nekos.best/api/v2/${key}`, { signal: AbortSignal.timeout(15000) });
          if (!res.ok) throw new Error(`nekos.best ${res.status}`);
          const json = await res.json();
          const item = json?.results?.[0];
          if (!item?.url) throw new Error('Sin resultado de la API.');
          video = await gifToMp4(item.url);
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
