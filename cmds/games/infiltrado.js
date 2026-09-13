import {
  getGame, createGame, deleteGame, JOIN_WINDOW_MS, MIN_PLAYERS, MAX_PLAYERS
} from '../../core/games/infiltradoState.js';
import { iniciarRonda } from '../../core/games/infiltradoEngine.js';

export default {
  command: ['infiltrado'],
  category: 'games',
  description: 'Iniciar una partida de Infiltrado.',
  run: async ({ msg, sock, args, isAdmins }) => {
    if (!msg.isGroup) return msg.reply('Solo funciona en grupos.');

    const sub = (args[0] || '').toLowerCase();
    const existing = getGame(msg.chat);

    if (sub === 'cancelar') {
      if (!existing) return msg.reply('No hay ninguna partida activa.');
      if (existing.hostId !== msg.sender && !isAdmins) {
        return msg.reply('Solo quien inicio la partida o un administrador puede cancelarla.');
      }
      deleteGame(msg.chat);
      return sock.sendMessage(msg.chat, { text: 'Partida cancelada.' });
    }

    if (sub === 'empezar') {
      if (!existing) return msg.reply('No hay ninguna partida en espera.');
      if (existing.phase !== 'lobby') return msg.reply('La partida ya esta en curso.');
      if (existing.hostId !== msg.sender && !isAdmins) {
        return msg.reply('Solo quien inicio la partida o un administrador puede forzar el inicio.');
      }
      clearTimeout(existing.joinTimer);
      return iniciarRonda(sock, existing);
    }

    if (existing) {
      return msg.reply('Ya hay una partida en curso o en espera de jugadores en este grupo.');
    }

    const game = createGame(msg.chat, msg.sender);

    await sock.sendMessage(msg.chat, {
      text: `Partida de Infiltrado creada por @${msg.sender.split('@')[0]}.\n` +
        `Usa .unirse para participar.\n` +
        `Minimo ${MIN_PLAYERS}, maximo ${MAX_PLAYERS} jugadores.\n` +
        `Inicia automaticamente en ${Math.floor(JOIN_WINDOW_MS / 1000)} segundos, o antes con .infiltrado empezar.`,
      mentions: [msg.sender]
    });

    game.joinTimer = setTimeout(() => iniciarRonda(sock, game), JOIN_WINDOW_MS);
  }
};
