import axios from 'axios';
import db from '#db';

export default {
  command: ['imagen', 'img', 'image'],
  category: 'downloads',
  description: 'Buscar imágenes.',

  run: async ({ msg, sock, args }) => {

    const text = args.join(' ');

    if (!text) {
      return msg.reply('《✧》 Ingresa un término de búsqueda.');
    }


    const bannedWords = [
      'xxx',
      'porn',
      'porno',
      'sexo',
      'sex',
      '+18',
      'desnudo',
      'nudes'
    ];


    const chat = db.getChat(msg.chat);
    const lower = text.toLowerCase();


    if (
      chat?.nsfw !== 1 &&
      bannedWords.some(x => lower.includes(x))
    ) {
      return msg.reply(
        '《✧》 No se permiten búsquedas NSFW.'
      );
    }


    try {

      const images = await getImages(text);


      if (!images.length) {
        return msg.reply(
          `《✧》 No se encontraron imágenes para "${text}".`
        );
      }


      const medias = images
      .slice(0, 3)
      .map(url => ({
        type: 'image',
        data: {
          url
        },
        caption:
`ㅤ۟∩　ׅ ★ 🅘mage Search

✦ Búsqueda:
${text}`
      }));


      await sock.sendAlbumMessage(
        msg.chat,
        medias,
        {
          quoted: msg
        }
      );


    } catch (e) {

      console.log(
        'IMAGEN ERROR:',
        e.message
      );


      await msg.reply(
        `《✧》 Error buscando imágenes.\n\n${e.message}`
      );

    }

  }
};



async function getImages(query) {

  try {

    const { data } = await axios.get(
      `https://www.bing.com/images/search?q=${encodeURIComponent(query)}`,
      {
        headers: {
          'User-Agent':
          'Mozilla/5.0 (Linux; Android 13; Mobile)'
        },
        timeout: 10000
      }
    );


    const blocked = [
      'reddit.com',
      'i.redd.it',
      'imgur.com',
      'pinterest.com',
      'pinimg.com',
      'facebook.com',
      'instagram.com'
    ];


    const urls = [
      ...data.matchAll(
        /murl&quot;:&quot;(.*?)&quot;/g
      )
    ]
    .map(x => x[1])
    .filter(url =>
      url.startsWith('http') &&
      !blocked.some(site =>
        url.includes(site)
      )
    );


    return [
      ...new Set(urls)
    ];


  } catch (e) {

    console.log(
      'Bing Image error:',
      e.message
    );

    return [];

  }

}
