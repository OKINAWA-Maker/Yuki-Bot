import { getGameByPlayer, playerByNumber } from '../../core/games/infiltradoState.js';
import { procesarKill } from '../../core/games/infiltradoEngine.js';

export default {
  command: ['kill'],
  category: 'games',
  description: 'Eliminar a un jugador como infiltrado. Solo en privado.',
  run: async ({ msg, sock, args }) => {
    if (msg.isGroup) {
      return msg.reply('Este comando solo funciona en privado, escribeme por aqui.');
    }

    const numero = parseInt(args[0], 10);
    if (!Number.isInteger(numero)) {
      return msg.reply('Uso: .kill numero\nEjemplo: .kill 3\nRevisa la lista que te mande al iniciar la partida.');
    }

    const game = getGameByPlayer(msg.sender);
    if (!game) {
      return msg.reply('No estas en ninguna partida activa de Infiltrado.');
    }

    const victimJid = playerByNumber(game, numero);
    if (!victimJid) {
      return msg.reply('Ese numero no corresponde a ningun jugador de tu partida.');
    }

    const result = await procesarKill(sock, game, msg.sender, victimJid);
    if (!result.ok) {
      return msg.reply(result.reason);
    }

    return msg.reply('Eliminacion realizada.');
  }
};
