import { searchPinterest } from "../../core/pinterest.js";

export default {
  command: ["pin", "pinterest"],
  category: "downloads",
  description: "Buscar imágenes en Pinterest.",

  run: async ({ msg, sock, args }) => {
    const query = args.join(" ");

    if (!query) {
      return msg.reply("《✧》 Ejemplo:\n.pin gatos");
    }

    try {
      const results = await searchPinterest(query);

      if (!results.length) {
        return msg.reply("《✧》 No encontré resultados.");
      }

      const medias = results.slice(0, 10).map(img => ({
        type: "image",
        data: {
          url: img.image
        },
        caption:
`📌 Pinterest

📝 Título: ${img.title || "Sin título"}
👤 Autor: ${img.author}
🔗 ${img.url}`
      }));

      await sock.sendAlbumMessage(
        msg.chat,
        medias,
        { quoted: msg }
      );

    } catch (e) {
      console.error(e);
      msg.reply(`❌ ${e.message}`);
    }
  }
};
