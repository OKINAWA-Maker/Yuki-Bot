export default {
  command: ['shorten', 'acortar'],
  category: 'utilidades',
  description: 'Acorta un enlace largo.',
  run: async ({ msg, usedPrefix, command, args }) => {
    const link = args[0]

    if (!link) {
      return msg.reply(`Debes *proporcionar un link*.\n> Ejemplo: *${usedPrefix + command} https://ejemplo.com/pagina-muy-larga*`)
    }

    let url
    try {
      url = new URL(link)
    } catch {
      return msg.reply('Ese *no parece un link válido*. Asegúrate de incluir *http://* o *https://*.')
    }

    try {
      const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }

      const shortUrl = await (async () => {
        try {
          const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url.href)}`, { headers })
          if (res.ok) {
            const text = await res.text()
            if (text.startsWith('http')) return text.trim()
          }
        } catch {}

        const res2 = await fetch(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(url.href)}`, { headers })
        if (res2.ok) {
          const text2 = await res2.text()
          if (text2.startsWith('http')) return text2.trim()
        }

        throw new Error('Ningún servicio de acortado respondió correctamente')
      })()

      await msg.reply(
        `⿻ ㅤ ✿ ㅤ *LᎥɳk - Iɳfσ* ㅤ 性

> ₊·✿ Oɾıɠıɳ⍺𝗅 » ${url.href}

> ₊·❀ Cσɾƚσ » ${shortUrl.trim()}`
      )
    } catch (e) {
      return msg.reply(`> Ocurrió un error al ejecutar *${usedPrefix + command}*.\n> [Error: *${e.message}*]`)
    }
  }
}
