import axios from "axios";
import { generateWAMessageFromContent, generateWAMessage, delay } from "baileys";
import { searchPinterest } from "../../core/pinterest.js";

// Manda varias imágenes juntas como álbum
async function sendAlbumMessage(sock, jid, medias, options = {}) {
  const caption = options.caption || "";
  const quoted = options.quoted || null;

  const album = generateWAMessageFromContent(
    jid,
    { messageContextInfo: {}, albumMessage: { expectedImageCount: medias.length } },
    quoted ? { quoted } : {}
  );

  await sock.relayMessage(album.key.remoteJid, album.message, { messageId: album.key.id });

  for (let i = 0; i < medias.length; i++) {
    const { type, data } = medias[i];
    const img = await generateWAMessage(
      album.key.remoteJid,
      { [type]: data, ...(i === 0 ? { caption } : {}) },
      { upload: sock.waUploadToServer }
    );

    img.message.messageContextInfo = {
      messageAssociation: { associationType: 1, parentMessageKey: album.key }
    };

    await sock.relayMessage(img.key.remoteJid, img.message, { messageId: img.key.id });
    await delay(500);
  }

  return album;
}

// Primero la API de Yuta; si falla, la que ya tenía YukiBot-MD
async function buscar(query) {
  try {
    const res = await axios.get("https://api.alyacore.xyz/search/pinterest", {
      params: { query, key: "Duarte-zz12" },
      timeout: 10000
    });
    const data = res.data;
    if (data?.status && Array.isArray(data.data)) {
      const items = data.data
        .filter((p) => p?.hd)
        .map((p) => ({
          image: p.hd,
          title: p.title || p.name,
          author: p.author || p.username || p.user,
          url: p.url || p.link || p.pin || ""
        }));
      if (items.length >= 2) return items;
    }
  } catch (e) {
    console.error("[Pinterest alyacore]", e.message);
  }
  return await searchPinterest(query);
}

export default {
  command: ["pin", "pinterest"],
  category: "downloads",
  description: "Buscar imágenes en Pinterest.",
  usage: "<texto>",

  run: async ({ msg, sock, args, usedPrefix }) => {
    const query = args.join(" ").trim();

    if (!query) {
      return msg.reply(
        `⿻ ㅤ ✿ ㅤ *Pı𝗇𝗌 - Sᧉ⍺ꭇ𝖼𝗁* ㅤ 性\n\n` +
        `> ₊·✿ U𝗌𝗈 » ${usedPrefix}pinterest gatos\n` +
        `> ₊·❀ U𝗌𝗈 » ${usedPrefix}pin anime`
      );
    }

    try {
      const items = (await buscar(query)).filter((x) => x.image).slice(0, 10);

      if (!items.length) {
        return msg.reply(
          `⿻ ㅤ ✿ ㅤ *Pı𝗇𝗌 - Sᧉ⍺ꭇ𝖼𝗁* ㅤ 性\n\n` +
          `> ₊·❀ E𝗋𝗋𝗈𝗋 » No se encontraron imágenes para *${query}*.`
        );
      }

      const pin = items[0];
      const caption =
        `⿻ ㅤ ✿ ㅤ *Pı𝗇𝗌 - Sᧉ⍺ꭇ𝖼𝗁* ㅤ 性\n\n` +
        `> ₊·✿ Tıƚ𝗎𝗅𝗈 » *${pin.title || query}*\n` +
        `> ₊·❀ U𝗌𝗎⍺ꭇ𝗂𝗈 » *${pin.author || "Desconocido"}*\n` +
        `> ₊·✿ T⍺𝖻𝗅ᧉꭇ𝗈 » *Pinterest*\n` +
        `> ₊·❀ Lı𝗇k » ${pin.url || ""}`;

      // Con una sola imagen no se puede hacer álbum
      if (items.length < 2) {
        return await sock.sendMessage(msg.chat, { image: { url: pin.image }, caption }, { quoted: msg });
      }

      await sendAlbumMessage(
        sock,
        msg.chat,
        items.map((img) => ({ type: "image", data: { url: img.image } })),
        { caption, quoted: msg }
      );
    } catch (e) {
      console.error("Error en pinterest:", e);
      await msg.reply(
        `⿻ ㅤ ✿ ㅤ *Pı𝗇𝗌 - Sᧉ⍺ꭇ𝖼𝗁* ㅤ 性\n\n` +
        `> ₊·❀ E𝗋𝗋𝗈𝗋 » ${e.message}`
      );
    }
  }
};
