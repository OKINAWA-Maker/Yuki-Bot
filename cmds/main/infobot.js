import os from 'os';
import { prepareWAMessageMedia } from 'baileys';
import db from '#db';

export default {
  command: ['infobot', 'botinfo'],
  category: 'main',
  description: 'Obtener información del bot.',

  run: async ({ msg, sock, usedPrefix, command }) => {

    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';

    const botSettings = db.getSettings(botId) || {};

    const botname = botSettings.botname || 'Bot';
    const namebot = botSettings.namebot || 'Bot';
    const monedas = botSettings.currency || 'Yenes';

    const banner = botSettings.banner || '';

    const prefijo = botSettings.prefix;

    const owner = botSettings.owner || '';

    const canalId = botSettings.newsletter_id || '';

    const canalName =
      botSettings.nameid ||
      'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐';


    const link =
      botSettings.link ||
      'https://whatsapp.com/channel/0029VbDGJwNK5cD8WfuLlt26';


    let desar = 'Oculto';


    if (
      owner &&
      !isNaN(owner.replace(/@s\.whatsapp\.net$/, ''))
    ) {

      const userData = db.getUser(owner);

      desar = userData?.genre || 'Oculto';

    }


    const platform = os.type();

    const now = new Date();

    const colombianTime =
      new Date(
        now.toLocaleString(
          'en-US',
          {
            timeZone:'America/Bogota'
          }
        )
      );


    const nodeVersion = process.version;

    const sistemaUptime = rTime(os.uptime());

    const uptime = process.uptime();


    const uptimeDate =
      new Date(
        colombianTime.getTime() -
        uptime * 1000
      );


    const formattedUptimeDate =
      uptimeDate
      .toLocaleString(
        'es-ES',
        {
          weekday:'long',
          year:'numeric',
          month:'long',
          day:'numeric',
          hour:'2-digit',
          minute:'2-digit'
        }
      )
      .replace(
        /^./,
        m => m.toUpperCase()
      );


    const isOficialBot =
      botId ===
      (
        global.sock?.user?.id?.split(':')[0] &&
        global.sock.user.id.split(':')[0] +
        '@s.whatsapp.net'
      );


    const botType =
      isOficialBot
      ? 'Principal/Owner'
      : 'Sub Bot';
    const todosUsuarios = db.getUser();
    const usuarios = Array.isArray(todosUsuarios) ? todosUsuarios.length : 0;
    const comandos = global.comandos?.size || 0;
    const subbots = contarSubBots();




    try {


      const message =
        `⿻ ㅤ ✿ ㅤ *I𝗇𝖿𝗈 B𝗈ƚ* ㅤ 性

> ₊· ✿ N𝗈𝗆𝖻ꭇᧉ » *${botname}*
> ₊· ✤ Tı𝗉𝗈 » *${botType}*
> ₊· ✽ M𝗈𝗇ᧉ𝖽⍺ » *${monedas}*
> ₊· ꕥ D𝗎ᧉñ𝗈 » *${owner ? `@${owner.split('@')[0]}` : 'Oculto'}*

> ₊· ✥ Pꭇᧉ𝖿ı𝗃𝗈 » *${
          prefijo === 1
            ? 'sin prefijos'
            : (Array.isArray(prefijo)
              ? prefijo.join(', ')
              : prefijo || '/')
        }*
> ₊· ✿ P𝗅⍺ƚ⍺𝖿𝗈ꭇ𝗆⍺ » *${platform}*
> ₊· ✤ N𝗈𝖽ᧉJS » *${nodeVersion}*
> ₊· ꕥ A𝖼ƚı𝗏𝗈 𝖽ᧉ𝗌𝖽ᧉ » *${formattedUptimeDate}*
> ₊· ✽ Sı𝗌ƚᧉ𝗆⍺ A𝖼ƚı𝗏𝗈 » *${sistemaUptime}*

ㅤ
ㅤ    ⿻ ㅤ ✿ I𝗇𝖿𝗈 D⍺ƚ⍺𝖻⍺𝗌ᧉ ㅤ 性

> ₊· ✿ U𝗌𝗎⍺ꭇı𝗈𝗌 » *${usuarios.toLocaleString()}*
> ₊· ✤ C𝗈𝗆⍺𝗇𝖽𝗈𝗌 » *${comandos.toLocaleString()}*
> ₊· ꕥ S𝗎𝖻 木 𝖻𝗈ƚ𝗌 » *${subbots === null ? "No disponible" : subbots}*
> ₊· ✥ C⍺𝗇⍺𝗅 » *${canalName}*

> ₊· ✽ Lı𝗇𝗄 » ${link}

> ᥫ᭡ 𝒁𝒆𝒓𝒐 𝑻𝒘𝒐 ᥫ᭡`.trim();



      await sock.sendMessage(
        msg.chat,
        banner.includes('.mp4') ||
        banner.includes('.webm')

        ?

        {
          video:{
            url:banner
          },
          gifPlayback:true,
          caption:message,
          contextInfo:{
            mentionedJid:[
              owner,
              msg.sender
            ],
            isForwarded:true,
            forwardedNewsletterMessageInfo:{
              newsletterJid:canalId,
              serverMessageId:'0',
              newsletterName:canalName
            }
          }
        }


        :


        {
          text:message,

          linkPreview:
          link && banner

          ?

          await prepareWAMessageMedia(
            {
              image:{
                url:banner
              }
            },
            {
              upload:sock.waUploadToServer,
              mediaTypeOverride:'thumbnail-link'
            }
          )
          .then(({imageMessage})=>({
            'canonical-url':link,
            'matched-text':link,
            title:botname,
            description:`${namebot}`,
            jpegThumbnail:
            imageMessage?.jpegThumbnail
            ?
            Buffer.from(imageMessage.jpegThumbnail)
            :
            undefined
          }))

          :

          undefined,


          contextInfo:{
            mentionedJid:[
              owner,
              msg.sender
            ],
            isForwarded:true,
            forwardedNewsletterMessageInfo:{
              newsletterJid:canalId,
              serverMessageId:'0',
              newsletterName:canalName
            }
          }
        },


        {
          quoted:msg
        }

      );


    } catch(e) {

      return msg.reply(
`> An unexpected error occurred while executing command *${usedPrefix + command}*.

> [Error: *${e.message}*]`
      );

    }

  }
};



function rTime(seconds) {

  seconds = Number(seconds);

  const d =
  Math.floor(
    seconds / (3600 * 24)
  );

  const h =
  Math.floor(
    seconds % (3600 * 24) / 3600
  );

  const m =
  Math.floor(
    seconds % 3600 / 60
  );

  const s =
  Math.floor(
    seconds % 60
  );


  return (
    (d ? `${d} día(s), ` : '') +
    (h ? `${h} hora(s), ` : '') +
    (m ? `${m} minuto(s), ` : '') +
    (s ? `${s} segundo(s)` : '')
  );

}


function contarSubBots() {
  if (!Array.isArray(global.conns)) return 0;
  return global.conns.filter((x) => x && x !== global.sock && x.user).length;
}
