cd ~/YukiBot-MD

cp cmds/group/options.js cmds/group/options.js.bak
cp cmds/group/warn.js cmds/group/warn.js.bak

cat > cmds/group/options.js <<'EOF'
import db from '#db';
export default {
  command: ['welcome', 'bienvenida', 'goodbye', 'despedida', 'alerts', 'alertas', 'nsfw', 'antilink', 'antienlaces', 'antilinks', 'antistatus', 'antiestados', 'rpg', 'economy', 'economia', 'gacha', 'adminonly', 'onlyadmin', 'antitoxic', 'antitoxico', 'antispam', 'expulsar'],
  category: 'group',
  description: 'Configurar opciones del grupo.',
  isAdmin: true,
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    let chatData = db.getChat(msg.chat);
    const botId = sock.user.id.split(':')[0] + "@s.whatsapp.net";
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
    const current = chatData[normalizedKey] === true || chatData[normalizedKey] === 1;
    const estado = current ? '✓ Activado' : '✗ Desactivado';
    const nombreBonito = featureNames[normalizedKey] || `la función *${normalizedKey}*`;
    const titulo = featureTitles[normalizedKey] || normalizedKey;
    const types = messages[normalizedKey] || "";
    if (!stateArg) {
      return msg.reply(
        `⿻ ㅤ ✿ ㅤ *F𝗎𝗇𝖼ı𝗈𝗇* ㅤ 性
> ₊·✿ F𝗎𝗇𝖼ı𝗈𝗇 » *${normalizedKey}*
> ₊·❀ E𝗌ƚ⍺𝖽𝗈 » *${current ? 'Actívado ✓' : 'Desactivado ✗'}*
> ₊·✽ E𝗇 » *Chat Local*

> Hasumi`
      );
    }

    if (!validStates.includes(stateArg)) {
      return msg.reply(`✎ Estado no válido. Usa *on*, *off*, *enable* o *disable*\n\nEjemplo:\n${usedPrefix}${normalizedKey} enable`);
    }
    const enabled = ['on', 'enable'].includes(stateArg);
    const newValue = enabled ? 1 : 0;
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
EOF

cat > cmds/group/warn.js <<'EOF'
import db from '#db';
export default {
  command: ['warn'],
  category: 'group',
  description: 'Darle una advertencia a un miembro del grupo.',
  isAdmin: true,
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    db.setCreate('chats', msg.chat, 'warnLimit', 3);
    db.setCreate('chats', msg.chat, 'expulsar', 1);
    let chat = db.getChat(msg.chat);
    const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || null;
    const reason = msg.mentionedJid?.length > 0 ? args.slice(1).join(' ') || 'Sin razón.' : args.slice(0).join(' ') || 'Sin razón.';
    try {
      if (!targetId) {
        return msg.reply('*₊·✿* Debes *mencionar o responder* al *usuario* que deseas *advertir.*');
      }
      db.setCreate('chat_users', [msg.chat, targetId], 'warnings', []);
      let user = db.getChatUser(msg.chat, targetId);
      let warnings = user.warnings;
      if (typeof warnings === 'string') {
        try { warnings = JSON.parse(warnings); } catch { warnings = []; }
      }
      const now = new Date();
      const timestamp = now.toLocaleString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      warnings.unshift({ reason, timestamp, by: msg.sender });
      db.setChatUser(msg.chat, targetId, 'warnings', warnings);
      const total = warnings.length;
      const userGlobal = db.getUser(targetId);
      const name = userGlobal?.name || 'Usuario';
      const warningList = warnings.map((w, i) => {
        const index = total - i;
        return `\`#${index}\` » ${w.reason}\n> » Fecha: ${w.timestamp}`;
      }).join('\n');
      let message = `✐ Se ha añadido una advertencia a @${targetId.split('@')[0]}.\n✿ Advertencias totales \`(${total})\`:\n\n${warningList}`;
      const warnLimit = chat.warnLimit || 3;
      const expulsar = chat.expulsar === 1 || chat.expulsar === true;
      if (total >= warnLimit && expulsar) {
        try {
          await sock.groupParticipantsUpdate(msg.chat, [targetId], 'remove');
          db.setChatUser(msg.chat, targetId, 'warnings', []);
          message += `\n\n> ❖ El usuario ha alcanzado el límite de advertencias y fue expulsado del grupo.`;
        } catch {
          message += `\n\n> ❖ El usuario alcanzó el límite, pero no se pudo expulsar automáticamente.`;
        }
      } else if (total >= warnLimit && !expulsar) {
        message += `\n\n> ❖ El usuario ha alcanzado el límite de advertencias.`;
      }
      await sock.reply(msg.chat, message, msg, { mentions: [targetId] });
    } catch (e) {
      return msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
EOF

node --check cmds/group/options.js
node --check cmds/group/warn.js
