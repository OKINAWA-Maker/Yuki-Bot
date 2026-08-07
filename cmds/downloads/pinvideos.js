import { exec } from 'child_process'
import fs from 'fs'
import path from 'path'
import os from 'os'

export default {
  command: [
    'pinvideos',
    'pinterestvideos',
    'pinvideo',
    'pinterestvideo'
  ],

  category: 'downloads',
  description: 'Descargar videos de Pinterest.',

  run: async ({ msg, sock, args }) => {
    if (!args[0]) {
      return msg.reply(
        '《✧》 Ingresa un enlace de Pinterest.'
      )
    }

    const url = args[0]

    if (
      !url.includes('pin.it') &&
      !url.includes('pinterest.com')
    ) {
      return msg.reply(
        '《✧》 El enlace no parece ser de Pinterest.'
      )
    }

    const file = path.join(
      os.tmpdir(),
      `pinvideo_${Date.now()}.mp4`
    )

    try {

      exec(
        `yt-dlp -f "bv*+ba/best" --merge-output-format mp4 -o "${file}" "${url}"`,
        async (err) => {

          if (err || !fs.existsSync(file)) {
            return msg.reply(
              '《✧》 No se pudo obtener el video de Pinterest.'
            )
          }

          const stats = fs.statSync(file)

          if (stats.size < 10000) {
            fs.unlinkSync(file)

            return msg.reply(
              '《✧》 El archivo obtenido no es un video válido.'
            )
          }

          await sock.sendMessage(
            msg.chat,
            {
              video: fs.readFileSync(file),
              caption:
`ㅤ۟∩　★ Pinterest Videos

✎ *Fuente:* Pinterest
✎ *Formato:* MP4
✎ *Estado:* Completado ✓`
            },
            {
              quoted: msg
            }
          )

          fs.unlinkSync(file)

        }
      )

    } catch (e) {
      console.log('Pinterest Video Error:', e)

      if (fs.existsSync(file)) {
        fs.unlinkSync(file)
      }

      msg.reply(
        `《✧》 Error descargando video.\n${e.message}`
      )
    }
  }
}
