import axios from "axios";

export default {
  command: ["roblox"],
  category: "search",
  description: "Buscar información de un usuario de Roblox.",

  run: async ({ msg, args, sock }) => {
    const username = args.join(" ");

    if (!username) {
      return msg.reply(
        "*✿ Roblox User (｡•̀ᴗ-)✧*\n\n" +
        "✐ *Uso ›* .roblox [usuario]\n" +
        "> ● _Ejemplo ›_ .roblox Builderman"
      );
    }

    try {
      const search = await axios.post(
        "https://users.roblox.com/v1/usernames/users",
        {
          usernames: [username],
          excludeBannedUsers: true
        }
      );

      if (!search.data.data.length) {
        return msg.reply(
          "*✿ Roblox User (╥﹏╥)*\n\n" +
          "✐ *Estado ›* Usuario no encontrado"
        );
      }

      const user = search.data.data[0];

      const [
        profile,
        avatar,
        friends,
        followers,
        following
      ] = await Promise.all([
        axios.get(
          `https://users.roblox.com/v1/users/${user.id}`
        ),

        axios.get(
          `https://thumbnails.roblox.com/v1/users/avatar?userIds=${user.id}&size=720x720&format=Png&isCircular=false`
        ),

        axios.get(
          `https://friends.roblox.com/v1/users/${user.id}/friends/count`
        ),

        axios.get(
          `https://friends.roblox.com/v1/users/${user.id}/followers/count`
        ),

        axios.get(
          `https://friends.roblox.com/v1/users/${user.id}/followings/count`
        )
      ]);

      const data = profile.data;

      const created = new Date(data.created)
        .toLocaleDateString("es-ES");

      const texto = `
*✿ Roblox Profile (｡•̀ᴗ-)✧*

✐ *Usuario ›* ${data.name}
✐ *Display ›* ${data.displayName}
✐ *ID ›* ${data.id}

✎ *Información (•̀ᴗ•́)و*
> ● _Creado ›_ ${created}
> ● _Estado ›_ ${data.isBanned ? "Baneado (×﹏×)" : "Activo ✓"}

✎ *Social (≧▽≦)*
> ● _Amigos ›_ ${friends.data.count}
> ● _Seguidores ›_ ${followers.data.count}
> ● _Siguiendo ›_ ${following.data.count}

✎ *Descripción (￣▽￣)*
> ${data.description || "Sin descripción (・_・;)"}

✎ *Avatar (✧ω✧)*
> Imagen del personaje Roblox

✎ *Perfil (づ｡◕‿‿◕｡)づ*
> https://www.roblox.com/users/${data.id}/profile
`;

      const image =
        avatar.data.data[0]?.imageUrl;

      if (image) {
        await sock.sendMessage(
          msg.chat,
          {
            image: {
              url: image
            },
            caption: texto
          },
          {
            quoted: msg
          }
        );
      } else {
        await msg.reply(texto);
      }

    } catch (error) {
      console.error(error);

      await msg.reply(
        "*✿ Roblox Profile (；´д｀)*\n\n" +
        "✐ *Estado ›* No se pudo obtener la información"
      );
    }
  }
};
