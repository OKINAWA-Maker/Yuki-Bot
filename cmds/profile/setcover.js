import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import fs from 'fs';
import path from 'path';

const COVERS_DIR = 'storage/covers';
const MAX_SECONDS = 5;
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const EXTS = ['jpg', 'mp4'];

async function bufferFromMedia(mediaMsg, type) {
  const stream = await downloadContentFromMessage(mediaMsg, type);
  let buffer = Buffer.from([]);
  for await (const chunk of stream) {
    buffer = Buffer.concat([buffer, chunk]);
  }
  return buffer;
}

export default {
  command: ['setcover', 'setportada'],
  category: 'profile',
  description: 'Establece la imagen, gif o video (máx. 5s) de fondo de tu perfil.',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const userId = msg.sender;
    const id = userId.split('@')[0];

    const q = msg.quoted?.message;
    const m = msg.message;

    const image = q?.imageMessage || m?.imageMessage;
    const video = q?.videoMessage || m?.videoMessage; // los GIF de WhatsApp son videoMessage con gifPlayback
    const doc = q?.documentMessage || m?.documentMessage;
    const docMime = doc?.mimetype || '';

    let target, type, ext;
    if (video) {
      target = video; type = 'video'; ext = 'mp4';
    } else if (image) {
      target = image; type = 'image'; ext = 'jpg';
    } else if (doc && docMime.startsWith('video/')) {
      target = doc; type = 'document'; ext = 'mp4';
    } else {
      return msg.reply(`✎ Debes *enviar o citar una imagen, gif o video (máx. ${MAX_SECONDS}s)* junto al comando.\n> Ejemplo: envía el archivo con el caption *${usedPrefix + command}*`);
    }

    // Validar duración (solo cuando WhatsApp la informa)
    if (ext === 'mp4') {
      const seconds = Number(target.seconds || 0);
      if (seconds > MAX_SECONDS) {
        return msg.reply(`✎ El video dura *${seconds}s* y el máximo permitido es *${MAX_SECONDS}s*.`);
      }
    }

    // Validar tamaño antes de descargar
    const declaredSize = Number(target.fileLength || 0);
    if (declaredSize > MAX_BYTES) {
      return msg.reply(`✎ El archivo pesa demasiado. Máximo *${MAX_BYTES / 1024 / 1024} MB*.`);
    }

    try {
      if (!fs.existsSync(COVERS_DIR)) {
        fs.mkdirSync(COVERS_DIR, { recursive: true });
      }

      const buffer = await bufferFromMedia(target, type);
      if (buffer.length > MAX_BYTES) {
        return msg.reply(`✎ El archivo pesa demasiado. Máximo *${MAX_BYTES / 1024 / 1024} MB*.`);
      }

      // Borra covers anteriores (jpg/mp4) para que no queden dos
      for (const e of EXTS) {
        const old = path.join(COVERS_DIR, `${id}.${e}`);
        if (fs.existsSync(old)) fs.unlinkSync(old);
      }

      fs.writeFileSync(path.join(COVERS_DIR, `${id}.${ext}`), buffer);

      await msg.reply(`✿ Tu *cover de perfil* (${ext === 'mp4' ? 'video/gif' : 'imagen'}) se actualizó correctamente. Usa *.profile* para verlo.`);
    } catch (e) {
      return msg.reply(`> Ocurrió un error al ejecutar *${usedPrefix + command}*.\n> [Error: *${e.message}*]`);
    }
  }
};
