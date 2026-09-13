import axios from 'axios'

export default {

  command: ['lyrics', 'lyric', 'letra'],

  category: 'search',

  description: 'Buscar letra de una canción.',


  run: async ({ msg, args }) => {

    try {


      if (!args.length) {
        return msg.reply(
          '《✧》 Escribe el nombre de una canción.'
        )
      }


      let query = args.join(' ')


      query = query
        .replace(/\(official.*?\)/gi, '')
        .replace(/\[official.*?\]/gi, '')
        .replace(/official video/gi, '')
        .replace(/official audio/gi, '')
        .replace(/lyrics?/gi, '')
        .trim()



      let response = await axios.get(
        'https://lrclib.net/api/search',
        {
          params: {
            q: query
          },
          timeout: 10000
        }
      )


      console.log('Query lyrics:', query, '| Resultados:', JSON.stringify(response.data)?.slice(0, 500))
        let song = response.data?.[0]



      if (!song) {

        const simple = query
          .split(' ')
          .slice(0, 5)
          .join(' ')


        response = await axios.get(
          'https://lrclib.net/api/search',
          {
            params: {
              q: simple
            },
            timeout: 10000
          }
        )


        song = response.data?.[0]

      }



      if (!song) {

        return msg.reply(
          '《✧》 No encontré la letra de esa canción.'
        )

      }



      const lyrics =
        song.plainLyrics ||
        song.syncedLyrics



      if (!lyrics) {

        return msg.reply(
          '《✧》 Esta canción no tiene letra disponible.'
        )

      }



      const cleanLyrics = lyrics
        .replace(/\r/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()



      const maxLength = 3500



      for (
        let i = 0;
        i < cleanLyrics.length;
        i += maxLength
      ) {

        await msg.reply(
          cleanLyrics.slice(i, i + maxLength)
        )

      }



    } catch (e) {

      console.error(e)

      await msg.reply(
`《✧》 Error buscando letra.
${e.message}`
      )

    }

  }

}
