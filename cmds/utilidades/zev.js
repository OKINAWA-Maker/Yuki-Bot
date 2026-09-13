export default {
  command: ['nave'],
  category: 'utilidades',
  description: 'Jugar ZEV (Hasumi Games)',
  run: async ({ msg, sock }) => {
    const url = 'https://zev-hasumi.surge.sh/galaga.html';

    await sock.sendMessage(msg.chat, {
      text:
        `「✿」 *ZEV* ◢ Hasumi Games ◤\n\n` +
        `🚀 Juego entretenido\n\n` +
        `Link 》 ${url}\n\n` +
        `Creado por › *Hasumi y Zev*`
    }, { quoted: msg });
  }
};
