import { searchPinterest } from "../../core/pinterest.js";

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
      const results = await searchPinterest(query);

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

      await sock.sendAlbumMessage(
        msg.chat,
        medias,
        { quoted: msg }
      );

    } catch (e) {
      console.error(e);
      msg.reply(`❌ Error: ${e.message}`);
    }
  }
};

