import db from '#db';

const linkRegex = /chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})(?:\s+[0-9]{1,3})?/i;

async function getGroupName(sock, chatId) {
  try {
    const metadata = await sock.groupMetadata(chatId);
    return metadata.subject || 'Grupo desconocido';
  } catch {
    return 'Chat privado';
  }
}

export default {
  command: ['invite', 'invitar'],
  category: 'main',
  description: 'Invitar el bot a un grupo.',

  run: async ({ msg, sock, args }) => {
    try {

      let user = db.getUser(msg.sender);

      if (!user) {
        db.setUser(msg.sender, 'jointime', 0);
        user = db.getUser(msg.sender);
      }

      const grupo = msg.isGroup
        ? await getGroupName(sock, msg.chat)
        : 'Chat privado';

      const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';

      const botSettings = db.getSettings(botId) || {};
      const botname = botSettings.botname || 'Bot';
      const dueño = botSettings.owner || '';

      const cooldown = 3600000;

      const lastInvite = user?.jointime || 0;
      const nextTime = lastInvite + cooldown;

      if (Date.now() - lastInvite < cooldown) {
        return msg.reply(
          `ꕥ Espera *${msToTime(nextTime - Date.now())}* para volver a enviar otra invitación.`
        );
      }

      if (!args || !args.length) {
        return msg.reply(
          '《✧》 Ingresa el enlace para invitar al bot a tu grupo.'
        );
      }

      const link = args.join(' ');
      const match = link.match(linkRegex);

      if (!match || !match[1]) {
        return msg.reply(
          '《✧》 El enlace ingresado no es válido o está incompleto.'
        );
      }

      const mainBot =
        global.sock?.user?.id?.split(':')[0] + '@s.whatsapp.net';

      const isOwnerBot = botId === mainBot;

      const botType = isOwnerBot
        ? 'Principal/Owner'
        : 'Sub Bot';

      const pp = await sock.profilePictureUrl(
        msg.sender,
        'image'
      ).catch(
        () => 'https://cdn.hasumi-wabot.my.id/files/2PVh.jpeg'
      );

      const userName = user?.name || 'Usuario';

      const sugg = `❀ 𝗦𝗢𝗟𝗜𝗖𝗜𝗧𝗨𝗗 𝗥𝗘𝗖𝗜𝗕𝗜𝗗𝗔

✩ *Usuario ›* ${userName}
✿ *Enlace ›* ${link}
✿ *Chat ›* ${grupo}

➤ 𝗜𝗡𝗙𝗢 𝗕𝗢𝗧

♡ *Socket ›* ${botType}
★ *Nombre ›* ${botname}
❐ *Versión ›* @latest`;

      if (isOwnerBot) {

        for (const num of global.owner) {
          try {
            await sock.sendMessage(
              `${num}@s.whatsapp.net`,
              {
                image: { url: pp },
                caption: sugg
              }
            );
          } catch {}
        }

      } else {

        const destino = dueño || botId;

        await sock.sendMessage(
          destino,
          {
            image: { url: pp },
            caption: sugg
          }
        ).catch(() => {});

      }

      await sock.reply(
        msg.chat,
        '❀ El enlace fue enviado correctamente. ¡Gracias por tu invitación! ฅ^•ﻌ•^ฅ',
        msg
      );

      db.setUser(
        msg.sender,
        'jointime',
        Date.now()
      );

    } catch (e) {

      console.error('INVITE ERROR:', e);

      msg.reply(
        `《✧》 Error ejecutando invite.\n\n${e.message}`
      );

    }
  }
};


function msToTime(duration) {

  let minutes = Math.floor(
    (duration / (1000 * 60)) % 60
  );

  let seconds = Math.floor(
    (duration / 1000) % 60
  );

  let hours = Math.floor(
    (duration / (1000 * 60 * 60)) % 24
  );

  hours = hours < 10 ? '0' + hours : hours;
  minutes = minutes < 10 ? '0' + minutes : minutes;
  seconds = seconds < 10 ? '0' + seconds : seconds;

  if (hours !== '00') {
    return `${hours} Hora(s) ${minutes} Minuto(s)`;
  }

  return `${minutes} Minuto(s) ${seconds} Segundo(s)`;
}
