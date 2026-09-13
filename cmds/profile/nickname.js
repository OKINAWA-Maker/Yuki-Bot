import db from '#db';

export default {
  command: ['nickname', 'setnick'],
  category: 'profile',
  description: 'Establecer un apodo personalizado.',
  run: async ({ msg, args, usedPrefix, command }) => {
    const nickname = args.join(' ').trim();

    if (!nickname)
      return msg.reply(`《✧》 Debes ingresar un apodo.\n✐ Ejemplo:\n> ${usedPrefix + command} *Zorrito*`);

    if (nickname.length > 20)
      return msg.reply(`《✧》 El apodo no puede tener más de 20 caracteres.`);

    db.setUser(msg.sender, 'nickname', nickname);

    return msg.reply(`✎ Listo, ahora te diré *${nickname}* ✿`);
  },
};
