import axios from 'axios';
import db from '#db';

export default {
  command: ['imagen', 'img', 'image'],
  category: 'downloads',
  description: 'Buscar imágenes.',

  run: async ({ msg, sock, args }) => {
    const text = args.join(' ');

    if (!text) {
      return sock.sendMessage(msg.chat, { text: '*₊·✿* Ingresa el *término* que quieras *buscar*.', contextInfo: { isForwarded: true, forwardedNewsletterMessageInfo: { newsletterJid: '120363426952208607@newsletter', serverMessageId: '0', newsletterName: 'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐' } } }, { quoted: msg });
    }

    const bannedWords = [
      'xxx',
      'porn',
      'porno',
      'pornografia',
      'pornografía',
      'pornografico',
      'pornográfico',
      'pornstar',
      'porn star',
      'sex',
      'sexo',
      'sexual',
      'sexuales',
      'nudes',
      'nude',
      'desnudo',
      'desnuda',
      'desnudos',
      'desnudas',
      'desnudarse',
      'desvestida',
      'desvestido',
      'erotico',
      'erótico',
      'erotica',
      'erótica',
      'nsfw',
      '+18',
      '18+',
      'onlyfans',
      'hentai',
      'doujin',
      'doujinshi',
      'xxxvideos',
      'xvideos',
      'pornhub',
      'redtube',
      'xhamster',
      'spankbang',
      'rule34',
      'r34',
      'mia khalifa',
      'miakhalifa'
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

      const imagen = images[0];

      await sock.sendMessage(
        msg.chat,
        {
          image: {
            url: imagen
          },
          caption: `⿻ ㅤ ✿ ㅤ *I𝗆⍺𝗀ᧉ𝗇 - Sᧉ⍺ꭇ𝖼𝗁* ㅤ 性

> ₊·✿ Tıƚ𝗎𝗅𝗈 » *${text}*
> ₊·❀ U𝗌𝗎⍺𝗋𝗂𝗈 » *Bing*
> ₊·✿ T⍺𝖻𝗅ᧉ𝗋𝗈 » *Bing Images*
> ₊·❀ Lı𝗇k » ${imagen}`
        },
        { quoted: msg }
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
