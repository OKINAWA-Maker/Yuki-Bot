import db from '#db'
import Jimp from 'jimp'
import axios from 'axios'
import fetch from 'node-fetch'

// Imagen de calavera (no es texto/emoji, se compone sobre la foto)
const SKULL_IMG_URL =
  'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f480.png'

const defaultPfp = 'https://i.imgur.com/2wjyBfQ.png'

const COOLDOWN_MS = 60 * 60 * 1000 // 1 hora

const CAUSAS = [
  'aplastado por una vaca que cayo del cielo',
  'se atraganto con un elote',
  'resbalo con una cascara de platano y nunca se levanto',
  'fue vencido en un duelo de miradas',
  'exploto por comer demasiado picante',
  'lo confundieron con un piñata',
  'se quedo dormido manejando una patineta',
  'perdio contra una maquina expendedora',
  'fue absorbido por su propio telefono',
  'se electrocuto abrazando un cargador mojado',
  'cayo en un hoyo negro casero',
  'fue derrotado por un pato muy agresivo',
  'se congelo pidiendo el ultimo hielo del congelador',
  'exploto de aburrimiento en clase',
  'fue aplastado por la responsabilidad adulta',
  'se lo llevo un ovni por curioso',
  'muerte por combo demasiado sabroso',
  'perdio una apuesta contra si mismo',
  'fue vencido por el jefe final de la vida',
  'desaparecio tratando de ser la persona mas cool del grupo',
  'se resbalo en una mancha de aceite imaginaria',
  'fue aplastado por una pila de tareas sin hacer',
  'se quedo atorado en una puerta giratoria',
  'exploto al ver la cuenta del banco',
  'fue vencido por su propia sombra',
  'se ahogo en un vaso de agua, literal',
  'fue arrastrado por una corriente de memes',
  'perdio la cabeza literalmente jugando ajedrez',
  'fue aplastado por una torre de platos sucios',
  'exploto al escuchar la alarma un lunes',
  'se cayo de la cama y jamas se supo mas de el',
  'fue absorbido por una aspiradora gigante',
  'perdio contra un semaforo en rojo',
  'se quedo pegado a una silla giratoria para siempre',
  'exploto tratando de abrir una bolsa de papitas',
  'fue vencido por un juego de mesa aburrido',
  'se congelo esperando que cargue el wifi',
  'fue aplastado por su propio ego',
  'perdio una carrera contra una tortuga',
  'exploto al pisar un lego descalzo',
  'se resbalo en el hielo de una bebida',
  'fue derrotado por el ultimo boss de un videojuego facil',
  'se quedo sin oxigeno de tanto reirse',
  'fue aplastado por un elevador con retraso',
  'exploto de emocion al ganar la loteria falsa',
  'perdio contra un crucigrama',
  'se cayo de una escalera imaginaria',
  'fue vencido por una plantita de decoracion',
  'exploto tratando de armar un mueble sin instrucciones',
  'se quedo dormido esperando el microondas',
  'fue absorbido por el drama de un grupo de WhatsApp'
]

const LUGARES = [
  'en el bano de un Oxxo',
  'mientras dormia parado',
  'en medio de una llamada importante',
  'en la fila del banco',
  'dentro de un elevador atascado',
  'en pleno examen final',
  'mientras veia memes a las 3am',
  'en la cocina de su casa',
  'en el asiento trasero de un taxi',
  'en una fiesta que no era suya',
  'en la sala de espera del doctor',
  'mientras jugaba videojuegos',
  'en el estacionamiento del supermercado',
  'en su propia cama',
  'en medio de la calle principal',
  'en la fila del cine',
  'dentro de un Uber',
  'en la cafeteria de la escuela',
  'en pleno concierto',
  'en un centro comercial',
  'en la sala de su casa viendo television',
  'en el gimnasio a medio ejercicio',
  'en la parada del autobus',
  'en la oficina un viernes por la tarde',
  'en el aeropuerto esperando su vuelo',
  'en la playa a medio dia',
  'en el parque paseando a un perro que no era suyo',
  'en la fila de un concierto',
  'dentro de un ascensor con musica de elevador',
  'en su cumpleaños numero equivocado',
  'en medio de una boda ajena',
  'en la lavanderia esperando la ropa',
  'en pleno tramite del gobierno',
  'en la sala de un hospital',
  'en un after de fiesta',
  'en la fila de un banco un dia de quincena',
  'en pleno tráfico de la ciudad',
  'en su primer dia de trabajo',
  'en medio de un examen sorpresa',
  'en la cocina intentando cocinar algo simple'
]

const ULTIMAS_PALABRAS = [
  'espera que',
  'no puede ser tan dificil',
  'aguanta mi cerveza',
  'esto no estaba en el plan',
  'creo que exagere un poco',
  'mama tenia razon',
  'valio la pena',
  'no le digan a nadie',
  'esto es culpa del grupo',
  'debi quedarme en casa',
  'era mi ultima oportunidad',
  'nos vemos en la proxima vida',
  'todo va a estar bien',
  'esto se va a ver bien en la foto',
  'que podria salir mal',
  'ya casi termino',
  'yo se lo que hago',
  'solo va a ser un segundo',
  'no fue mi intencion',
  'diganle a mi familia que los amo, creo',
  'esto no dolio tanto',
  'volvere como fantasma a molestar',
  'al menos lo intente',
  'esto es tema para otro dia',
  'ya nos vamos a reir de esto',
  'todo tiene una explicacion logica',
  'estuvo cerca... no, no estuvo cerca',
  'confien en mi',
  'esto va directo al chat',
  'grabenlo para el grupo'
]

function elegir(lista) {
  return lista[Math.floor(Math.random() * lista.length)]
}

// Extrae y valida el JSON que debería devolver la IA
function parsearJSON(texto) {
  if (!texto || typeof texto !== 'string') return null
  try {
    const match = texto.match(/\{[\s\S]*\}/)
    if (!match) return null
    const obj = JSON.parse(match[0])
    if (obj.causa && obj.lugar && obj.frase) return obj
    return null
  } catch {
    return null
  }
}

// Le pide a la IA que invente causa/lugar/frase.
// Usa el mismo fallback de 3 APIs que cmds/utils/chatgpt.js.
// Si las 3 fallan, devuelve null (y el comando usa las listas fijas).
async function generarMuerteIA(nombre) {
  const instruccion =
    'Responde SOLO con un JSON valido, sin texto adicional, sin markdown, sin backticks. ' +
    'Formato exacto: {"causa":"...","lugar":"...","frase":"..."}. ' +
    'causa: forma de morir absurda y graciosa, sin decir "murio" (ej: "aplastado por..."). ' +
    'lugar: donde paso, corto (ej: "en el bano de un Oxxo"). ' +
    'frase: ultimas palabras, corta y graciosa. ' +
    'Todo en español, sin emojis, tono humoristico, nunca ofensivo ni realista.'

  const prompt = `Genera una muerte absurda y graciosa para ${nombre}.`

  // Intento 1: siputzx
  try {
    const res = await axios.post(
      'https://ai.siputzx.my.id',
      { content: prompt, prompt: instruccion, model: 'gemini' },
      { timeout: 8000 }
    )
    const parsed = parsearJSON(res.data?.result)
    if (parsed) return parsed
  } catch {}

  // Intento 2: hasumi
  try {
    const res = await fetch(
      `${global.APIs.yuki.url}/ai/gptprompt?text=${encodeURIComponent(prompt)}&prompt=${encodeURIComponent(instruccion)}&key=${global.APIs.yuki.key}`
    )
    const json = await res.json()
    const texto = json?.result?.text ?? json?.result ?? json?.results ?? null
    const parsed = parsearJSON(texto)
    if (parsed) return parsed
  } catch {}

  // Intento 3: delirius
  try {
    const res = await fetch(
      `${global.APIs.delirius.url}/ia/gptprompt?text=${encodeURIComponent(prompt)}&prompt=${encodeURIComponent(instruccion)}`
    )
    const json = await res.json()
    const texto = json?.status ? json?.data : null
    const parsed = parsearJSON(texto)
    if (parsed) return parsed
  } catch {}

  return null
}

function formatRemainingTime(ms) {
  const s = Math.floor(ms / 1000)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const seg = s % 60
  const partes = []
  if (h) partes.push(`${h} ${h === 1 ? 'hora' : 'horas'}`)
  if (m) partes.push(`${m} ${m === 1 ? 'minuto' : 'minutos'}`)
  if (seg || partes.length === 0) partes.push(`${seg} ${seg === 1 ? 'segundo' : 'segundos'}`)
  return partes.join(' ')
}

export default {
  command: ['matame', 'muerte'],
  category: 'reacciones',
  description: 'Genera una muerte absurda random con la foto editada.',

  run: async ({ msg, sock, mentionedJid }) => {
    try {
      const chatId = msg.chat

      // Si mencionan a alguien, se "mata" a esa persona; si no, al que manda el comando
      const targetJid = mentionedJid?.[0] || msg.sender

      // Cooldown persistente (igual que daily.js), ligado a quien ejecuta el comando
      db.setCreate('chat_users', [chatId, msg.sender], 'lastmatame', 0)
      const userData = db.getChatUser(chatId, msg.sender)
      const now = Date.now()

      if (now < userData.lastmatame) {
        const restante = formatRemainingTime(userData.lastmatame - now)
        return msg.reply(
          `Debes esperar *${restante}* antes de volver a usar este comando.`
        )
      }

      db.setChatUser(chatId, msg.sender, 'lastmatame', now + COOLDOWN_MS)

      // Contador de muertes persistente, ligado a la victima (targetJid)
      db.setCreate('chat_users', [chatId, targetJid], 'muertes', 0)
      const targetData = db.getChatUser(chatId, targetJid)
      const totalMuertes = (targetData.muertes || 0) + 1
      db.setChatUser(chatId, targetJid, 'muertes', totalMuertes)

      // Descargar foto de perfil
      let pfpUrl
      try {
        pfpUrl = await sock.profilePictureUrl(targetJid, 'image')
      } catch {
        pfpUrl = defaultPfp
      }

      const [foto, calavera] = await Promise.all([
        Jimp.read(pfpUrl),
        Jimp.read(SKULL_IMG_URL)
      ])

      const SIZE = 500
      foto.cover(SIZE, SIZE)

      // Efecto "muerto": blanco y negro + oscurecido + tinte rojo leve
      foto.greyscale()
      foto.brightness(-0.25)

      const overlayRojo = new Jimp(SIZE, SIZE, 0x550000ff)
      foto.composite(overlayRojo, 0, 0, {
        mode: Jimp.BLEND_MULTIPLY,
        opacitySource: 0.35
      })

      // Calavera superpuesta en la esquina inferior
      const calaveraChica = calavera.clone().resize(110, 110)
      foto.composite(calaveraChica, SIZE - 120, SIZE - 120)

      const nombreVictima = db.getUser(targetJid)?.name || targetJid.split('@')[0]

      const resultadoIA = await generarMuerteIA(nombreVictima)

      const causa = resultadoIA?.causa || elegir(CAUSAS)
      const lugar = resultadoIA?.lugar || elegir(LUGARES)
      const frase = resultadoIA?.frase || elegir(ULTIMAS_PALABRAS)

      const buffer = await foto.getBufferAsync(Jimp.MIME_PNG)

      const caption =
        `MUERTE\n\n` +
        `> @${targetJid.split('@')[0]}\n` +
        `> Causa: ${causa}\n` +
        `> Lugar: ${lugar}\n` +
        `> Ultimas palabras: "${frase}"\n\n` +
        `> Muertes totales: ${totalMuertes}`

      await sock.sendMessage(chatId, {
        image: buffer,
        caption,
        mentions: [targetJid]
      }, {
        quoted: msg
      })

    } catch (e) {
      console.log(e)
      try {
        await msg.reply(`No se pudo generar la muerte.\n> ${e.message}`)
      } catch {}
    }
  }
}

