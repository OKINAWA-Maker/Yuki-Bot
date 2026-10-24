import db from '#db';

export default {
  command: ['setage'],
  category: 'profile',
  description: 'Establecer tu edad.',
  run: async ({ msg, args, usedPrefix, command }) => {
    const raw = (args[0] || '').trim();
    const age = parseInt(raw, 10);
    if (!/^\d+$/.test(raw) || age < 5 || age > 120) {
      return msg.reply(`《✧》 Ingresa una edad válida.\n✐ Ejemplo:\n> ${usedPrefix + command} *18*`);
    }
    db.setUser(msg.sender, 'age', age);
    return msg.reply(`✎ Se ha establecido tu edad como: *${age} años*`);
  },
};
