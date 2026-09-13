import { searchPinterest } from "../../core/pinterest.js";

// Guarda las imágenes ya utilizadas por cada búsqueda
const imagenesUsadas = new Map();

const obtenerResultadosNuevos = async (query) => {
  const results = await searchPinterest(query);

  if (!results.length) return [];

  const key = query.toLowerCase().trim();
  const usadas = imagenesUsadas.get(key) || [];

  // Primero intentamos usar imágenes que todavía no se hayan enviado
  let disponibles = results.filter(
    img => img.image && !usadas.includes(img.image)
  );

  // Mezclar resultados para no tomar siempre los primeros
  disponibles.sort(() => Math.random() - 0.5);

  // Si no hay suficientes nuevas, usamos las restantes como respaldo
  if (disponibles.length < 3) {
    const restantes = results
      .filter(img => img.image && !disponibles.some(x => x.image === img.image))
      .sort(() => Math.random() - 0.5);

    disponibles.push(...restantes);
  }

  const seleccionadas = disponibles.slice(0, 3);

  // Guardar las imágenes que realmente se utilizaron
  const nuevasUsadas = [
    ...usadas,
    ...seleccionadas.map(img => img.image)
  ];

  // Mantener solamente las últimas 100
  imagenesUsadas.set(
    key,
    nuevasUsadas.slice(-100)
  );

  return seleccionadas;
};

export default {
  command: ["pin", "pinterest"],
  category: "downloads",
  description: "Buscar imágenes en Pinterest.",

  run: async ({ msg, sock, args }) => {
    const query = args.join(" ");

    if (!query) {
      return msg.reply(`
ㅤ    ꒰  *Pinterest* ⫏⫏ ꒱
> ₊· Escribe algo para buscar
> Ejemplo:
> .pin Santiago femboy
`);
    }

    try {
      const results = await obtenerResultadosNuevos(query);

      if (!results.length) {
        return msg.reply("ㅤ꒰ ✿ No encontré resultados ✿ ꒱");
      }

      const medias = results.slice(0, 3).map((img, i) => ({
        type: "image",

        data: {
          url: img.image
        },

        caption: `
🫗۫᷒ᰰ⃘ׅ᷒  ۟　\`𝗣𝗶𝗻𝘁𝗲𝗿𝗲𝘀𝘁\`　ׅ　ᩡ

𖹭  ׄ  ְ ❖ *Resultado*
> ${i + 1}/3

𖹭  ׄ  ְ ❖ *Título*
> ${img.title || "Sin título"}

𖹭  ׄ  ְ ❖ *Autor*
> ${img.author || "Desconocido"}

𖹭  ׄ  ְ ❖ *Link*
> ${img.url}
`
      }));

      await sock.sendMessage(
        msg.chat,
        {
          albumMessage: medias.map(m => ({
            image: m.data,
            caption: m.caption
          }))
        },
        { quoted: msg }
      );

    } catch (e) {
      console.error(e);
      msg.reply(`❌ Error: ${e.message}`);
    }
  }
};
