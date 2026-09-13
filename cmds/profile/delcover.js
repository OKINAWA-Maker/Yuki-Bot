import fs from 'fs';
import path from 'path';

const COVERS_DIR = 'storage/covers';

export default {
  command: ['delcover', 'delportada', 'quitarcover'],
  category: 'profile',
  description: 'Elimina la imagen de fondo (cover) de tu perfil.',
  run: async ({ msg, usedPrefix, command }) => {
    const userId = msg.sender;
    const coverPath = path.join(COVERS_DIR, `${userId.split('@')[0]}.jpg`);

    try {
      if (!fs.existsSync(coverPath)) {
        return msg.reply('✎ No tienes ningún *cover* configurado actualmente.');
      }

      fs.unlinkSync(coverPath);
      await msg.reply('✿ Tu *cover de perfil* se eliminó correctamente. Ahora se mostrará tu foto de perfil normal.');
    } catch (e) {
      return msg.reply(`> Ocurrió un error al ejecutar *${usedPrefix + command}*.\n> [Error: *${e.message}*]`);
    }
  }
};
