#!/bin/bash

cd ~/YukiBot-MD

cp cmds/profile/setgenre.js cmds/profile/setgenre.js.bak

cat > cmds/profile/setgenre.js <<'EOF'
import db from '#db';
export default {
  command: ['setgenre'],
  category: 'profile',
  description: 'Establecer tu género.',
  run: async ({ msg, args, usedPrefix, command }) => {
    const user = db.getUser(msg.sender);
    const input = args.join(' ').toLowerCase();
    if (!input) return msg.reply(`✿ Debes *ingresar* un *género válido*\n*❒ ejemplo* » ${usedPrefix + command} hombre\n\n> 120363426952208607@newsletter\n> *hasumı - bot - Channel*`);
    const genresList = ['Hombre', 'Mujer', 'Femboy', 'Transgénero', 'Gay', 'Lesbiana', 'No Binario', 'Pansexual', 'Bisexual', 'Asexual', 'Therian'];
    let genre = null;
    if (!isNaN(input)) {
      const index = parseInt(input) - 1;
      if (index >= 0 && index < genresList.length) {
        genre = genresList[index];
      }
    } else {
      const found = genresList.find(g => g.toLowerCase() === input);
      if (found) genre = found;
    }
    if (!genre) {
      const opciones = genresList.map((g, i) => `${i + 1}. ${g}`).join('\n');
      return msg.reply(`《✧》 Elije un género válido.\n\nOpciones:\n${opciones}`);
    }
    db.setUser(msg.sender, 'genre', genre);
    return msg.reply(`✎ Se ha establecido tu género como: *${genre}*`);
  },
};
EOF

node --check cmds/profile/setgenre.js
