#!/bin/bash

cd ~/YukiBot-MD

cp cmds/downloads/tiktok.js cmds/downloads/tiktok.js.bak

cat > cmds/downloads/tiktok.js <<'EOF'
import fetch from 'node-fetch'

export default {
  command: ['tiktok', 'tt'],
  category: 'downloads',
  description: 'Descargar videos de TikTok.',

  run: async ({ msg, sock, args }) => {
    const newsletter = {
      contextInfo: {
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
          newsletterJid: '120363426952208607@newsletter',
          serverMessageId: '0',
          newsletterName: 'hasumı - bot - Channel'
        }
      }
    }

    if (!args[0]) {
      return sock.sendMessage(msg.chat, {
        text: '*₊·✿* Ingresa el *link* de *TikTok* que quieras *descargar*.',
        ...newsletter
      }, { quoted: msg })
    }

    const url = args[0]

    if (!url.includes('tiktok.com')) {
      return sock.sendMessage(msg.chat, {
        text: '*₊·✿* El enlace no parece ser de *TikTok*.',
        ...newsletter
      }, { quoted: msg })
    }

    try {
      const api = `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`
      const res = await fetch(api)
      const json = await res.json()

      if (!json?.data?.play) {
        return sock.sendMessage(msg.chat, {
          text: '*₊·✿* No se pudo obtener el *video*.',
          ...newsletter
        }, { quoted: msg })
      }

      const data = json.data

      const caption = `*✿* ${data.title || 'Sin título'}`

      await sock.sendMessage(
        msg.chat,
        {
          video: { url: data.play },
          caption,
          ...newsletter
        },
        { quoted: msg }
      )

      if (data.music) {
        await sock.sendMessage(
          msg.chat,
          {
            audio: { url: data.music },
            mimetype: 'audio/mp4'
          },
          { quoted: msg }
        )
      }

    } catch (e) {
      console.log('TikTok error:', e)
      sock.sendMessage(msg.chat, {
        text: `*₊·✿* Error descargando *TikTok*.\n${e.message}`,
        ...newsletter
      }, { quoted: msg })
    }
  }
}
EOF

node --check cmds/downloads/tiktok.js
