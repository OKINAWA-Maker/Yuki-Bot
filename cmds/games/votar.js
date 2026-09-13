import { getGame, alivePlayers } from '../../core/games/infiltradoState.js';
import { resolverVotos } from '../../core/games/infiltradoEngine.js';

export default {
  command: ['votar'],
  category: 'games',
  description: 'Votar por un jugador durante una partida de Infiltrado.',
  run: async ({ msg, sock, args }) => {
    if (!msg.isGroup) return msg.reply('Solo funciona en grupos.');

    const game = getGame(msg.chat);
    if (!game || game.phase !== 'voting') return msg.reply('No hay una votacion activa en este momento.');

    const player = game.players.get(msg.sender);
    if (!player || !player.alive) return msg.reply('No estas participando en esta partida o ya fuiste eliminado.');
    if (game.votes.has(msg.sender)) return msg.reply('Ya emitiste tu voto en esta ronda.');

    const arg = (args[0] || '').toLowerCase();
    let target = null;

    if (arg === 'skip') {
      target = 'skip';
    } else {
      target = msg.mentionedJid?.[0] || msg.quoted?.sender || null;
      if (!target || !game.players.get(target)?.alive) {
        return msg.reply('Menciona a un jugador vivo de la partida, o usa .votar skip');
      }
    }

    game.votes.set(msg.sender, target);
    await sock.sendMessage(msg.chat, {
      text: `@${msg.sender.split('@')[0]} ha votado.`,
      mentions: [msg.sender]
    });

    if (game.votes.size >= alivePlayers(game).length) {
      clearTimeout(game.voteTimer);
      await resolverVotos(sock, game);
    }
  }
};
