import db from '#db';
import { getUserData, findOwned, pendingTrades, cleanTrades, isEnabled, offText } from '../../lib/pokemon.js';

const EXPIRE = 2 * 60 * 1000;
const nameOf = (jid) => db.getUser(jid)?.name?.trim() || jid.split('@')[0];

export default {
  command: ['pkmtrade', 'tradepoke', 'pokecambio'],
  category: 'pokemon',
  description: 'Proponer un intercambio de Pokémon a otro usuario.',
  run: async ({ msg, sock, args, usedPrefix, command }) => {
    if (msg.isGroup && !isEnabled(msg.chat)) return msg.reply(offText(usedPrefix));

    try {
      const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || null;
      const clean = args.filter((a) => !a.startsWith('@')).join(' ');
      const [mine, theirs] = clean.split('|').map((s) => s.trim());
      if (!mine || !theirs) {
        return msg.reply(`❀ Escribe tu Pokémon y el de la otra persona separados por *|*, y cita o menciona a quien recibirá la oferta.\n> Ejemplo » *${usedPrefix + command} pikachu | eevee*`);
      }
      if (!targetId) return msg.reply(`❀ Debes mencionar o citar el mensaje del destinatario.`);
      if (targetId === msg.sender) return msg.reply(`ꕥ No puedes hacer un cambio contigo mismo.`);
      cleanTrades();
      if ([...pendingTrades.values()].some((t) => t.from === msg.sender)) {
        return msg.reply(`ꕥ Ya tienes una oferta pendiente. Espera a que respondan o cancélala con *${usedPrefix}pkmrechazar*.`);
      }
      if (pendingTrades.has(targetId)) {
        return msg.reply(`ꕥ Esa persona ya tiene una oferta pendiente. Intenta de nuevo en un momento.`);
      }
      const me = findOwned(getUserData(msg.sender), mine);
      if (!me) return msg.reply(`ꕥ No tienes ningún Pokémon llamado *${mine}*.`);
      if (me.fav) return msg.reply(`ꕥ *${me.nick || me.name}* está marcado como favorito ⭐. Quítale el favorito con *${usedPrefix}pkmfav ${me.nick || me.name}* para poder cambiarlo.`);
      const other = findOwned(getUserData(targetId), theirs);
      if (!other) return msg.reply(`ꕥ Esa persona no tiene ningún Pokémon llamado *${theirs}*.`);
      if (other.fav) return msg.reply('ꕥ Ese Pokémon es favorito de su dueño y no se puede pedir en un cambio.');
      pendingTrades.set(targetId, { from: msg.sender, mineUid: me.uid, theirUid: other.uid, expires: Date.now() + EXPIRE });
      await sock.reply(msg.chat, `❀ *${nameOf(msg.sender)}* quiere cambiar su *${me.name}* (nv. ${me.level}) por el *${other.name}* (nv. ${other.level}) de @${targetId.split('@')[0]}.\nⴵ Expira en » *2 minutos*\n> Acepta con *${usedPrefix}pkmaceptar* o rechaza con *${usedPrefix}pkmrechazar*`, msg, { mentions: [targetId] });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};
