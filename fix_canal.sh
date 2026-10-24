cd ~/YukiBot-MD

cp cmds/group/warn.js cmds/group/warn.js.bak
cp cmds/group/delwarn.js cmds/group/delwarn.js.bak

cat > cmds/group/warn.js <<'EOF'
import db from '#db';
import { canalContextInfo } from '../../core/system/canalContext.js';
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
        return msg.reply('*₊·✿* Debes *mencionar o responder* al *usuario* que deseas *advertir.*', { contextInfo: canalContextInfo });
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
      await sock.reply(msg.chat, message, msg, { mentions: [targetId], contextInfo: canalContextInfo });
    } catch (e) {
      return msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`, { contextInfo: canalContextInfo });
    }
  },
};
EOF

cat > cmds/group/delwarn.js <<'EOF'
import db from '#db';
import { canalContextInfo } from '../../core/system/canalContext.js';
export default {
  command: ['delwarn'],
  category: 'group',
  description: 'Eliminar una advertencia de un miembro del grupo.',
  isAdmin: true,
  run: async ({ msg, sock, args }) => {
    const chat = db.getChat(msg.chat);
    const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || null;
    if (!targetId) {
      return msg.reply('*₊·✿* Debes *mencionar o responder* al *usuario* cuya *advertencia* deseas *eliminar.*', { contextInfo: canalContextInfo });
    }
    db.setCreate('chat_users', [msg.chat, targetId], 'warnings', []);
    let user = db.getChatUser(msg.chat, targetId);
    if (!user) {
      return msg.reply('《✧》 No se encontró al usuario en la base de datos.', { contextInfo: canalContextInfo });
    }
    let warnings = user.warnings;
    if (typeof warnings === 'string') {
      try { warnings = JSON.parse(warnings); } catch { warnings = []; }
    }
    const total = warnings?.length || 0;
    if (total === 0) {
      return sock.reply(msg.chat, `《✧》 El usuario @${targetId.split('@')[0]} no tiene advertencias registradas.`, msg, { mentions: [targetId], contextInfo: canalContextInfo });
    }
    const userGlobal = db.getUser(targetId);
    const name = userGlobal?.name || 'Usuario';
    const rawIndex = (msg.mentionedJid?.length > 0) ? args[1] : args[0];
    if (rawIndex?.toLowerCase() === 'all') {
      warnings = [];
      db.setChatUser(msg.chat, targetId, 'warnings', warnings);
      return sock.reply(msg.chat, `✐ Se han eliminado todas las advertencias del usuario @${targetId.split('@')[0]} (${name}).`, msg, { mentions: [targetId], contextInfo: canalContextInfo });
    }
    const index = parseInt(rawIndex);
    if (isNaN(index)) {
      return msg.reply('《✧》 Debes especificar el índice de la advertencia que deseas eliminar o usar all para borrar todas.', { contextInfo: canalContextInfo });
    }
    if (index < 1 || index > total) {
      return msg.reply(`ꕥ El índice debe ser un número entre 1 y ${total}.`, { contextInfo: canalContextInfo });
    }
    const realIndex = total - index;
    warnings.splice(realIndex, 1);
    db.setChatUser(msg.chat, targetId, 'warnings', warnings);
    await sock.reply(msg.chat, `ꕥ Se ha eliminado la advertencia #${index} del usuario @${targetId.split('@')[0]} (${name}).`, msg, { mentions: [targetId], contextInfo: canalContextInfo });
  },
};
EOF

node --check cmds/group/warn.js
node --check cmds/group/delwarn.js
