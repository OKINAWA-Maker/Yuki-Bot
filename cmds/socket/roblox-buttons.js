export default {
  before: async ({ msg, sock }) => {
    try {
      let buttonId =
        msg.msg?.selectedButtonId ||
        msg.message?.buttonsResponseMessage?.selectedButtonId ||
        msg.msg?.nativeFlowResponseMessage?.paramsJson ||
        "";

      let id = buttonId;
      if (typeof id === "string" && id.includes("params")) {
        try {
          id = JSON.parse(id).id;
        } catch {}
      }

      if (id !== "roblox_profile") {
        return false;
      }

      const data = global.robloxResults?.get(msg.chat);

      if (!data) {
        await msg.reply(
          "*✿ Roblox Profile (╥﹏╥)*\n\n✐ *Estado ›* El resultado expiró. Usa nuevamente .roblox [usuario]"
        );
        return true;
      }

      // Expira después de 10 minutos, igual que Spotify
      if (Date.now() - Number(data.createdAt || 0) > 10 * 60 * 1000) {
        global.robloxResults.delete(msg.chat);
        await msg.reply(
          "*✿ Roblox Profile (╥﹏╥)*\n\n✐ *Estado ›* El resultado expiró. Usa nuevamente .roblox [usuario]"
        );
        return true;
      }

      // WhatsApp detecta https:// automáticamente y lo hace clickeable.
      // data.profileUrl usa solo el ID (sin slug de username), que es el
      // formato que Roblox siempre resuelve directo al perfil.
      await msg.reply(
        `*✿ Roblox Profile*\n\n✐ *Perfil para agregar a ${data.username} ›* ${data.profileUrl}`
      );

      return true;
    } catch (e) {
      console.error("Roblox Buttons:", e);
      await msg.reply(`*✿ Roblox Profile*\n\nError procesando el botón.\n${e.message}`);
      return true;
    }
  }
};

