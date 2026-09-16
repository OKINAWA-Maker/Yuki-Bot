import Jimp from 'jimp'
import db from '#db'

// URL de un corazón (imagen), usado para dibujarlo sobre las fotos.
// No es un emoji de texto: es una imagen que se compone sobre el lienzo.
const HEART_IMG_URL =
  'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/2764.png'

const defaultPfp = 'https://i.imgur.com/2wjyBfQ.png'

// Obtiene el nombre real registrado en la base de datos del bot
// (la misma fuente que usa profile.js). Si el usuario no está
// registrado, usa el número como respaldo.
function obtenerNombre(jid) {
  const user = db.getUser(jid) || {}
  return user.name || jid.split('@')[0]
}

// Combina el nombre de ambos: primera palabra del primero + última del segundo.
// Ej: "Rat" + "Lynx Ax" => "Rat Ax"
function generarNombreShip(nombre1, nombre2) {
  const palabras1 = nombre1.trim().split(/\s+/)
  const palabras2 = nombre2.trim().split(/\s+/)
  const primera = palabras1[0]
  const ultima = palabras2[palabras2.length - 1]
  return `${primera} ${ultima}`
}

export default {
  command: ['ship'],
  category: 'reacciones',
  description: 'Combina a dos usuarios (o dos random del grupo) en una imagen.',

  run: async ({ msg, sock, args, mentionedJid, participants }) => {
    try {
      const chatId = msg.chat

      // Se esperan 2 menciones: .ship @user1 @user2
      let targets = mentionedJid || []

      // Modo random: si no se mencionó a nadie (o solo a uno),
      // elegir automáticamente entre los miembros del grupo.
      if (targets.length < 2) {
        if (!participants?.length) {
          return msg.reply(
            'Debes mencionar a dos usuarios.\nEjemplo: *.ship @usuario1 @usuario2*'
          )
        }

        const botId = sock.decodeJid(sock.user.id)
        const yaElegido = targets[0]

        const pool = participants
          .map(p => p?.id)
          .filter(Boolean)
          .filter(jid => jid !== botId && jid !== yaElegido)

        if (pool.length < 1) {
          return msg.reply(
            'No hay suficientes usuarios en el grupo para hacer un ship.'
          )
        }

        const shuffled = pool.sort(() => Math.random() - 0.5)
        const faltan = 2 - targets.length
        targets = [...targets, ...shuffled.slice(0, faltan)]

        if (targets.length < 2) {
          return msg.reply(
            'No hay suficientes usuarios en el grupo para hacer un ship.'
          )
        }
      }

      const [jid1, jid2] = targets

      const nombre1 = obtenerNombre(jid1)
      const nombre2 = obtenerNombre(jid2)

      // Descargar fotos de perfil (si no tiene, usa una por defecto)
      let pfp1Url, pfp2Url
      try {
        pfp1Url = await sock.profilePictureUrl(jid1, 'image')
      } catch {
        pfp1Url = defaultPfp
      }
      try {
        pfp2Url = await sock.profilePictureUrl(jid2, 'image')
      } catch {
        pfp2Url = defaultPfp
      }

      // Cargar imágenes (fotos + corazón) con Jimp
      const [img1, img2, heart] = await Promise.all([
        Jimp.read(pfp1Url),
        Jimp.read(pfp2Url),
        Jimp.read(HEART_IMG_URL)
      ])

      const SIZE = 400
      img1.cover(SIZE, SIZE)
      img2.cover(SIZE, SIZE)

      // Lienzo final: ambas fotos lado a lado
      const canvas = new Jimp(SIZE * 2, SIZE, 0xffffffff)
      canvas.composite(img1, 0, 0)
      canvas.composite(img2, SIZE, 0)

      // Corazón pequeño en la esquina inferior de CADA foto
      const heartSmall = heart.clone().resize(56, 56)
      canvas.composite(heartSmall, SIZE - 66, SIZE - 66) // esquina de la foto 1
      canvas.composite(heartSmall, SIZE * 2 - 66, SIZE - 66) // esquina de la foto 2

      // Corazón grande superpuesto en el centro, cubriendo parte de ambas fotos
      const HEART_BIG_SIZE = 260
      const heartBig = heart.clone().resize(HEART_BIG_SIZE, HEART_BIG_SIZE)
      heartBig.opacity(0.85)
      canvas.composite(
        heartBig,
        SIZE - HEART_BIG_SIZE / 2,
        SIZE / 2 - HEART_BIG_SIZE / 2,
        {
          mode: Jimp.BLEND_SOURCE_OVER,
          opacitySource: 1,
          opacityDest: 1
        }
      )

      const nombreShip = generarNombreShip(nombre1, nombre2)

      const buffer = await canvas.getBufferAsync(Jimp.MIME_PNG)

      const caption =
        `💗  SHIP 💗\n\n` +
        `> @${jid1.split('@')[0]} x @${jid2.split('@')[0]}`

      await sock.sendMessage(chatId, {
        image: buffer,
        caption,
        mentions: [jid1, jid2]
      }, {
        quoted: msg
      })

    } catch (e) {
      console.log(e)
      try {
        await msg.reply(
          `No se pudo generar el ship.\n> ${e.message}`
        )
      } catch {}
    }
  }
}

