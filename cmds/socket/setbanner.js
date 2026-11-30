import fetch from 'node-fetch';
import FormData from 'form-data';
import db from '#db';

async function uploadImage(buffer, mime) {
  const form = new FormData();

  const extension = mime.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';

  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', buffer, {
    filename: `menu-banner-${Date.now()}.${extension}`,
    contentType: mime
  });

  const res = await fetch('https://catbox.moe/user/api.php', {
    method: 'POST',
    body: form,
    headers: form.getHeaders()
  });

  const link = (await res.text()).trim();

  if (!res.ok || !/^https:\/\/files\.catbox\.moe\//i.test(link)) {
    throw new Error(`Error al subir la imagen: ${link}`);
  }

  return link;
}

export default {
  command: ['setbanner', 'setbotbanner'],
  category: 'socket',
  description: 'Cambiar el banner del menú.',

  run: async ({ msg, sock, args }) => {
    try {
      const idBot = sock.user.id.split(':')[0] + '@s.whatsapp.net';
      const config = db.getSettings(idBot) || {};

      const owners = [
        idBot,
        config.owner,
        ...(global.owner || []).map(num =>
          String(num).replace(/\D/g, '') + '@s.whatsapp.net'
        )
      ].filter(Boolean);

      if (!owners.includes(msg.sender)) {
        return msg.reply(global.mess.socket);
      }

      const value = args.join(' ').trim();

      if (value) {
        if (!/^https?:\/\/\S+$/i.test(value)) {
          return msg.reply('✿ Proporciona un enlace válido o responde a una imagen.');
        }

        db.setSettings(idBot, 'banner', value);

        return msg.reply('✿ El banner del menú se actualizó correctamente.');
      }

      const q = msg.quoted || msg;
      const mime =
        q.mimetype ||
        q.msg?.mimetype ||
        q.message?.imageMessage?.mimetype ||
        msg.message?.imageMessage?.mimetype ||
        '';

      if (!/^image\/(png|jpe?g|webp)$/i.test(mime)) {
        return msg.reply(
          '✿ Envía una imagen junto al comando o responde a ella con *.setbanner*.'
        );
      }

      const media = await q.download();

      if (!media) {
        return msg.reply('✿ No se pudo descargar la imagen.');
      }

      const link = await uploadImage(media, mime);
      db.setSettings(idBot, 'banner', link);

      return msg.reply(
        `✿ *BANNER DEL MENÚ ACTUALIZADO*\n\n` +
        `❀ Bot: *${config.namebot || 'ZeroTwo'}*\n` +
        `❀ Enlace: ${link}`
      );
    } catch (e) {
      console.error('[SETBANNER ERROR]', e);
      return msg.reply(`✿ No se pudo actualizar el banner.\n> ${e.message}`);
    }
  }
};
