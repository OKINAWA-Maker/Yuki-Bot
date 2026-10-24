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

// id: [[comandos], descripción del menú, texto solo, texto con alguien, tag]
const I = {"missionary":[["missionary","misionero"],"Reacción NSFW (+18): misionero","está imaginando algo muy travieso.","se acomodó en misionero con","missionary"],"doggystyle":[["doggy","perrito"],"Reacción NSFW (+18): perrito","está imaginando algo muy travieso.","puso de perra a","doggystyle"],"cowgirl":[["cowgirl","vaquera"],"Reacción NSFW (+18): vaquera","está imaginando algo muy travieso.","se montó encima de","cowgirl_position"],"reversecowgirl":[["reversecowgirl","vaquerainversa"],"Reacción NSFW (+18): vaquera inversa","está imaginando algo muy travieso.","se montó al revés sobre","reverse_cowgirl_position"],"matingpress":[["matingpress","prensa"],"Reacción NSFW (+18): mating press","está imaginando algo muy travieso.","se puso muy intenso con","mating_press"],"pronebone":[["pronebone","bocaabajo"],"Reacción NSFW (+18): boca abajo","está imaginando algo muy travieso.","se echó boca abajo con","prone_bone"],"fullnelson":[["fullnelson","sujetar"],"Reacción NSFW (+18): full nelson","está imaginando algo muy travieso.","sujetó con fuerza a","full_nelson"],"standing":[["standing","depie"],"Reacción NSFW (+18): de pie","está imaginando algo muy travieso.","lo hizo de pie con","standing_sex"],"doublepen":[["doublepen","doble"],"Reacción NSFW (+18): doble","está imaginando algo muy travieso.","armó algo doble con","double_penetration"],"spitroast":[["spitroast","brocheta"],"Reacción NSFW (+18): brocheta","está imaginando algo muy travieso.","armó una brocheta con","spitroast"],"clothedsex":[["clothedsex","conropa"],"Reacción NSFW (+18): con ropa","está imaginando algo muy travieso.","no esperó a desvestirse con","clothed_sex"],"suspended":[["suspended","alzado"],"Reacción NSFW (+18): en el aire","está imaginando algo muy travieso.","levantó en brazos a","suspended_congress"]};

export const menuEntries = Object.keys(I).map((k) => ({
  command: I[k][0].slice(0, 3),
  description: I[k][1],
  usage: '<mention>',
}));

async function gifToMp4(buffer) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const input = path.join(os.tmpdir(), `ac_${id}.gif`);
  const output = path.join(os.tmpdir(), `ac_${id}.mp4`);
  fs.writeFileSync(input, buffer);
  try {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, '-an', '-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', "scale='min(480,iw)':-2", '-crf', '26', output], { timeout: 60000 });
    return fs.readFileSync(output);
  } finally {
    fs.rmSync(input, { force: true });
    fs.rmSync(output, { force: true });
  }
}

// Descarga el gif aquí mismo; si el link está roto, prueba con otro
async function getGif(tag) {
  let last = 'sin respuesta';
  for (let i = 0; i < 3; i++) {
    try {
      const url = await getUrl('dangif', tag);
      const file = await fetch(url, { headers: { 'User-Agent': 'YukiBot/1.0' }, signal: AbortSignal.timeout(45000) });
      if (!file.ok) { last = 'descarga HTTP ' + file.status; continue; }
      if (!(file.headers.get('content-type') || '').includes('gif')) { last = 'el archivo no era un gif'; continue; }
      return Buffer.from(await file.arrayBuffer());
    } catch (e) {
      last = e.message;
    }
  }
  throw new Error('No pude conseguir un gif (' + last + ')');
}

export default {
  command: Object.values(I).flatMap((r) => r[0]),
  category: 'nsfw',
  description: 'Reacciones NSFW de acción entre usuarios.',
  usage: '<mention>',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const chat = db.getChat(msg.chat);
    if (!chat.nsfw) return msg.reply(`ꕥ El contenido *NSFW* está desactivado en este grupo.\n\nUn *administrador* puede activarlo con el comando:\n» *${usedPrefix}nsfw on*`);
    const id = Object.keys(I).find((k) => I[k][0].includes(command));
    if (!id) return;
    const who = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    const fromName = db.getUser(msg.sender)?.name || '@' + msg.sender.split('@')[0];
    const toName = db.getUser(who)?.name || '@' + who.split('@')[0];
    const [, , solo, con, tag] = I[id];
    const caption = who !== msg.sender
      ? `\`${fromName}\` ${con} \`${toName}.\` ${pick(symbols)}.`
      : `\`${fromName}\` ${solo} ${pick(symbols)}.`;
    try {
      const gif = await getGif(tag);
      const video = await gifToMp4(gif);
      await sock.sendMessage(msg.chat, { video, gifPlayback: true, caption, mentions: [who, msg.sender] }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
