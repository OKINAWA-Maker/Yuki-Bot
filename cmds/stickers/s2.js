import fs from 'fs';
import { spawn } from 'child_process';
import * as baileys from 'baileys';
import { sendSoundSticker, installSoundStickerCodec, downloadSoundSticker } from 'wa-sound-sticker';
import exif from '#core/exif';
import { getStickerMetadata } from './stickerMetadata.js';
const { writeExif } = exif;

if (!globalThis.__soundCodec) { installSoundStickerCodec(baileys.proto); globalThis.__soundCodec = true; }

const MAX_SEC = 14;

const hasAudio = (f) => new Promise((res) => {
  const p = spawn('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', f]);
  let out = '';
  p.stdout.on('data', d => out += d);
  p.on('close', () => res(out.trim().length > 0));
  p.on('error', () => res(true));
});

export default {
  command: ['s2', 'mutesticker'],
  category: 'stickers',
  description: 'Stickers con sonido: s2 y mutesticker.',
  run: async ({ msg, sock, usedPrefix, command }) => {
    let raw;
    try {
      fs.mkdirSync('./tmp', { recursive: true });
      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const { packname, author } = await getStickerMetadata(msg, sock, botId);

      if (command === 's2') {
        const isVid = (m) => /video/.test(((m && (m.msg || m)).mimetype) || '');
        const q = isVid(msg) ? msg : (msg.quoted || msg);
        if (!isVid(q)) return msg.reply(`《✧》 Responde a un video con audio usando *${usedPrefix + command}*`);
        sock.sendMessage(msg.chat, { react: { text: '⏳', key: msg.key } }).catch(() => {});
        raw = `./tmp/s2-${Date.now()}.mp4`;
        fs.writeFileSync(raw, await q.download());
        if (!(await hasAudio(raw))) return msg.reply('《✧》 Ese video no tiene audio.');
        await sendSoundSticker(sock, msg.chat, {
          baileys, filePath: raw, useVideoAudio: true, fit: 'cover',
          maxDurationSec: MAX_SEC, packName: packname, publisher: author,
          emojis: ['🔊'], quoted: msg
        });
        return;
      }

      const q = msg.quoted;
      if (!q) return msg.reply('《✧》 Responde a un sticker con sonido.');
      let buf;
      try { buf = await q.download(); } catch {}
      if (!buf?.length) {
        try { buf = (await downloadSoundSticker(q.fakeObj || q)).stickerBuffer; } catch {}
      }
      if (!buf?.length) return msg.reply('《✧》 No pude leer ese sticker.');
      const p = await writeExif({ mimetype: 'webp', data: buf }, { packname, author, categories: [''] });
      await sock.sendMessage(msg.chat, { sticker: { url: p } }, { quoted: msg });
      fs.unlinkSync(p);
    } catch (e) {
      console.error('[s2]', e);
      return msg.reply(`> Error en *${usedPrefix + command}*\n> [*${e.message}*]`);
    } finally {
      if (raw && fs.existsSync(raw)) fs.unlinkSync(raw);
    }
  }
};
