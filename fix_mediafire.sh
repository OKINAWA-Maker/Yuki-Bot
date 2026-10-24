#!/bin/bash

cd ~/YukiBot-MD

cp cmds/downloads/mediafire.js cmds/downloads/mediafire.js.bak

sed -i "s/if (!text) return msg\.reply('《✧》 Por favor, ingresa el enlace de Mediafire\.')/if (!text) return sock.sendMessage(msg.chat, { text: '*₊·✿* Ingresa el *link* de *Mediafire* que quieras *descargar*.', contextInfo: { isForwarded: true, forwardedNewsletterMessageInfo: { newsletterJid: '120363426952208607@newsletter', serverMessageId: '0', newsletterName: 'hasumı - bot - Channel' } } }, { quoted: msg })/" cmds/downloads/mediafire.js

node --check cmds/downloads/mediafire.js
