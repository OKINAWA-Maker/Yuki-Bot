export default {
  command: ['shorten', 'acortar'],
  category: 'utilidades',
  description: 'Acorta un enlace largo.',
  run: async ({ msg, usedPrefix, command, args }) => {
    const link = args[0];

    if (!link) {
      return msg.reply(`Debes *proporcionar un link*.\n> Ejemplo: *${usedPrefix + command} https://ejemplo.com/pagina-muy-larga*`);
    }

    let url;
    try {
      url = new URL(link);
    } catch {
      return msg.reply('Ese *no parece un link válido*. Asegúrate de incluir *http://* o *https://*.');
    }

    try {
      const apiUrl = `https://tinyurl.com/api-create.php?url=${encodeURIComponent(url.href)}`;
      const res = await fetch(apiUrl);

      if (!res.ok) {
        throw new Error(`API respondió con estado ${res.status}`);
      }

      const shortUrl = await res.text();

      if (!shortUrl.startsWith('http')) {
        throw new Error('Respuesta inesperada del servicio de acortado');
      }

      await msg.reply(`*Link acortado*\n\nOriginal › ${url.href}\nCorto › ${shortUrl.trim()}`);
    } catch (e) {
      return msg.reply(`> Ocurrió un error al ejecutar *${usedPrefix + command}*.\n> [Error: *${e.message}*]`);
    }
  }
};
