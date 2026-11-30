import db from "#db"
import fetch from 'node-fetch';

export default {
  command: ['imagen', 'img', 'image'],
  description: "Busca imágenes libres y manda varias.",
  category: 'search',
  run: async ({ msg, sock, args, from }) => {
    const text = args.join(' ')
    if (!text) {
      return sock.reply(
        msg.chat,
        `✿ Ingresa un término de búsqueda.`,
        msg,
      )
    }

const bannedWords = [
  '+18', '18+', 'contenido adulto', 'contenido explícito', 'contenido sexual',
  'actriz porno', 'actor porno', 'estrella porno', 'pornstar', 'video xxx', 'xxx', 'x x x',
  'pornhub', 'xvideos', 'xnxx', 'redtube', 'brazzers', 'onlyfans', 'cam4', 'chaturbate',
  'myfreecams', 'bongacams', 'livejasmin', 'spankbang', 'tnaflix', 'hclips', 'fapello',
  'mia khalifa', 'lana rhoades', 'riley reid', 'abella danger', 'brandi love',
  'eva elfie', 'nicole aniston', 'janice griffith', 'alexis texas', 'lela star',
  'gianna michaels', 'adriana chechik', 'asa akira', 'mandy muse', 'kendra lust',
  'jordi el niño polla', 'johnny sins', 'danny d', 'manuel ferrara', 'mark rockwell',
  'porno', 'porn', 'sexo', 'sex', 'desnudo', 'desnuda', 'erótico', 'erotico', 'erotika',
  'tetas', 'pechos', 'boobs', 'boob', 'nalgas', 'culo', 'culos', 'qlos', 'trasero',
  'pene', 'verga', 'vergota', 'pito', 'chocha', 'vagina', 'vaginas', 'coño', 'concha',
  'genital', 'genitales', 'masturbar', 'masturbación', 'masturbacion', 'gemidos',
  'gemir', 'orgía', 'orgy', 'trío', 'trio', 'gangbang', 'creampie', 'facial', 'cum',
  'milf', 'teen', 'incesto', 'incest', 'violación', 'violacion', 'rape', 'bdsm',
  'hentai', 'tentacle', 'tentáculos', 'fetish', 'fetiche', 'sado', 'sadomaso',
  'camgirl', 'camsex', 'camshow', 'playboy', 'playgirl', 'playmate', 'striptease',
  'striptis', 'slut', 'puta', 'putas', 'perra', 'perras', 'whore', 'fuck', 'fucking',
  'fucked', 'cock', 'dick', 'pussy', 'ass', 'shemale', 'trans', 'transgénero',
  'transgenero', 'lesbian', 'lesbiana', 'gay', 'lgbt', 'explicit', 'hardcore',
  'softcore', 'nudista', 'nudismo', 'nudity', 'deepthroat', 'dp', 'double penetration',
  'analplay', 'analplug', 'rimjob', 'spank', 'spanking', 'lick', 'licking', '69',
  'doggystyle', 'reverse cowgirl', 'cowgirl', 'blowjob', 'bj', 'handjob', 'hj',
  'p0rn', 's3x', 'v@gina', 'c0ck', 'd1ck', 'fuk', 'fuking', 'fak', 'boobz', 'pusy',
  'azz', 'cumshot', 'sexcam', 'livecam', 'webcam', 'sexchat', 'sexshow', 'sexvideo',
  'sexvid', 'sexpics', 'sexphoto', 'seximage', 'sexgif', 'pornpic', 'pornimage',
  'pornvid', 'pornvideo', 'only fan', 'only-fans', 'only_fans', 'onlyfans.com',
  'mia khalifha', 'mia khalifah', 'mia khalifaa', 'mia khalif4', 'mia khal1fa',
  'mia khalifa +18', 'mia khalifa xxx', 'mia khalifa desnuda', 'mia khalifa porno'
]
    const lowerText = text.toLowerCase()
    const nsfwEnabled = await db.getChat(msg.chat).nsfw === 1

    if (!nsfwEnabled && bannedWords.some((word) => lowerText.includes(word))) {
      return msg.reply('✤ Este comando no permite búsquedas de contenido +18 o NSFW')
    }

    await msg.reply(mess.wait)

    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(text)}&page_size=5&mature=false`

    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(10000)
      })

      if (!res.ok) {
        console.error('Openverse HTTP:', res.status)
        return msg.reply(`✿ No se pudo realizar la búsqueda. Código: ${res.status}`)
      }

      const data = await res.json()
      const results = Array.isArray(data.results) ? data.results : []

      if (!results.length) {
        return msg.reply(`✿ No se encontraron resultados para ${text}`)
      }

      const image = results.find(item => item.thumbnail || item.url)

      if (!image) {
        return msg.reply(`✿ No se encontraron imágenes disponibles para ${text}`)
      }

      const imageUrl = image.thumbnail || image.url

      const imageRes = await fetch(imageUrl, {
        signal: AbortSignal.timeout(10000)
      })

      if (!imageRes.ok || !imageRes.headers.get('content-type')?.includes('image')) {
        return msg.reply('✿ No se pudo descargar la imagen.')
      }

      const buffer = await imageRes.buffer()

      if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
        return msg.reply('✿ La imagen no está disponible o es demasiado grande.')
      }

      await sock.sendMessage(
        msg.chat,
        { image: buffer },
        { quoted: msg }
      )

    } catch (e) {
      console.error('Error Openverse:', e)
      if (e.name === 'TimeoutError' || e.name === 'AbortError') {
        return msg.reply('✿ La búsqueda tardó demasiado. Inténtalo nuevamente.')
      }
      await msg.reply(msgglobal)
    }
  },
};