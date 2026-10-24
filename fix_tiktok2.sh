#!/bin/bash
cd ~/YukiBot-MD

cp cmds/downloads/tiktok.js cmds/downloads/tiktok.js.bak2

cat > cmds/downloads/tiktok.js <<'EOF'
import fetch from 'node-fetch'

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

export default {
  command: ['tiktok', 'tt'],
  category: 'downloads',
  description: 'Descargar videos/imágenes de TikTok.',

  run: async ({ msg, sock, args }) => {
    if (!args[0]) {
      return sock.sendMessage(msg.chat, {
        text: '*₊·✿* Ingresa el *link* de *TikTok* que quieras *descargar*.',
        ...newsletter
      }, { quoted: msg })
    }

    if (!args[0].includes('tiktok.com')) {
      return sock.sendMessage(msg.chat, {
        text: '*₊·✿* El enlace no parece ser de *TikTok*.',
        ...newsletter
      }, { quoted: msg })
    }

    try {
      let result = await getFromTikwm(args[0])
      if (!result) result = await getFromTdl(args[0])

      if (!result) {
        return sock.sendMessage(msg.chat, {
          text: '*₊·✿* No se pudo obtener el *contenido*.',
          ...newsletter
        }, { quoted: msg })
      }

      const { isImage, media, title, music } = result

      if (isImage) {
        for (const url of media) {
          await sock.sendMessage(
            msg.chat,
            { image: { url }, ...newsletter },
            { quoted: msg }
          )
        }
      } else {
        const caption = title ? `*✿* ${title}` : ''
        await sock.sendMessage(
          msg.chat,
          { video: { url: media[0] }, caption, ...newsletter },
          { quoted: msg }
        )
        if (music) {
          await sock.sendMessage(
            msg.chat,
            { audio: { url: music }, mimetype: 'audio/mp4' },
            { quoted: msg }
          )
        }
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

async function getFromTikwm(url) {
  try {
    const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`)
    const json = await res.json()
    if (!json?.data) return null
    const data = json.data
    if (data.images?.length) {
      return { isImage: true, media: data.images, title: data.title || '', music: data.music || null }
    }
    if (data.play) {
      return { isImage: false, media: [data.play], title: data.title || '', music: data.music || null }
    }
    return null
  } catch { return null }
}

async function getFromTdl(url) {
  try {
    const res = await fetch('https://tdl.hanifu.id/api/download', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'content-type': 'application/json',
        'origin': 'https://tdl.hanifu.id',
        'referer': 'https://tdl.hanifu.id/',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      body: JSON.stringify({ url })
    })
    const json = await res.json()
    if (!json?.data?.video) return null
    const v = json.data.video
    const urls = Array.isArray(v.urls) ? v.urls : []
    if (!urls.length) return null
    const isImage = !v.duration
    if (isImage) {
      let media = dedupeImageUrls(urls)
      if (v.thumb) media.unshift(v.thumb)
      media = [...new Set(media)]
      return { isImage: true, media, title: v.title || '', music: null }
    }
    return { isImage: false, media: urls, title: v.title || '', music: null }
  } catch { return null }
}

function dedupeImageUrls(urls) {
  const seen = new Map()
  for (const u of urls) {
    const hashMatch = u.match(/([a-f0-9]{32})~tplv/) || u.match(/photomode-sg%2F([a-f0-9]{32})/i)
    const key = hashMatch ? hashMatch[1] : u
    if (!seen.has(key)) seen.set(key, u)
  }
  return [...seen.values()]
}
EOF

node --check cmds/downloads/tiktok.js
