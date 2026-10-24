import fs from 'fs';
import db from '#db';

export default {
  command: ['join', 'unir'],
  category: 'socket',
  description: 'Unir el bot a un grupo.',

  run: async ({ msg, sock, args }) => {
    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    const config = db.getSettings(botId) || {};

    const owners = [
      botId,
      ...(config.owner ? [config.owner] : []),
      ...(global.owner || []).map(x => x + '@s.whatsapp.net')
    ];

    if (!owners.includes(msg.sender)) {
      return msg.reply(global.mess.socket);
    }

    if (!args[0]) {
      return msg.reply('《✧》 Ingresa el enlace del grupo.');
    }

    const match = args[0].match(
      /chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})/i
    );

    if (!match) {
      return msg.reply('《✧》 Enlace inválido.');
    }

    const code = match[1];

    try {
      const result = await sock.groupAcceptInvite(code);

      await new Promise(resolve => setTimeout(resolve, 5000));

      let joined = false;
      let groupName = 'Grupo';

      try {
        const groups = await sock.groupFetchAllParticipating();

        if (result && groups[result]) {
          joined = true;
          groupName = groups[result].subject || groupName;
        }
      } catch {}

      if (joined) {
        try {
          await sock.sendMessage(result, {
            video: fs.readFileSync(process.cwd() + '/media/pochacco.mp4'),
            gifPlayback: true
          });
        } catch (err) {
          console.log('[GIF ERROR]', err);
        }

        return msg.reply(
`❀ ${config.botname || 'ᥫ᭡ 𝒁𝒆𝒓𝒐 𝑻𝒘𝒐 ᥫ᭡'}

《✧》 Se unió correctamente al grupo:
${groupName}`
        );
      }

      return msg.reply(
        '《✧》 La solicitud fue enviada. El grupo requiere que un administrador acepte la entrada.'
      );

    } catch (e) {

      console.log('[JOIN ERROR]', e);

      const error = String(e?.message || e);

      if (
        error.includes('already-exists') ||
        e?.data === 304
      ) {
        return msg.reply(
          '《✧》 La solicitud fue enviada. El grupo requiere aprobación de un administrador.'
        );
      }

      if (
        error.includes('conflict') ||
        e?.data === 409
      ) {
        return msg.reply(
          '《✧》 WhatsApp rechazó la solicitud. El enlace puede estar vencido.'
        );
      }

      return msg.reply(
`《✧》 No se pudo unir al grupo.

${error}`
      );
    }
  }
};

