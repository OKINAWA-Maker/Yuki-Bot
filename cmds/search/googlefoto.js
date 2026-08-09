import fetch from 'node-fetch';

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36',
  'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
  Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
};

// Historial de imágenes enviadas por búsqueda
const imagenesUsadas = new Map();

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

/**
 * Busca bastantes resultados en Bing.
 */
const buscarImagenes = async (query, cantidad = 50) => {
  const url =
    `https://www.bing.com/images/search?` +
    `q=${encodeURIComponent(query)}` +
    `&form=HDRSC2&first=1`;

  const response = await fetch(url, {
    headers: {
      'User-Agent': HEADERS['User-Agent'],
      'Accept-Language': HEADERS['Accept-Language']
    },
    redirect: 'follow',
    timeout: 15000
  });

  if (!response.ok) {
    throw new Error(`Bing respondió con HTTP ${response.status}`);
  }

  const html = await response.text();
  const resultados = [];

  const regex = /class="iusc"[^>]*?m="([^"]+)"/gi;

  let match;

  while (
    (match = regex.exec(html)) !== null &&
    resultados.length < cantidad
  ) {
    try {
      const data = JSON.parse(
        match[1]
          .replace(/&quot;/g, '"')
          .replace(/&amp;/g, '&')
      );

      /*
       * Intentamos primero la imagen original.
       * Si no existe, usamos la miniatura.
       */
      const urls = [
        data.murl,
        data.turl
      ].filter(Boolean);

      for (const imageUrl of urls) {
        if (
          /^https?:\/\//i.test(imageUrl) &&
          !resultados.includes(imageUrl)
        ) {
          resultados.push(imageUrl);
          break;
        }
      }

    } catch {
      // Resultado inválido, seguimos con el siguiente
    }
  }

  return resultados;
};

/**
 * Descarga una imagen.
 *
 * Si el servidor responde 403, 404, HTML, etc.,
 * simplemente devuelve null para probar otra.
 */
const descargarImagen = async url => {
  try {
    const response = await fetch(url, {
      headers: HEADERS,
      redirect: 'follow',
      timeout: 12000
    });

    if (!response.ok) {
      console.log(
        `[ GOOGLE FOTO ] HTTP ${response.status}: ${url}`
      );

      return null;
    }

    const contentType =
      response.headers.get('content-type') || '';

    /*
     * Algunos servidores responden HTML aunque la URL
     * termine en .jpg.
     */
    if (!contentType.toLowerCase().startsWith('image/')) {
      console.log(
        `[ GOOGLE FOTO ] No es imagen: ${url}`
      );

      return null;
    }

    const buffer = Buffer.from(
      await response.arrayBuffer()
    );

    if (!buffer.length) {
      return null;
    }

    /*
     * Evitar archivos absurdamente grandes.
     * 15 MB como límite.
     */
    if (buffer.length > 15 * 1024 * 1024) {
      console.log(
        `[ GOOGLE FOTO ] Imagen demasiado grande: ${url}`
      );

      return null;
    }

    return {
      buffer,
      mimetype: contentType.split(';')[0] || 'image/jpeg',
      url
    };

  } catch (error) {
    console.log(
      `[ GOOGLE FOTO ] Error descargando: ${error.message}`
    );

    return null;
  }
};

/**
 * Busca y descarga exactamente 3 imágenes válidas.
 */
const obtenerTresImagenes = async query => {
  const resultados = await buscarImagenes(query, 50);

  if (!resultados.length) {
    return [];
  }

  const key = query.toLowerCase().trim();

  const usadas = imagenesUsadas.get(key) || [];

  /*
   * Mezclamos los resultados.
   */
  const mezcladas = [...resultados];

  for (let i = mezcladas.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [mezcladas[i], mezcladas[j]] =
      [mezcladas[j], mezcladas[i]];
  }

  /*
   * Primero intentamos URLs que nunca hemos usado.
   */
  const nuevas = mezcladas.filter(
    url => !usadas.includes(url)
  );

  /*
   * Si no hay suficientes nuevas, añadimos antiguas
   * como respaldo.
   */
  const candidatas = [
    ...nuevas,
    ...mezcladas.filter(
      url => usadas.includes(url)
    )
  ];

  const seleccionadas = [];

  /*
   * Intentamos hasta encontrar 3 imágenes que
   * realmente puedan descargarse.
   */
  for (const url of candidatas) {

    if (seleccionadas.length >= 3) {
      break;
    }

    const imagen = await descargarImagen(url);

    if (!imagen) {
      continue;
    }

    /*
     * Evitar duplicados.
     */
    if (
      seleccionadas.some(
        img => img.url === imagen.url
      )
    ) {
      continue;
    }

    seleccionadas.push(imagen);

    /*
     * Pequeña pausa para no bombardear servidores.
     */
    await sleep(150);
  }

  /*
   * Guardamos las URLs que realmente fueron enviadas.
   */
  if (seleccionadas.length) {
    const nuevasUsadas = [
      ...usadas,
      ...seleccionadas.map(img => img.url)
    ];

    imagenesUsadas.set(
      key,
      nuevasUsadas.slice(-100)
    );
  }

  return seleccionadas;
};

export default {
  command: ['google', 'googlefoto'],

  category: 'search',

  description: 'Buscar imágenes en Internet.',

  run: async ({
    msg,
    sock,
    args,
    usedPrefix,
    command
  }) => {

    try {

      const query = args.join(' ').trim();

      if (!query) {
        return sock.reply(
          msg.chat,

          `❀ *BÚSQUEDA DE IMÁGENES*\n\n` +
          `✿ *Uso ›* *${usedPrefix + command} <búsqueda>*\n` +
          `✿ *Ejemplo ›* *${usedPrefix + command} perro*\n\n` +
          `➤ Escribe algo para buscar.`,

          msg
        );
      }

      /*
       * NO mandamos mensaje de "BUSCANDO".
       */

      const imagenes =
        await obtenerTresImagenes(query);

      if (imagenes.length < 3) {

        return sock.reply(
          msg.chat,

          `《✧》 No pude encontrar 3 imágenes disponibles para *${query}*.\n\n` +
          `➤ Intenta realizar otra búsqueda.`,

          msg
        );
      }

      /*
       * Creamos el álbum usando BUFFERS.
       *
       * Esto es importante:
       * ya no le damos a Baileys URLs externas que
       * pueden devolver 403 o bloquear el stream.
       */
      const medias = imagenes.map(
        (imagen, i) => ({

          type: 'image',

          data: imagen.buffer,

          caption:
            `🫗۫᷒ᰰ⃘ׅ᷒  ۟　\`𝗚𝗼𝗼𝗴𝗹𝗲 𝗜𝗺𝗮𝗴𝗲𝗻𝗲𝘀\`　ׅ　ᩡ\n\n` +

            `𖹭  ׄ  ְ ❖ *Resultado*\n` +
            `> ${i + 1}/3\n\n` +

            `𖹭  ׄ  ְ ❖ *Búsqueda*\n` +
            `> ${query}\n\n` +

            `𖹭  ׄ  ְ ❖ *Fuente*\n` +
            `> Bing Imágenes`

        })
      );

      /*
       * UNA SOLA llamada.
       * Las 3 imágenes salen como álbum.
       */
      await sock.sendAlbumMessage(
        msg.chat,
        medias,
        {
          quoted: msg
        }
      );

    } catch (error) {

      console.error(
        '[ GOOGLE FOTO ]',
        error
      );

      return sock.reply(
        msg.chat,

        `《✧》 Ocurrió un error al buscar las imágenes.\n\n` +
        `> [Error: *${error.message}*]`,

        msg
      );
    }
  }
};
