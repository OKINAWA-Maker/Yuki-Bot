import { getGame, addPlayer, MAX_PLAYERS } from '../../core/games/infiltradoState.js';

export default {
  command: ['unirse'],
  category: 'games',
  description: 'Unirte a una partida de Infiltrado en espera.',
  run: async ({ msg, sock }) => {
    if (!msg.isGroup) return msg.reply('Solo funciona en grupos.');

    const game = getGame(msg.chat);
    if (!game) return msg.reply('No hay ninguna partida en espera. Usa .infiltrado para crear una.');
    if (game.phase !== 'lobby') return msg.reply('La partida ya empezo, no se pueden unir mas jugadores.');
    if (game.players.size >= MAX_PLAYERS) return msg.reply('La partida ya alcanzo el maximo de jugadores.');

    const added = addPlayer(game, msg.sender);
    if (!added) return msg.reply('Ya estas en esta partida.');

    await sock.sendMessage(msg.chat, {
      text: `@${msg.sender.split('@')[0]} se unio a la partida. Jugadores actuales: ${game.players.size}.`,
      mentions: [msg.sender]
    });
  }
};
