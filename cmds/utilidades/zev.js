export default {
  command: ['nave'],
  category: 'utilidades',
  description: 'Jugar Hasumi Games',
  run: async ({ msg, sock }) => {
    const url = 'https://hasumi-hasumi.surge.sh/galaga.html';

    await sock.sendMessage(msg.chat, {
      text:
        `「✿」 *Hasumi Games* ◢ Hasumi ◤\n\n` +
        `🚀 Juego entretenido\n\n` +
        `Link 》 ${url}\n\n` +
        `Creado por › *Hasumi*`
    }, { quoted: msg });
  }
};
