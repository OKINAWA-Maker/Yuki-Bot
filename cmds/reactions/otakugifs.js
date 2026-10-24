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

// reacción de OtakuGIFS: [[comandos], descripción del menú, texto solo, texto con alguien]
const R = {
  cheers: [['cheers', 'brindar'], 'Brindar', 'brinda por la vida.', 'brinda con'],
  confused: [['confused', 'confundido'], 'Estar confundido', 'no entiende nada.', 'está confundido por'],
  nosebleed: [['nosebleed', 'nariz'], 'Sangrar por la nariz', 'le sangra la nariz.', 'le sangra la nariz por culpa de'],
  pinch: [['pinch', 'pellizcar'], 'Pellizcar', 'se pellizcó para comprobar que no sueña.', 'le pellizcó la mejilla a'],
  sneeze: [['sneeze', 'estornudar'], 'Estornudar', 'estornudó.', 'le estornudó a'],
  sweat: [['sweat', 'sudar'], 'Sudar de nervios', 'está sudando de nervios.', 'suda de nervios por'],
  brofist: [['brofist', 'chocapuños'], 'Chocar los puños', 'chocó puños con su propia sombra.', 'chocó puños con'],
  woah: [['woah', 'wow', 'asombro'], 'Quedarte sin palabras', 'se quedó con la boca abierta.', 'se quedó sin palabras ante'],
  airkiss: [['airkiss', 'besoaire'], 'Lanzar un beso al aire', 'lanzó un beso al aire.', 'le mandó un beso volador a'],
  angrystare: [['angrystare', 'miradafurica'], 'Mirar con furia', 'mira con cara de pocos amigos.', 'le lanza una mirada furiosa a'],
  celebrate: [['celebrate', 'celebrar'], 'Celebrar', 'está celebrando.', 'celebra junto a'],
  cool: [['cool', 'genial'], 'Sentirte genial', 'se siente genial.', 'presume su estilo ante'],
  drool: [['drool', 'babear'], 'Babear', 'se le cae la baba.', 'se le cae la baba por'],
  evillaugh: [['evillaugh', 'risamalvada'], 'Reír como villano', 'suelta una risa malvada.', 'se ríe malvadamente de'],
  headbang: [['headbang', 'headbanging'], 'Hacer headbang', 'está haciendo headbang.', 'hace headbang con'],
  huh: [['huh'], 'Poner cara de «¿eh?»', 'no entendió nada.', 'pone cara de «¿eh?» ante'],
  nervous: [['nervous', 'nervioso'], 'Estar nervioso', 'tiene muchos nervios.', 'tiene nervios por culpa de'],
  nuzzle: [['nuzzle', 'mimitos'], 'Frotarse con cariño', 'se acurruca con cariño.', 'se frota con cariño contra'],
  nyah: [['nyah', 'nya'], 'Hacer «nya~»', 'hace «nya~».', 'le hace «nya~» a'],
  sigh: [['sigh', 'suspirar'], 'Suspirar', 'suspiró.', 'suspiró por culpa de'],
  sip: [['sip', 'beber'], 'Tomar un sorbo', 'toma un sorbo con calma.', 'toma un sorbo mientras mira a'],
  slowclap: [['slowclap', 'aplausolento'], 'Aplaudir lentamente', 'aplaude lentamente.', 'le aplaude lentamente a'],
  smack: [['smack', 'manotazo'], 'Dar un manotazo', 'se dio un manotazo.', 'le dio un manotazo a'],
  sorry: [['sorry', 'perdon'], 'Pedir perdón', 'pide perdón.', 'le pide perdón a'],
  stop: [['stop', 'alto'], 'Decir «¡alto!»', 'dice «¡alto!».', 'le dice «¡alto!» a'],
  surprised: [['surprised', 'sorprendido'], 'Sorprenderse', 'se sorprendió.', 'se sorprendió por'],
  tired: [['tired', 'cansado'], 'Estar sin energía', 'no tiene energía para nada.', 'está sin energía por culpa de'],
  yay: [['yay', 'yupi'], 'Gritar de alegría', 'grita de alegría.', 'celebra con alegría junto a'],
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
  const input = path.join(os.tmpdir(), `og_${id}.gif`);
  const output = path.join(os.tmpdir(), `og_${id}.mp4`);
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
  description: 'Reacciones de anime (OtakuGIFS).',
  usage: '<mention>',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const key = Object.keys(R).find((k) => R[k][0].includes(command));
    if (!key) return;
    const who = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    const fromName = db.getUser(msg.sender)?.name || '@' + msg.sender.split('@')[0];
    const toName = db.getUser(who)?.name || '@' + who.split('@')[0];
    const [, , solo, con] = R[key];
    const caption = who !== msg.sender
      ? `\`${fromName}.\` ${con} \`${toName}.\` ${pick(symbols)}.`
      : `\`${fromName}\` ${solo} ${pick(symbols)}.`;
    try {
      let video, lastError;
      for (let i = 0; i < 4 && !video; i++) {
        try {
          const res = await fetch(`https://api.otakugifs.xyz/gif?reaction=${key}&format=gif`, { signal: AbortSignal.timeout(15000) });
          if (!res.ok) throw new Error(`OtakuGIFS ${res.status}`);
          const json = await res.json();
          const url = json?.url || json?.result || json?.data;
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
