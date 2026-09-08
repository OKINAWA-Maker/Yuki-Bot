export default {
  command: ['femboys'],
  category: 'util',
  description: 'Muestra contactos de amigos',
  run: async ({ msg, sock }) => {
    const texto = `⿻ ㅤ 性 ㅤ FEMBOYS GRATISㅤ ✿
> ₊· ⫏⫏ ㅤ +58 412-5758434
> ₊· ⫏⫏ ㅤ +55 11 91161-2865

⿻ ㅤ 性 ㅤ CONTACTO ㅤ ✿
> ₊· ⫏⫏ ㅤ ¿Quieres hablar con estos femboys?`;

    await sock.sendMessage(msg.chat, { text: texto }, { quoted: msg });
  },
};
