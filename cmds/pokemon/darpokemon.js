import db from '#db';
import { getUserData, save, findOwned, isEnabled, offText } from '../../lib/pokemon.js';

export default {
  command: ['darpokemon', 'pokegift', 'giftpoke', 'pkmgift'],
  category: 'pokemon',
  description: 'Regalar un Pokémon a otro usuario (citando o mencionando).',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    try {
      const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || null;
      const name = args.filter((a) => !a.startsWith('@')).join(' ').trim();
      if (!name) return msg.reply(`❀ Escribe el nombre del Pokémon y cita o menciona al usuario que lo recibirá.\n> Ejemplo » *${usedPrefix + command} pikachu* (citando su mensaje)`);
      if (!targetId) return msg.reply(`❀ Debes mencionar o citar el mensaje del destinatario.`);
      if (targetId === msg.sender) return msg.reply(`ꕥ No puedes regalarte un Pokémon a ti mismo.`);
      const sender = getUserData(msg.sender);
      const poke = findOwned(sender, name);
      if (!poke) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${name}*.`);
      if (poke.fav) return msg.reply(`ꕥ *${poke.nick || poke.name}* está marcado como favorito ⭐. Quítale el favorito con *${usedPrefix}pkmfav ${poke.nick || poke.name}* para poder regalarlo.`);
      sender.pokemon.splice(sender.pokemon.indexOf(poke), 1);
      getUserData(targetId).pokemon.push(poke);
      save();
      const senderName = db.getUser(msg.sender)?.name?.trim() || msg.sender.split('@')[0];
      const receiverName = db.getUser(targetId)?.name?.trim() || targetId.split('@')[0];
      await sock.reply(msg.chat, `❀ *${poke.name}* ha sido regalado a *${receiverName}* por *${senderName}*.`, msg, { mentions: [targetId] });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
