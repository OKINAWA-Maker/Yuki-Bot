import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default {
  command: ['fix', 'update'],
  category: 'owner',
  description: 'Subir los cambios del bot a GitHub (git add, commit y push).',
  isOwner: true,
  run: async ({ msg, sock, text }) => {
    const customMessage = (text || '').trim();
    const commitMessage = customMessage || `Actualización ${new Date().toLocaleString()}`;

    const command = `git add . && git commit -m "${commitMessage}" && git push`;

    exec(command, async (error, stdout, stderr) => {
      if (error && /nothing to commit/i.test(stderr + stdout)) {
        return sock.sendMessage(
          msg.key.remoteJid,
          { text: 'ꕥ *Estado:* No hay cambios pendientes por subir' },
          { quoted: msg }
        );
      }

      if (error) {
        return sock.sendMessage(
          msg.key.remoteJid,
          { text: `ꕥ *Estado:* Error al subir los cambios\n\n${stderr || error.message}` },
          { quoted: msg }
        );
      }

      await sock.sendMessage(
        msg.key.remoteJid,
        { text: `ꕥ *Estado:* Cambios subidos a GitHub\n\n${stdout}` },
        { quoted: msg }
      );
    });
  }
};

