import axios from 'axios';
import { jidNormalizedUser } from 'baileys';
import db from '#db';

const lib = await import('@napi-rs/canvas').catch(() => import('canvas'));
const { createCanvas, loadImage } = lib.createCanvas ? lib : lib.default;

const CHATGPT_API = 'https://api.alyacore.xyz/ai/chatgpt';
const CHATGPT_KEY = 'Duarte-zz12';

async function getProfilePic(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, 'image');
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    return await loadImage(Buffer.from(await res.arrayBuffer()));
  } catch {
    return null;
  }
}

function drawCircleAvatar(ctx, img, x, y, size) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (img) {
    ctx.drawImage(img, x, y, size, size);
  } else {
    ctx.fillStyle = '#555';
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}

async function generateComment(percent) {
  const prompt = `
Genera UN comentario corto y divertido sobre un ship romántico.

Porcentaje de compatibilidad: ${percent}%

Reglas obligatorias:
- Devuelve solamente UNA frase.
- Máximo 15 palabras.
- Debe ser un comentario natural sobre el porcentaje.
- No menciones que eres una IA.
- No uses nombres propios.
- No inventes datos sobre las personas.
- No digas "random", "aleatorio" ni "según la IA".
- No repitas frases típicas como "son el uno para el otro".
- Puedes ser coqueto, gracioso, dramático o sarcástico dependiendo del porcentaje.
- El comentario debe tener sentido específicamente con ${percent}%.
- No pongas comillas.
`;
  try {
    const { data } = await axios.get(CHATGPT_API, { params: { text: prompt, key: CHATGPT_KEY }, timeout: 15000 });
    if (data?.status && data?.result) {
      return String(data.result).replace(/[\r\n]+/g, ' ').replace(/^["'“”]+|["'“”]+$/g, '').trim().slice(0, 180);
    }
  } catch {}
  if (percent >= 80) return 'Aquí ya hay demasiado cariño como para fingir que no pasa nada.';
  if (percent >= 50) return 'Hay química, pero todavía necesitan ver qué hacen con ella.';
  if (percent >= 20) return 'Hay algo, aunque Cupido claramente está trabajando a medias.';
  return 'Cupido vio esto y decidió tomarse el día libre.';
}

export default {
  command: ['ship'],
  category: 'reacciones',
  description: 'Genera una tarjeta de compatibilidad entre dos usuarios.',
  usage: '<mention> <mention>',
  run: async ({ msg, sock, usedPrefix, command, participants, groupMetadata }) => {
    try {
      if (!msg.isGroup) return msg.reply('《✧》 Este comando solo funciona en grupos.');

      const mentioned = msg.mentionedJid || [];
      const quotedParticipant = msg.quoted?.sender || null;
      let userA;
      let userB;

      if (mentioned.length >= 2) {
        userA = jidNormalizedUser(mentioned[0]);
        userB = jidNormalizedUser(mentioned[1]);
      } else if (mentioned.length === 1) {
        userA = jidNormalizedUser(msg.sender);
        userB = jidNormalizedUser(mentioned[0]);
      } else if (quotedParticipant) {
        userA = jidNormalizedUser(msg.sender);
        userB = jidNormalizedUser(quotedParticipant);
      } else {
        const list = participants || groupMetadata?.participants || [];
        const botJid = jidNormalizedUser(sock.user?.id || '');
        const members = list
          .map((p) => jidNormalizedUser(p.id || p.jid || ''))
          .filter(Boolean)
          .filter((jid) => jid !== botJid);
        if (members.length < 2) return msg.reply('₊·✿ No hay suficientes miembros para hacer un ship.');
        const shuffled = [...members].sort(() => Math.random() - 0.5);
        userA = shuffled[0];
        userB = shuffled.find((jid) => jid !== userA) || shuffled[1];
      }

      if (!userA || !userB) return msg.reply('₊·✿ No pude seleccionar a las dos personas.');
      if (userA === userB) return msg.reply('₊·✿ No puedes hacer ship con la misma persona.');

      const width = 800;
      const height = 400;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');

      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#ff6a88');
      gradient.addColorStop(1, '#ff99ac');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      const avatarSize = 260;
      const avatarY = (height - avatarSize) / 2;
      const [imgA, imgB] = await Promise.all([getProfilePic(sock, userA), getProfilePic(sock, userB)]);

      ctx.lineWidth = 8;
      ctx.strokeStyle = '#ffffff';

      drawCircleAvatar(ctx, imgA, 40, avatarY, avatarSize);
      ctx.beginPath();
      ctx.arc(40 + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.stroke();

      const rightX = width - avatarSize - 40;
      drawCircleAvatar(ctx, imgB, rightX, avatarY, avatarSize);
      ctx.beginPath();
      ctx.arc(rightX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.stroke();

      const percent = Math.floor(Math.random() * 101);

      ctx.font = 'bold 100px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('❤', width / 2, height / 2 - 20);
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText(`${percent}%`, width / 2, height / 2 + 70);

      const barWidth = 260;
      const barHeight = 24;
      const barX = (width - barWidth) / 2;
      const barY = height - 60;
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(barX, barY, barWidth, barHeight);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(barX, barY, (barWidth * percent) / 100, barHeight);

      const buffer = canvas.toBuffer('image/png');
      const numA = userA.split('@')[0];
      const numB = userB.split('@')[0];
      const comment = await generateComment(percent);

      await sock.sendMessage(
        msg.chat,
        {
          image: buffer,
          caption: `₊·✿ ${comment}\n\n@${numA}  ♡  @${numB}\n> ₊·❀ 𝖢𝗈𝗆𝗉𝖺𝗍𝗂𝖻𝗂𝗅𝗂𝖽𝖺𝖽 » *${percent}%*`,
          mentions: [userA, userB],
          contextInfo: {
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: '120363426952208607@newsletter',
              serverMessageId: '0',
              newsletterName: 'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐  ✿'
            }
          }
        },
        { quoted: msg }
      );
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  }
};
