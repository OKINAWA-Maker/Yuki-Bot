import db from '#db';

export default {
  command: ['delnickname', 'delnick'],
  category: 'profile',
  description: 'Eliminar tu apodo.',
  run: async ({ msg }) => {
    db.setUser(msg.sender, 'nickname', null);
    return msg.reply(`✎ Se eliminó tu apodo.`);
  },
};
