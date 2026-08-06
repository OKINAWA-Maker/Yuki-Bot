export default {

  before: async ({ msg, sock }) => {

    try {

      let buttonId =
        msg.msg?.selectedButtonId ||
        msg.message?.buttonsResponseMessage?.selectedButtonId ||
        msg.msg?.nativeFlowResponseMessage?.paramsJson ||
        ''

      let id = buttonId

      if (typeof id === 'string' && id.includes('params')) {
        try {
          id = JSON.parse(id).id
        } catch {}
      }

      if (!String(id).startsWith('spotify_')) {
        return false
      }


      const data = global.spotifyResults?.get(msg.chat)

      if (!data) {
        return msg.reply(
          '《✧》 La búsqueda de Spotify expiró. Usa nuevamente .spotify'
        )
      }



      // AUDIO
      if (id === 'spotify_audio') {

        const cmd =
          global.comandos.get('play') ||
          global.comandos.get('mp3') ||
          global.comandos.get('ytmp3')

        if (!cmd) {
          return msg.reply('《✧》 No existe el comando de audio.')
        }


        await cmd.run({
          msg,
          sock,
          args: [
            data.title,
            data.author
          ],
          usedPrefix: '.',
          command: 'play'
        })

        return true
      }



      // VIDEO
      if (id === 'spotify_video') {

        const cmd =
          global.comandos.get('play2') ||
          global.comandos.get('mp4') ||
          global.comandos.get('ytmp4')


        if (!cmd) {
          return msg.reply('《✧》 No existe el comando de video.')
        }


        await cmd.run({
          msg,
          sock,
          args: [
            data.title,
            data.author
          ],
          usedPrefix: '.',
          command: 'play2'
        })

        return true
      }




      // LETRA MEJORADA
      if (id === 'spotify_lyrics') {


        const cmd =
          global.comandos.get('lyrics') ||
          global.comandos.get('lyric') ||
          global.comandos.get('letra')


        if (!cmd) {
          return msg.reply(
            '《✧》 No existe el comando de letras.'
          )
        }



        try {


          await cmd.run({
            msg,
            sock,
            args: [
              data.title,
              data.author
            ],
            usedPrefix: '.',
            command: 'lyrics'
          })


        } catch {


          await cmd.run({
            msg,
            sock,
            args: [
              data.title
            ],
            usedPrefix: '.',
            command: 'lyrics'
          })

        }


        return true

      }



    } catch (e) {


      console.error(
        'Spotify Buttons:',
        e
      )


      await msg.reply(
`《✧》 Error ejecutando botón.

${e.message}`
      )


      return true

    }

  }

}
