import fetch from 'node-fetch';
import db from '#db';

const symbols = ['(⁠◠⁠‿⁠◕⁠)', '˃͈◡˂͈', '૮(˶ᵔᵕᵔ˶)ა', '(づ｡◕‿‿◕｡)づ', '(✿◡‿◡)', '(*≧ω≦)', '(✧ω✧)', '✿(◕ ‿◕)✿', '(✪ω✪)', '(•̀ᴗ•́)و ̑̑'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// tipo de NekoBot: [[comandos], descripción del menú]
const I = {
  tentacle: [['tentacle', 'tentaculos'], 'Imagen NSFW (+18) de tentáculos'],
  hentai: [['hentai'], 'Imagen NSFW (+18) de hentai al azar'],
  hneko: [['hneko', 'nekohentai'], 'Imagen NSFW (+18) de chicas neko'],
  hkitsune: [['hkitsune', 'kitsunehentai'], 'Imagen NSFW (+18) de kitsunes'],
  hmidriff: [['hmidriff', 'abdomen'], 'Imagen NSFW (+18) de abdomen'],
  hass: [['hass', 'trasero'], 'Imagen NSFW (+18) de trasero'],
  hboobs: [['hboobs', 'pechos'], 'Imagen NSFW (+18) de pechos'],
};

export const menuEntries = Object.keys(I).map((k) => ({
  command: I[k][0].slice(0, 3),
  description: I[k][1],
}));

// Descarga la imagen aquí mismo; si el link está roto, prueba con otra
async function getImage(key) {
  for (let i = 0; i < 5; i++) {
    try {
      const res = await fetch(`https://nekobot.xyz/api/image?type=${key}`, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) continue;
      const json = await res.json();
      if (!json?.success || !json?.message) continue;
      const img = await fetch(json.message, { signal: AbortSignal.timeout(20000) });
      if (!img.ok) continue;
      if (!(img.headers.get('content-type') || '').startsWith('image/')) continue;
      return Buffer.from(await img.arrayBuffer());
    } catch {}
  }
  throw new Error('No pude conseguir una imagen que cargue, intenta de nuevo');
}

export default {
  command: Object.values(I).flatMap((r) => r[0]),
  category: 'nsfw',
  description: 'Imágenes NSFW extra (NekoBot).',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const chat = db.getChat(msg.chat);
    if (!chat.nsfw) return msg.reply(`ꕥ El contenido *NSFW* está desactivado en este grupo.\n\nUn *administrador* puede activarlo con el comando:\n» *${usedPrefix}nsfw on*`);
    const key = Object.keys(I).find((k) => I[k][0].includes(command));
    if (!key) return;
    try {
      const image = await getImage(key);
      await sock.sendMessage(msg.chat, { image, caption: `> ₊·✿ Imagen de *${I[key][0][0]}* ${pick(symbols)}.` }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
