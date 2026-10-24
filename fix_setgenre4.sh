#!/bin/bash

cd ~/YukiBot-MD

cp cmds/profile/setgenre.js cmds/profile/setgenre.js.bak

cat > cmds/profile/setgenre.js <<'EOF'
import db from '#db';
export default {
  command: ['setgenre'],
  category: 'profile',
  description: 'Establecer tu género.',
  run: async ({ msg, args, usedPrefix, command, sock }) => {
    const user = db.getUser(msg.sender);
    const input = args.join(' ').toLowerCase();

    const newsletter = {
      contextInfo: {
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
          newsletterJid: '120363426952208607@newsletter',
          serverMessageId: '0',
          newsletterName: 'hasumı - bot - Channel'
        }
      }
    };

    const genresList = ['Hombre', 'Mujer', 'Femboy', 'Transgénero', 'Gay', 'Lesbiana', 'No Binario', 'Pansexual', 'Bisexual', 'Asexual', 'Therian'];

    if (!input) {
      return sock.sendMessage(
        msg.chat,
        {
          text: `✿ Debes *ingresar* un *género válido*\n*❒ ejemplo* » ${usedPrefix + command} hombre`,
          ...newsletter
        },
        { quoted: msg }
      );
    }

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
      const opciones = genresList.map(g => `⌑ ${g}`).join('\n');
      return sock.sendMessage(
        msg.chat,
        {
          text: `✿ *Género inválido*\n*❒ elige* » un género de la lista\n\n❝ 𝗟𝗶𝘀𝘁𝗮 𝗱𝗲 𝗴é𝗻𝗲𝗿𝗼𝘀 ❞\n\n${opciones}`,
          ...newsletter
        },
        { quoted: msg }
      );
    }

    db.setUser(msg.sender, 'genre', genre);
    return sock.sendMessage(
      msg.chat,
      {
        text: `✿ Se ha *establecido* tu *género* como *»* *${genre}*`,
        ...newsletter
      },
      { quoted: msg }
    );
  },
};
EOF

node --check cmds/profile/setgenre.js
