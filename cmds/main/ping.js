export default {
  command: ['ping', 'p'],
  description: "Muestra la velocidad de respuesta del bot.",
  category: 'main',

  run: async ({ msg, sock }) => {
    const sent = await sock.sendMessage(
      msg.chat,
      {
        text: '₊·✰ Cαlculαndᦅ Lαtᧉncıα...'
      },
      { quoted: msg }
    );

    const latency = Date.now() - sent.messageTimestamp * 1000;

    await sock.sendMessage(
      msg.chat,
      {
        text: `*₊·✰ Lαtᧉncıα* » *\`${latency} ms\`*`,
        edit: sent.key
      }
    );
  }
};
