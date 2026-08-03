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

      const medias = results.slice(0, 10).map((img, i) => ({
        type: "image",
        data: {
          url: img.image
        },
        caption: `
ㅤ    ꒰ 🕸️ *Pinterest Search* ⫏⫏ ꒱

ㅤ    ⿻ ✿ *Resultado ${i + 1}/10* ✿

> ₊· ⫏⫏ *Título*
> ${img.title || "Sin título"}

> ₊· ⫏⫏ *Autor*
> ${img.author || "Desconocido"}

> ₊· ⫏⫏ *Link*
> ${img.url}

ㅤ    ꒰ ✿ *Z3V BOT* ✿ ꒱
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
