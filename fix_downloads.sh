#!/bin/bash
cd ~/YukiBot-MD

cp cmds/downloads/facebook.js cmds/downloads/facebook.js.bak
cp cmds/downloads/twitter.js cmds/downloads/twitter.js.bak
cp cmds/downloads/instagram.js cmds/downloads/instagram.js.bak
cp cmds/downloads/apk.js cmds/downloads/apk.js.bak
cp cmds/downloads/gdrive.js cmds/downloads/gdrive.js.bak
cp cmds/downloads/imagen.js cmds/downloads/imagen.js.bak

python3 << 'EOF'
newsletter = "{ isForwarded: True, forwardedNewsletterMessageInfo: { newsletterJid: '120363426952208607@newsletter', serverMessageId: '0', newsletterName: 'hasumı - bot - Channel' } }"
newsletter = "{ isForwarded: true, forwardedNewsletterMessageInfo: { newsletterJid: '120363426952208607@newsletter', serverMessageId: '0', newsletterName: 'hasumı - bot - Channel' } }"

patches = {
    'cmds/downloads/facebook.js': (
        "return msg.reply('《✧》 Por favor, Ingrese un enlace de Facebook.')",
        "return sock.sendMessage(msg.chat, { text: '*₊·✿* Ingresa el *link* de *Facebook* que quieras *descargar*.', contextInfo: " + newsletter + " }, { quoted: msg })"
    ),
    'cmds/downloads/twitter.js': (
        "return msg.reply('《✧》 Por favor, ingrese un enlace de Twitter/X.')",
        "return sock.sendMessage(msg.chat, { text: '*₊·✿* Ingresa el *link* de *Twitter/X* que quieras *descargar*.', contextInfo: " + newsletter + " }, { quoted: msg })"
    ),
    'cmds/downloads/instagram.js': (
        "return msg.reply('《✧》 Por favor, ingrese un enlace de Instagram.')",
        "return sock.sendMessage(msg.chat, { text: '*₊·✿* Ingresa el *link* de *Instagram* que quieras *descargar*.', contextInfo: " + newsletter + " }, { quoted: msg })"
    ),
    'cmds/downloads/apk.js': (
        "return msg.reply('《✧》 Por favor, ingresa el nombre de la aplicación.')",
        "return sock.sendMessage(msg.chat, { text: '*₊·✿* Ingresa el *nombre* de la *aplicación* que quieras *descargar*.', contextInfo: " + newsletter + " }, { quoted: msg })"
    ),
    'cmds/downloads/gdrive.js': (
        "return msg.reply('《✧》 Por favor, ingresa un link de Google Drive.')",
        "return sock.sendMessage(msg.chat, { text: '*₊·✿* Ingresa el *link* de *Google Drive* que quieras *descargar*.', contextInfo: " + newsletter + " }, { quoted: msg })"
    ),
    'cmds/downloads/imagen.js': (
        "return msg.reply('《✧》 Ingresa un término de búsqueda.');",
        "return sock.sendMessage(msg.chat, { text: '*₊·✿* Ingresa el *término* que quieras *buscar*.', contextInfo: " + newsletter + " }, { quoted: msg });"
    ),
}

for path, (old, new_) in patches.items():
    with open(path, 'r') as f:
        content = f.read()
    if old in content:
        content = content.replace(old, new_)
        with open(path, 'w') as f:
            f.write(content)
        print(f'✅ {path}')
    else:
        print(f'❌ No encontrado en {path}')
EOF

node --check cmds/downloads/facebook.js
node --check cmds/downloads/twitter.js
node --check cmds/downloads/instagram.js
node --check cmds/downloads/apk.js
node --check cmds/downloads/gdrive.js
node --check cmds/downloads/imagen.js
