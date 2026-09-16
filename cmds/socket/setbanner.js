import fetch from 'node-fetch';
import FormData from 'form-data';
import db from '#db';

async function uploadImage(buffer, mime) {
  const form = new FormData();

  form.append('reqtype', 'fileupload');
  form.append(
    'fileToUpload',
    buffer,
    {
      filename: `hasumibot-${Date.now()}.${mime.split('/')[1] || 'jpg'}`,
      contentType: mime
    }
  );

  const res = await fetch('https://catbox.moe/user/api.php', {
    method: 'POST',
    body: form,
    headers: form.getHeaders()
  });

  const text = await res.text();

  if (!res.ok) {
    throw new Error(`Error del servidor de subida: HTTP ${res.status} ${text}`);
  }

  if (!text.startsWith('https://')) {
    throw new Error(`Catbox no devolvió un enlace válido: ${text}`);
  }

  return text.trim();
}

export default {
  command: ['setbanner', 'setbotbanner'],
  category: 'socket',
  description: 'Cambiar el banner del menú.',

  run: async ({ msg, sock, args }) => {
    try {
      const idBot = sock.user.id.split(':')[0] + '@s.whatsapp.net';

      const config = db.getSettings(idBot) || {};

      const isOwner2 = [
        idBot,
        ...(config.owner ? [config.owner] : []),
        ...global.owner.map(num => num + '@s.whatsapp.net')
      ].includes(msg.sender);

      if (!isOwner2) {
        return sock.reply(msg.chat, global.mess.socket, msg);
      }

      /*
       * Uso:
       *
       * Responde a una foto con:
       * .setbotbanner
       *
       * También permite:
       * .setbotbanner https://ejemplo.com/banner.jpg
       */

      const value = args.join(' ').trim();

      // Si se proporciona directamente una URL
      if (value) {
        if (!/^https?:\/\//i.test(value)) {
          return msg.reply(
            '《✧》 Debes proporcionar una URL válida o enviar una foto junto al comando.'
          );
        }

        db.setSettings(idBot, 'banner', value);

        return msg.reply(
          `✿ Se ha actualizado el banner de *${config.namebot || 'Hasumi Bot'}*.`
        );
      }

      // El usuario debe enviar o responder a una imagen
      const q = msg.quoted || msg;

      const mime =
        (q.msg || q).mimetype ||
        q.mediaType ||
        msg.message?.imageMessage?.mimetype ||
        '';

      if (!/^image\/(png|jpe?g|gif|webp)$/i.test(mime)) {
        return msg.reply(
          '《✧》 Debes enviar una *foto* y escribir el comando `.setbotbanner`.'
        );
      }

      const media = await q.download();

      if (!media) {
        return msg.reply(
          '《✧》 No se pudo descargar la imagen enviada.'
        );
      }

      const link = await uploadImage(media, mime);

      db.setSettings(idBot, 'banner', link);

      return msg.reply(
        `❀ *BANNER ACTUALIZADO*\n\n` +
        `✿ *Bot ›* ${config.namebot || 'Hasumi Bot'}\n` +
        `✿ *Enlace ›* ${link}\n\n` +
        `➤ El nuevo banner se utilizará en el menú.`
      );

    } catch (e) {
      console.error('[SETBANNER ERROR]', e);

      return msg.reply(
        `《✧》 No se pudo actualizar el banner.\n\n` +
        `> Error: ${e.message}`
      );
    }
  }
};
