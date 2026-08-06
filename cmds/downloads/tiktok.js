import fetch from 'node-fetch'

export default {
  command: ['tiktok', 'tt'],
  category: 'downloads',
  description: 'Descargar videos de TikTok.',

  run: async ({ msg, sock, args }) => {
    if (!args[0]) {
      return msg.reply('《✧》 Ingresa un enlace de TikTok.')
    }

    const url = args[0]

    if (!url.includes('tiktok.com')) {
      return msg.reply('《✧》 El enlace no parece ser de TikTok.')
    }

    try {
      const api = `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`

      const res = await fetch(api)
      const json = await res.json()

      if (!json?.data?.play) {
        return msg.reply('《✧》 No se pudo obtener el video.')
      }

      const data = json.data

      const caption = `ㅤ۟∩　★ TikTok Download

✎ *Título:* ${data.title || 'Sin título'}
✎ *Autor:* ${data.author?.nickname || 'Desconocido'}
✎ *Likes:* ${(data.digg_count || 0).toLocaleString()}
✎ *Comentarios:* ${(data.comment_count || 0).toLocaleString()}
✎ *Vistas:* ${(data.play_count || 0).toLocaleString()}`

      await sock.sendMessage(
        msg.chat,
        {
          video: { url: data.play },
          caption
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
      msg.reply(`《✧》 Error descargando TikTok.\n${e.message}`)
    }
  }
}
