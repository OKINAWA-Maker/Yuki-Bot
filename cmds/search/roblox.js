import axios from "axios";
import { canalContextInfo } from "../../core/system/canalContext.js";

global.robloxResults = global.robloxResults || new Map();

// Cliente con timeout: si una petición a Roblox se cuelga (red lenta,
// DNS, endpoint caído), falla a los 15s en vez de dejar el comando
// esperando para siempre sin responder nada.
const http = axios.create({ timeout: 15000 });

const fancy = (str) =>
  str.replace(/[a-zA-Z]/g, (c) => {
    const map = {
      a: "⍺", b: "𝖻", c: "𝖼", d: "𝖽", e: "ᧉ", f: "𝖿", g: "𝗀", h: "𝗁",
      i: "ı", j: "𝗃", k: "𝗄", l: "𝗅", m: "𝗆", n: "𝗇", o: "𝗈", p: "𝗉",
      q: "𝗊", r: "ꭇ", s: "𝗌", t: "ƚ", u: "𝗎", v: "𝗏", w: "𝗐", x: "𝗑",
      y: "ɥ", z: "𝗓",
      A: "𝖠", B: "𝖡", C: "𝖢", D: "𝖣", E: "𝖤", F: "𝖥", G: "𝖦", H: "𝖧",
      I: "𝖨", J: "𝖩", K: "𝖪", L: "𝖫", M: "𝖬", N: "𝖭", O: "𝖮", P: "𝖯",
      Q: "𝖰", R: "𝖱", S: "𝖲", T: "𝖳", U: "𝖴", V: "𝖵", W: "𝖶", X: "𝖷",
      Y: "𝖸", Z: "𝖹"
    };
    return map[c] || c;
  });

export default {
  command: ["roblox"],
  category: "search",
  description: "Buscar información de un usuario de Roblox.",
  run: async ({ msg, args, sock }) => {
    const username = args.join(" ");
    console.log("[roblox] comando invocado, username:", username);

    if (!username) {
      return msg.reply(
        `*✿ ${fancy("Roblox User")} (｡•̀ᴗ-)✧*\n\n` +
        "✐ *Uso ›* .roblox [usuario]\n" +
        "> ● _Ejemplo ›_ .roblox El_Fantasssmin"
      );
    }

    try {
      // 1. Resolver username -> userId
      console.log("[roblox] buscando userId...");
      const search = await http.post(
        "https://users.roblox.com/v1/usernames/users",
        { usernames: [username], excludeBannedUsers: false }
      );
      console.log("[roblox] respuesta búsqueda:", JSON.stringify(search.data));

      if (!search.data.data.length) {
        return msg.reply(
          `*✿ ${fancy("Roblox User")} (╥﹏╥)*\n\n` +
          "✐ *Estado ›* Usuario no encontrado"
        );
      }

      const user = search.data.data[0];
      const userId = user.id;
      console.log("[roblox] userId encontrado:", userId);

      // 2. Peticiones en paralelo (cada una con su propio catch para que un fallo
      // parcial -por ejemplo inventario privado- no tumbe todo el comando)
      const safe = (promise) => promise.catch(() => null);

      console.log("[roblox] lanzando peticiones en paralelo...");
      const [
        profileRes,
        avatarRes,
        friendsRes,
        followersRes,
        followingRes,
        presenceRes,
        groupsRes,
        gamesRes
      ] = await Promise.all([
        safe(http.get(`https://users.roblox.com/v1/users/${userId}`)),
        safe(http.get(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=720x720&format=Png&isCircular=false`)),
        safe(http.get(`https://friends.roblox.com/v1/users/${userId}/friends/count`)),
        safe(http.get(`https://friends.roblox.com/v1/users/${userId}/followers/count`)),
        safe(http.get(`https://friends.roblox.com/v1/users/${userId}/followings/count`)),
        safe(http.post("https://presence.roblox.com/v1/presence/users", { userIds: [userId] })),
        safe(http.get(`https://groups.roblox.com/v1/users/${userId}/groups/roles`)),
        safe(http.get(`https://games.roblox.com/v2/users/${userId}/games?accessFilter=Public&limit=10&sortOrder=Desc`))
      ]);
      console.log("[roblox] peticiones en paralelo completadas. profileRes ok?", !!profileRes);

      const data = profileRes?.data;
      if (!data) {
        return msg.reply(
          `*✿ ${fancy("Roblox Profile")} (；´д｀)*\n\n` +
          "✐ *Estado ›* No se pudo obtener la información del perfil"
        );
      }

      console.log("[roblox] armando texto de salida...");

      const created = new Date(data.created).toLocaleDateString("es-ES", {
        day: "numeric",
        month: "long",
        year: "numeric"
      });

      // Presencia / estado en línea
      const presence = presenceRes?.data?.userPresences?.[0];
      const presenceMap = {
        0: "Desconectado",
        1: "En línea",
        2: "En un juego",
        3: "En Roblox Studio"
      };
      const estadoTexto = presence
        ? `${presenceMap[presence.userPresenceType] ?? "Desconocido"}${
            presence.userPresenceType === 2 && presence.lastLocation
              ? ` » ${presence.lastLocation}`
              : ""
          }`
        : "Desconocido";

      // Grupos (hasta 5 mostrados)
      const groups = groupsRes?.data?.data ?? [];
      const gruposTexto = groups.length
        ? groups
            .slice(0, 5)
            .map(
              (g) =>
                `  ◦ ${g.group.name} *(${g.group.memberCount.toLocaleString("es-ES")} Miembros)* — ${g.role.name}`
            )
            .join("\n")
        : "  ◦ Ninguno";

      // Juegos públicos (hasta 5)
      const games = gamesRes?.data?.data ?? [];
      const juegosTexto = games.length
        ? games
            .slice(0, 5)
            .map(
              (j) =>
                `  ◦ ${j.name} *(${(j.placeVisits ?? 0).toLocaleString("es-ES")} Visitas)*`
            )
            .join("\n")
        : "  ◦ Ninguno";

      const texto = `
⿻ ㅤ✿ ㅤ*${fancy("Roblox Stalk")}*ㅤ性

> ₊·✿ ID » *${data.id}*
> ₊·❀ ${fancy("Username")} » *${data.name}*
> ₊·✽ ${fancy("Display")} » *${data.displayName}*
> ₊·ꕥ ${fancy("Verificado")} » *${data.hasVerifiedBadge ? "Sí" : "No"}*
> ₊·✤ ${fancy("Creado")} » *${created}*
> ₊·✿ ${fancy("Amigos")} » *${friendsRes?.data?.count ?? "N/D"}*
> ₊·❀ ${fancy("Seguidores")} » *${followersRes?.data?.count ?? "N/D"}*
> ₊·✽ ${fancy("Siguiendo")} » *${followingRes?.data?.count ?? "N/D"}*
> ₊·ꕥ ${fancy("Estado")} » *${estadoTexto}*

> ${fancy("Bio")} » ${data.description?.trim() || "Sin descripción (・_・;)"}
> ${fancy("Grupos")} (${groups.length}):
${gruposTexto}

> ${fancy("Juegos")} (${games.length}):
${juegosTexto}
`.trim();

      const image = avatarRes?.data?.data?.[0]?.imageUrl;
      // Roblox valida el slug del username en la URL: si no calza exacto
      // (mayúsculas, espacios, etc.) tira 404. El formato sin slug
      // (solo el ID) siempre resuelve directo al perfil.
      const profileUrl = `https://www.roblox.com/users/${data.id}/profile`;
      console.log("[roblox] enviando mensaje final, con imagen?", !!image);

      // Guardamos el link para que el hook de botones lo recupere al tocar
      global.robloxResults.set(msg.chat, {
        profileUrl,
        username: data.name,
        createdAt: Date.now()
      });

      // Mismo formato de botón que ya funciona en Spotify: quick reply
      // (buttonId + type:1). El toque lo procesa cmds/socket/roblox-buttons.js
      const buttons = [
        {
          buttonId: "roblox_profile",
          buttonText: { displayText: `${fancy("Agregar a")} ${data.name}` },
          type: 1
        }
      ];

      if (image) {
        await sock.sendMessage(
          msg.chat,
          {
            image: { url: image },
            caption: texto,
            buttons,
            headerType: 4,
            contextInfo: canalContextInfo
          },
          { quoted: msg }
        );
        console.log("[roblox] mensaje con imagen enviado OK");
      } else {
        await sock.sendMessage(
          msg.chat,
          {
            text: texto,
            buttons,
            headerType: 1,
            contextInfo: canalContextInfo
          },
          { quoted: msg }
        );
        console.log("[roblox] mensaje de texto enviado OK");
      }
    } catch (error) {
      console.error("[roblox] ERROR:", error);
      await msg.reply(
        `*✿ ${fancy("Roblox Profile")} (；´д｀)*\n\n` +
        `✐ *Estado ›* No se pudo obtener la información\n` +
        `> ● _Detalle ›_ ${error?.message || "Error desconocido"}`
      );
    }
  }
};

