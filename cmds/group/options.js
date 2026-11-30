import db from '#db';
import database from '../../core/system/database.js';

const NEWSLETTER_CONTEXT = {
  isForwarded: true,
  forwardedNewsletterMessageInfo: {
    newsletterJid: '120363426952208607@newsletter',
    serverMessageId: '0',
    newsletterName: 'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐'
  }
};

function esOwner(sender) {
  const owners = global.owner || [];
  const num = String(sender || '').split('@')[0].replace(/\D/g, '');
  return owners.map(n => String(n).replace(/\D/g, '')).includes(num);
}

function getGlobalLocks(botSettings) {
  try {
    return JSON.parse(botSettings.globalLocks || '{}');
  } catch {
    return {};
  }
}

export default {
  command: ['welcome', 'bienvenida', 'goodbye', 'despedida', 'alerts', 'alertas', 'nsfw', 'antilink', 'antienlaces', 'antilinks', 'antistatus', 'antiestados', 'rpg', 'economy', 'economia', 'gacha', 'adminonly', 'onlyadmin', 'antitoxic', 'antitoxico', 'antispam', 'expulsar'],
  category: 'group',
  description: 'Configurar opciones del grupo.',
  isAdmin: true,
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    let chatData = db.getChat(msg.chat);
    const botId = sock.user.id.split(':')[0] + "@s.whatsapp.net";
    db.setCreate('settings', botId, 'globalLocks', '{}');
    const botSettings = db.getSettings(botId) || {};
    const botname = botSettings.botname || 'Bot';
    const stateArg = args[0]?.toLowerCase();
    const validStates = ['on', 'off', 'enable', 'disable'];
    const mapTerms = {
      antilinks: 'antilinks',
      antienlaces: 'antilinks',
      antilink: 'antilinks',
      antistatus: 'antistatus',
      antiestados: 'antistatus',
      welcome: 'welcome',
      bienvenida: 'welcome',
      goodbye: 'goodbye',
      despedida: 'goodbye',
      alerts: 'alerts',
      alertas: 'alerts',
      economy: 'economy',
      economia: 'economy',
      adminonly: 'adminonly',
      onlyadmin: 'adminonly',
      nsfw: 'nsfw',
      rpg: 'gacha',
      gacha: 'gacha',
      expulsar: 'expulsar'
    };
    const featureNames = {
      antilinks: 'el *AntiEnlace*',
      antistatus: 'el *AntiEstado*',
      welcome: 'el mensaje de *Bienvenida*',
      goodbye: 'el mensaje de *Despedida*',
      alerts: 'las *Alertas*',
      economy: 'los comandos de *Economía*',
      gacha: 'los comandos de *Gacha*',
      adminonly: 'el modo *Solo Admin*',
      nsfw: 'los comandos *NSFW*',
      expulsar: 'la *Expulsión automática* por advertencias'
    };
    const featureTitles = {
      antilinks: 'AntiEnlace',
      antistatus: 'AntiEstado',
      welcome: 'Bienvenida',
      goodbye: 'Despedida',
      alerts: 'Alertas',
      economy: 'Economía',
      gacha: 'Gacha',
      adminonly: 'AdminOnly',
      nsfw: 'NSFW',
      expulsar: 'Expulsión Automática'
    };
    const messages = {
      antilinks: `> Si el *antienlace* está activado, *${botname}* eliminará a todos los usuarios que envíen links de otros grupos.`,
      antistatus: `> Si el *antiestado* está activado, *${botname}* eliminará a todos los usuarios que envié o mencionen al grupo en sus estado.`,
      welcome: `> Si el mensaje de bienvenida está activado, *${botname}* enviará un mensaje de bienvenida a los nuevos miembros del grupo.`,
      goodbye: `> Si el mensaje de despedida está activado, *${botname}* enviará un mensaje de despedida en el momento que un usuario abandone el grupo.`,
      alerts: `> Si las alertas están activadas, *${botname}* avisará a los administradores cuando se realicen cambios en admins.`,
      adminonly: `> Si el modo *Solo Admin* está activado, solo los administradores podrán utilizar los comandos de *${botname}*.`,
      expulsar: `> Si la *expulsión automática* está activada, *${botname}* expulsará del grupo al usuario que alcance el límite de advertencias con *${usedPrefix}warn*.`
    };
    const normalizedKey = mapTerms[command] || command;
    if (normalizedKey === 'expulsar') {
      db.setCreate('chats', msg.chat, 'expulsar', 1);
      chatData = db.getChat(msg.chat);
    }

    const globalLocks = getGlobalLocks(botSettings);
    const isLocked = globalLocks[normalizedKey] === true;
    const isOwnerUser = esOwner(msg.sender);
    const titulo = featureTitles[normalizedKey] || normalizedKey;

    const current = chatData[normalizedKey] === true || chatData[normalizedKey] === 1;

    if (!stateArg) {
      return msg.reply(
        `⿻ ㅤ ✿ ㅤ *F𝗎𝗇𝖼ı𝗈𝗇* ㅤ 性
> ₊·✿ F𝗎𝗇𝖼ı𝗈𝗇 » *${normalizedKey}*
> ₊·❀ E𝗌ƚ⍺𝖽𝗈 » *${current ? 'Actívado ✓' : 'Desactivado ✗'}*
> ₊·✽ E𝗇 » *${isLocked ? 'Chat Global 🔒' : 'Chat Local'}*

> Hasumi`
      );
    }

    if (!validStates.includes(stateArg)) {
      return msg.reply(`✎ Estado no válido. Usa *on*, *off*, *enable* o *disable*\n\nEjemplo:\n${usedPrefix}${normalizedKey} enable`);
    }

    const enabled = ['on', 'enable'].includes(stateArg);
    const newValue = enabled ? 1 : 0;

    // Admin (no owner) intentando tocar una función bloqueada globalmente
    if (!isOwnerUser && isLocked) {
      return sock.sendMessage(
        msg.chat,
        { text: `ꕥ Lo siento, el owner ha desactivado \`${titulo}\`.`, contextInfo: NEWSLETTER_CONTEXT },
        { quoted: msg }
      );
    }

    if (isOwnerUser) {
      const yaEstaba = enabled ? !isLocked : isLocked;
      if (yaEstaba) {
        return msg.reply(`✎ *${titulo}* ya estaba *${enabled ? 'en la normalidad' : 'desactivado globalmente'}*.`);
      }

      const rawDb = database.db;
      rawDb.prepare(`UPDATE chats SET ${normalizedKey} = ?`).run(newValue);
      db.clearCache('chat');

      globalLocks[normalizedKey] = !enabled;
      db.setSettings(botId, 'globalLocks', JSON.stringify(globalLocks));

      return msg.reply(
        `⿻ ㅤ ✿ ㅤ *F𝗎𝗇𝖼ı𝗈𝗇* ㅤ 性
> ₊·✿ F𝗎𝗇𝖼ı𝗈𝗇 » *${normalizedKey}*
> ₊·❀ E𝗌ƚ⍺𝖽𝗈 » *${enabled ? 'Actívado ✓' : 'Desactivado ✗'}*
> ₊·✽ E𝗇 » *Chat Global*

> Hasumi`
      );
    }

    // Admin normal, función no bloqueada: comportamiento original (solo este chat)
    if ((chatData[normalizedKey] === 1 && enabled) || (chatData[normalizedKey] === 0 && !enabled) || (chatData[normalizedKey] === true && enabled) || (chatData[normalizedKey] === false && !enabled)) {
      return msg.reply(`✎ *${titulo}* ya estaba *${enabled ? 'activado' : 'desactivado'}*.`);
    }
    chatData[normalizedKey] = newValue;
    db.setChat(msg.chat, normalizedKey, newValue);
    return msg.reply(
      `⿻ ㅤ ✿ ㅤ *F𝗎𝗇𝖼ı𝗈𝗇* ㅤ 性
> ₊·✿ F𝗎𝗇𝖼ı𝗈𝗇 » *${normalizedKey}*
> ₊·❀ E𝗌ƚ⍺𝖽𝗈 » *${enabled ? 'Actívado ✓' : 'Desactivado ✗'}*
> ₊·✽ E𝗇 » *Chat Local*

> Hasumi`
    );
  }
};
