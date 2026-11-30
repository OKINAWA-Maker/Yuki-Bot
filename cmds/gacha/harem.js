import { promises as fs } from 'fs';
import db from '#db';

const charactersFilePath = './core/characters.json';

async function loadCharacters() {
  const data = await fs.readFile(charactersFilePath, 'utf-8');
  return JSON.parse(data);
}

function flattenCharacters(structure) {
  return Object.values(structure).flatMap(s => Array.isArray(s.characters) ? s.characters : []);
}

function parseList(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') { try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; } }
  return [];
}

export default {
  command: ['harem', 'waifus', 'claims'],
  category: 'gacha',
  description: 'Ver tus personajes reclamados.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    try {
      const chat = db.getChat(msg.chat);
      if (chat.adminonly || !chat.gacha) {
        return msg.reply(`ꕥ Los comandos de *Gacha* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}gacha on*`);
      }
      const userId = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
      const userGlobal = db.getUser(userId);
      const name = userGlobal?.name || userId.split('@')[0];
      const structure = await loadCharacters();
      const allCharacters = flattenCharacters(structure);

      // Waifus del usuario en TODOS los chats
      const owned = new Map(); // id -> chat donde se reclamó
      const rows = db.getChatUser(null) || [];
      for (const r of rows) {
        if (r.user_id !== userId) continue;
        for (const c of parseList(r.characters)) {
          const id = String(typeof c === 'object' && c !== null ? c.id : c);
          if (!owned.has(id)) owned.set(id, r.chat_id);
        }
      }

      if (owned.size === 0) {
        const isSelf = userId === msg.sender;
        const replyText = isSelf ? 'ꕥ No tienes personajes reclamados.' : `ꕥ *${name}* no tiene personajes reclamados.`;
        return sock.sendMessage(msg.chat, { text: replyText, mentions: [userId] }, { quoted: msg });
      }

      const list = [];
      for (const [id, chatId] of owned) {
        const g = db.getCharacter(id);
        const c = db.getCharacter(chatId + '__' + id);
        const value = typeof g?.value === 'number' ? g.value : (c?.value || 0);
        const jsonRec = allCharacters.find(x => String(x.id) === id);
        const charName = jsonRec?.name || c?.name || g?.name || `ID:${id}`;
        list.push({ charName, value });
      }
      list.sort((a, b) => b.value - a.value);

      const page = parseInt(args[1]) || 1;
      const perPage = 64;
      const totalPages = Math.ceil(list.length / perPage);
      if (page < 1 || page > totalPages) {
        return msg.reply(`❀ Página no válida. Hay un total de *${totalPages}* páginas.`);
      }
      const start = (page - 1) * perPage;
      const end = Math.min(start + perPage, list.length);
      let message = `✿ Personajes reclamados ✿\n`;
      message += `⌦ Usuario: *${name}*\n`;
      message += `♡ Personajes: *(${list.length})*\n\n`;
      for (let i = start; i < end; i++) {
        message += `» *${list[i].charName}* (*${list[i].value.toLocaleString()}*)\n`;
      }
      message += `\n⌦ _Página *${page}* de *${totalPages}*_`;
      if (page < totalPages) {
        const nameArgs = args.filter(arg => isNaN(parseInt(arg))).join(' ');
        message += `\n> Usa *${usedPrefix}${command} ${nameArgs} ${page + 1}* para ver la siguiente página.`;
      }
      await sock.sendMessage(msg.chat, { text: message.trim(), mentions: [userId] }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
