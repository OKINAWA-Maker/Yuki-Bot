import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import fs from 'fs';
import path from 'path';

const COVERS_DIR = 'storage/covers';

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
  description: 'Establece la imagen de fondo (cover) de tu perfil.',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const userId = msg.sender;

    // Busca la imagen: citada o adjunta al propio mensaje
    const quotedImg = msg.quoted?.message?.imageMessage;
    const directImg = msg.message?.imageMessage;
    const target = quotedImg || directImg;

    if (!target) {
      return msg.reply(`✎ Debes *enviar o citar una imagen* junto al comando.\n> Ejemplo: envía una foto con el caption *${usedPrefix + command}*`);
    }

    try {
      if (!fs.existsSync(COVERS_DIR)) {
        fs.mkdirSync(COVERS_DIR, { recursive: true });
      }

      const buffer = await bufferFromMedia(target, 'image');
      const coverPath = path.join(COVERS_DIR, `${userId.split('@')[0]}.jpg`);

      fs.writeFileSync(coverPath, buffer);

      await msg.reply('✿ Tu *cover de perfil* se actualizó correctamente. Usa *.profile* para verlo.');
    } catch (e) {
      return msg.reply(`> Ocurrió un error al ejecutar *${usedPrefix + command}*.\n> [Error: *${e.message}*]`);
    }
  }
};
