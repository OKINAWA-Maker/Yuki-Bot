import fs from 'fs';
import db from '#db';

const dir = new URL('../../media/throwtomato/', import.meta.url);
const symbols = ['(⁠◠⁠‿⁠◕⁠)', '˃͈◡˂͈', '૮(˶ᵔᵕᵔ˶)ა', '(づ｡◕‿‿◕｡)づ', '(✿◡‿◡)', '(*≧ω≦)', '(✧ω✧)', '✿(◕ ‿◕)✿', '(✪ω✪)', '(•̀ᴗ•́)و ̑̑'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const textos = {
  solo: ['lanzó un tomate al aire.', 'se puso a lanzar tomates sin razón.', 'lanzó un tomate con mucha puntería… a la nada.'],
  con: ['le lanzó un tomate a', 'le estampó un tomate a', 'le tiró un tomatazo a'],
};

export default {
  command: ['throwtomato', 'tomate', 'lanzartomate'],
  category: 'reactions',
  description: 'Lanza un tomate (solo o a alguien citado o mencionado).',
  usage: '<mention>',
  run: async ({ msg, sock, usedPrefix, command }) => {
    try {
      const gifs = fs.readdirSync(dir).filter((f) => f.endsWith('.mp4'));
      if (!gifs.length) throw new Error('No hay gifs en media/throwtomato');
      const who = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
      const fromName = db.getUser(msg.sender)?.name || '@' + msg.sender.split('@')[0];
      const toName = db.getUser(who)?.name || '@' + who.split('@')[0];
      const caption = who !== msg.sender
        ? `\`${fromName}.\` ${pick(textos.con)} \`${toName}.\` ${pick(symbols)}.`
        : `\`${fromName}\` ${pick(textos.solo)} ${pick(symbols)}.`;
      const file = new URL(pick(gifs), dir);
      await sock.sendMessage(msg.chat, { video: fs.readFileSync(file), gifPlayback: true, caption, mentions: [who, msg.sender] }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
