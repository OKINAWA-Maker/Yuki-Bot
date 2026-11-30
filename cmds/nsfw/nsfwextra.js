import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import db from '#db';
import { getUrl } from '../../lib/nsfwSources.js';

const run = promisify(execFile);
const symbols = ['(⁠◠⁠‿⁠◕⁠)', '˃͈◡˂͈', '૮(˶ᵔᵕᵔ˶)ა', '(づ｡◕‿‿◕｡)づ', '(✿◡‿◡)', '(*≧ω≦)', '(✧ω✧)', '✿(◕ ‿◕)✿', '(✪ω✪)', '(•̀ᴗ•́)و ̑̑'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// id: [[comandos], descripción del menú, fuente, clave]
const I = {"nekogif":[["nekogif","gifneko"],"Gif NSFW (+18) de chicas neko","purrbot","neko/gif"],"gasm":[["gasm","orgasmo"],"Imagen NSFW (+18) de orgasmo","nekoslife","gasm"],"femdom":[["femdom","dominatriz"],"Imagen NSFW (+18) femdom","danbooru","femdom"],"ahegao":[["ahegao"],"Imagen NSFW (+18) de ahegao","danbooru","ahegao"],"netorare":[["netorare","ntr"],"Imagen NSFW (+18) de netorare","danbooru","netorare"],"milf":[["milf"],"Imagen NSFW (+18) de mujeres maduras","danbooru","mature_female"],"pantyhose":[["pantyhose","pantimedias"],"Imagen NSFW (+18) con pantimedias","danbooru","pantyhose"],"thighhighs":[["thighhighs","mediasaltas"],"Imagen NSFW (+18) con medias altas","danbooru","thighhighs"],"glasses":[["glasses","lentes"],"Imagen NSFW (+18) con lentes","danbooru","glasses"],"uniform":[["uniform","uniforme"],"Imagen NSFW (+18) con uniforme","danbooru","school_uniform"],"maid":[["maid","sirvienta"],"Imagen NSFW (+18) de sirvientas","danbooru","maid"],"bikini":[["bikini"],"Imagen NSFW (+18) en bikini","danbooru","bikini"],"bunny":[["bunny","conejita"],"Imagen NSFW (+18) de conejitas","danbooru","playboy_bunny"],"nurse":[["nurse","enfermera"],"Imagen NSFW (+18) de enfermeras","danbooru","nurse"]};

export const menuEntries = Object.keys(I).map((k) => ({
  command: I[k][0].slice(0, 3),
  description: I[k][1],
}));

async function gifToMp4(buffer) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const input = path.join(os.tmpdir(), `nx_${id}.gif`);
  const output = path.join(os.tmpdir(), `nx_${id}.mp4`);
  fs.writeFileSync(input, buffer);
  try {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, '-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', output], { timeout: 30000 });
    return fs.readFileSync(output);
  } finally {
    fs.rmSync(input, { force: true });
    fs.rmSync(output, { force: true });
  }
}

// Descarga el archivo aquí mismo; si el link está roto, prueba con otro
async function getMedia(id) {
  const [, , src, key] = I[id];
  let last = 'sin respuesta';
  for (let i = 0; i < 4; i++) {
    try {
      const url = await getUrl(src === 'danbooru' && i % 2 === 0 ? 'r34img' : src, key);
      const file = await fetch(url, { headers: { 'User-Agent': 'YukiBot/1.0' }, signal: AbortSignal.timeout(25000) });
      if (!file.ok) { last = 'descarga HTTP ' + file.status; continue; }
      const type = file.headers.get('content-type') || '';
      if (!type.startsWith('image/') && !type.startsWith('video/')) continue;
      return { buffer: Buffer.from(await file.arrayBuffer()), type };
    } catch (e) { last = e.message; }
  }
  throw new Error('No pude conseguir un archivo que cargue (' + last + ')');
}

export default {
  command: Object.values(I).flatMap((r) => r[0]),
  category: 'nsfw',
  description: 'Contenido NSFW extra.',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const chat = db.getChat(msg.chat);
    if (!chat.nsfw) return msg.reply(`ꕥ El contenido *NSFW* está desactivado en este grupo.\n\nUn *administrador* puede activarlo con el comando:\n» *${usedPrefix}nsfw on*`);
    const id = Object.keys(I).find((k) => I[k][0].includes(command));
    if (!id) return;
    try {
      const { buffer, type } = await getMedia(id);
      const caption = `> ₊·✿ *${I[id][0][0]}* ${pick(symbols)}.`;
      if (type.includes('gif')) {
        const video = await gifToMp4(buffer);
        await sock.sendMessage(msg.chat, { video, gifPlayback: true, caption }, { quoted: msg });
      } else if (type.startsWith('video/')) {
        await sock.sendMessage(msg.chat, { video: buffer, gifPlayback: true, caption }, { quoted: msg });
      } else {
        await sock.sendMessage(msg.chat, { image: buffer, caption }, { quoted: msg });
      }
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
