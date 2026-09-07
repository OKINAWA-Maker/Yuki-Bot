export default {
  command: ['cancelargato'],
  category: 'juegos',
  description: 'Cancela la partida activa de gato',
  run: async ({ sock, msg }) => {
    const remoteJid = msg.chat;
    const senderRaw = msg.sender;
    const games = global._gatoGames;
    if (!games) return;
    const game = games.get(remoteJid);
    if (!game) return sock.sendMessage(remoteJid, { text: 'No hay partida activa.' }, { quoted: msg });
    if (game.p1 !== senderRaw && game.p2 !== senderRaw)
      return sock.sendMessage(remoteJid, { text: 'Solo los jugadores pueden cancelar.' }, { quoted: msg });
    games.delete(remoteJid);
    await sock.sendMessage(remoteJid, { text: 'Partida cancelada.' }, { quoted: msg });
  }
};
