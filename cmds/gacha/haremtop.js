import db from '#db';

export default {
  command: ['haremtop', 'topharem', 'topclaims'],
  category: 'gacha',
  description: 'Ver el ranking de usuarios con más waifus.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    const chat = db.getChat(msg.chat);
    if (chat.adminonly || !chat.gacha) {
      return msg.reply(`ꕥ Los comandos de *Gacha* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}gacha on*`);
    }
    try {
      const rows = db.getChatUser(null) || [];
      const owned = new Map();
      for (const r of rows) {
        let list = r.characters; if (typeof list === 'string') { try { list = JSON.parse(list); } catch { list = []; } } if (Array.isArray(list) === false) list = [];
        if (!owned.has(r.user_id)) owned.set(r.user_id, new Set());
        const set = owned.get(r.user_id);
        for (const c of list) set.add(typeof c === 'object' && c !== null ? c.id : c);
      }
      const users = [];
      for (const [jid, set] of owned) {
        if (set.size > 0) {
          const info = db.getUser(jid);
          users.push({ jid, name: info?.name || 'Usuario', count: set.size });
        }
      }
      if (users.length === 0) {
        return msg.reply('ꕥ Nadie tiene waifus todavía.');
      }
      const sorted = users.sort((a, b) => b.count - a.count);
      const page = parseInt(args[0]) || 1;
      const perPage = 10;
      const totalPages = Math.ceil(sorted.length / perPage);
      if (page < 1 || page > totalPages) {
        return msg.reply(`ꕥ Página no válida. Hay un total de *${totalPages}* páginas.`);
      }
      const start = (page - 1) * perPage;
      let text = '❀ *Usuarios con más waifus:*\n\n';
      sorted.slice(start, start + perPage).forEach((u, i) => {
        text += `✰ ${start + i + 1} » *${u.name}*\n`;
        text += `   → Waifus: *${u.count.toLocaleString()}*\n`;
      });
      text += `\n⌦ Página *${page}* de *${totalPages}*`;
      if (page < totalPages) {
        text += `\n> Para ver la siguiente página › *${usedPrefix + command} ${page + 1}*`;
      }
      await sock.sendMessage(msg.chat, { text: text.trim() }, { quoted: msg });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
