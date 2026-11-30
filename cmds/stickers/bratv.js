import { bratVid } from 'brat-canvas/video';
import fs from 'fs';
import { getStickerMetadata } from './stickerMetadata.js';

const MAX_DURATION = 5.5;
const LAST_FRAME_DURATION = 0.3;
const MIN_FRAME_DURATION = 0.03;
const MAX_FRAME_DURATION = 0.7;

function getFrameDuration(text) {
  const wordCount = text.trim().split(/\s+/).length;
  const available = MAX_DURATION - LAST_FRAME_DURATION;
  const perWord = available / wordCount;

  return Math.min(
    MAX_FRAME_DURATION,
    Math.max(MIN_FRAME_DURATION, perWord)
  );
}

export default {
  command: ['bratv'],
  category: 'stickers',
  description: 'Crear un video-sticker estilo brat.',

  run: async ({ msg, sock, usedPrefix, command, text }) => {
    let tmpFile;

    try {
      text = msg.quoted?.text || text;

      if (!text) {
        return sock.reply(
          msg.chat,
          '《✧》 Por favor, responde a un mensaje o ingresa un texto para crear el Sticker.',
          msg
        );
      }

      await msg.react('🕒');

      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';

      const {
        packname: texto1,
        author: texto2
      } = await getStickerMetadata(msg, sock, botId);

      const frameDuration = getFrameDuration(text);

      const videoBuffer = await bratVid(text, {
        outputFormat: 'mp4',
        fast_progress: true,
        lyric: {
          frameDuration,
          lastFrameDuration: LAST_FRAME_DURATION
        }
      });

      if (!fs.existsSync('./tmp')) {
        fs.mkdirSync('./tmp', { recursive: true });
      }

      tmpFile = `./tmp/bratv-${Date.now()}.mp4`;

      fs.writeFileSync(tmpFile, videoBuffer);

      await sock.sendVideoAsSticker(
        msg.chat,
        tmpFile,
        msg,
        {
          packname: texto1,
          author: texto2
        }
      );

      await msg.react('✔️');

    } catch (e) {
      await msg.react('✖️');

      return msg.reply(
        `> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`
      );

    } finally {
      if (tmpFile && fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    }
  }
};
