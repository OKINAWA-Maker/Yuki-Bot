import fetch from 'node-fetch'
import { getDevice } from 'baileys'
import fs from 'fs'
import path from 'path'
import axios from 'axios'
import moment from 'moment-timezone'
import { bodyMenu, menuObject as baseMenu } from '#system/commands'
import { buildMenuSections, menuKeyFor, autoCategories } from '#system/menuAuto'
import db from '#db'

function normalize(text = '') {
  text = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')

  return text.endsWith('s') ? text.slice(0, -1) : text
}

export default {
  command: ['allmenu', 'help', 'menu', 'ayuda'],
  category: 'main',
  description: 'Ver el menú de comandos.',

  run: async ({ msg, sock, args, usedPrefix, command }) => {
    try {
      const now = new Date()

      const colombianTime = new Date(
        now.toLocaleString('en-US', {
          timeZone: 'America/Caracas'
        })
      )

      const tiempo = colombianTime
        .toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })
        .replace(/,/g, '')

      const tempo = moment
        .tz('America/Caracas')
        .format('hh:mm A')

      const botId =
        sock?.user?.id?.split(':')[0] + '@s.whatsapp.net'

      const botSettings =
        db.getSettings(botId) || {}

      const botname =
        botSettings.botname || 'ᥫ᭡ 𝒁𝒆𝒓𝒐 𝑻𝒘𝒐 ᥫ᭡'

      const namebot =
        botSettings.namebot || 'ZeroTwo'

      const banner =
        botSettings.banner || ''

      const owner =
        botSettings.owner || ''

      const ownerList = (global.owner || [])
        .map(n => String(n).replace(/\D/g, ''))
        .filter(Boolean)

      let ownerMention = null

      if (msg.isGroup && ownerList.length) {
        try {
          const metadata = await sock.groupMetadata(msg.chat)
          const participants = metadata?.participants || []

          ownerMention = ownerList
            .map(number => participants.find(p =>
              String(p.id || '').split('@')[0].replace(/\D/g, '') === number
            )?.id)
            .find(Boolean) || null
        } catch {}
      }

      const ownerDisplay = ownerMention
        ? `@${ownerMention.split('@')[0]}`
        : 'No disponible'

      const canalId =
        botSettings.newsletter_id ||
        '120363426952208607@newsletter'

      const canalName =
        botSettings.nameid ||
        'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐'

      const link =
        botSettings.link ||
        'https://whatsapp.com/channel/0029VbDGJwNK5cD8WfuLlt26'

      const isOficialBot =
        botId ===
        (
          global.sock?.user?.id?.split(':')[0]
            ? global.sock.user.id.split(':')[0] + '@s.whatsapp.net'
            : null
        )

      const botType =
        isOficialBot
          ? 'Principal/Owner'
          : 'Sub Bot'

      const users =
        db.getUser()

      const usersCount =
        users?.length || 0

      const device =
        getDevice(msg.key.id)

      const userGlobal =
        db.getUser(msg.sender)

      const sender =
        userGlobal?.name ||
        msg.pushName ||
        'Usuario'

      const genero =
        (userGlobal?.genre || '').toLowerCase()

      const welcome =
        genero === 'hombre'
          ? 'Bienvenido'
          : genero === 'mujer'
            ? 'Bienvenida'
            : 'Bienvenid@'

      const senderMention =
        `@${msg.sender.split('@')[0]}`

      const time =
        sock.uptime
          ? formatearMs(Date.now() - sock.uptime)
          : 'Desconocido'

      const alias = {
        anime: ['anime', 'reacciones'],
        downloads: ['downloads', 'descargas'],
        economia: ['economia', 'economy', 'eco'],
        gacha: ['gacha', 'rpg'],
        grupo: ['grupo', 'group'],
        nsfw: ['nsfw', '+18'],
        profile: ['profile', 'perfil'],
        sockets: ['sockets', 'bots'],
        stickers: ['stickers', 'sticker'],
        utils: ['utils', 'utilidades', 'herramientas']
      }

      const input =
        normalize(args[0] || '')

      for (const k of autoCategories(baseMenu)) if (!alias[k]) alias[k] = [k]
      const cat =
        Object.keys(alias).find(k =>
          alias[k]
            .map(normalize)
            .includes(input)
        )

      const category =
        cat
          ? ` para \`${cat}\``
          : ''

      if (args[0] && !cat) {
        return msg.reply(
          `《✧》 La categoria *${args[0]}* no existe, las categorias disponibles son: *${Object.keys(alias).join(', ')}*.`
        )
      }

      const menuObject = buildMenuSections(baseMenu)
      const content =
        cat
          ? String(menuObject[menuKeyFor(cat)] || '')
          : Object.values(menuObject)
              .map(s => String(s || ''))
              .join('\n\n')

      let menu =
        bodyMenu
          ? bodyMenu + '\n\n' + content
          : content

      const replacements = {
        $owner: ownerDisplay,
        $botType: botType,
        $device: device,
        $tiempo: tiempo,
        $tempo: tempo,
        $users: usersCount.toLocaleString(),
        $link: link,
        $cat: category,
        $sender: sender,
        $senderMention: senderMention,
        $welcome: welcome,
        $botname: botname,
        $namebot: namebot,
        $prefix: usedPrefix,
        $uptime: time,
        $totalcmds: global.comandos?.size ?? 0,
        $saludo: (() => { const hr = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Caracas', hour: 'numeric', hour12: false })) % 24; return hr < 12 ? 'Buenos días' : hr < 19 ? 'Buenas tardes' : 'Buenas noches' })(),
        $totalcmds: global.comandos?.size ?? 0,
        $saludo: (() => { const hr = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Caracas', hour: 'numeric', hour12: false })) % 24; return hr < 12 ? 'Buenos días' : hr < 19 ? 'Buenas tardes' : 'Buenas noches' })()
      }

      for (const [key, value] of Object.entries(replacements)) {
        menu = menu.replace(
          new RegExp(`\\${key}`, 'g'),
          String(value ?? '')
        )
      }

      const contextInfo = {
        mentionedJid: [
          ownerMention,
          msg.sender
        ].filter(Boolean),

        isForwarded: true,

        forwardedNewsletterMessageInfo: {
          newsletterJid: canalId,
          serverMessageId: '0',
          newsletterName: canalName
        }
      }

      let message
      const menuVideo = './zero-two-pinterest.mp4'
      message = {
        video: fs.readFileSync(menuVideo),
        gifPlayback: true,
        caption: menu.trim(),
        contextInfo
      }

      await sock.sendMessage(
        msg.chat,
        message,
        {
          quoted: msg
        }
      )
    } catch (e) {
      console.error(
        '[ HELP ERROR ]',
        e
      )

      await msg.reply(
        `> Error ejecutando *${usedPrefix + command}*.\n> [Error: *${e.message}*]`
      )
    }
  }
}

function formatearMs(ms) {
  const segundos =
    Math.floor(ms / 1000)

  const minutos =
    Math.floor(segundos / 60)

  const horas =
    Math.floor(minutos / 60)

  const dias =
    Math.floor(horas / 24)

  return [
    dias && `${dias}d`,
    `${horas % 24}h`,
    `${minutos % 60}m`,
    `${segundos % 60}s`
  ]
    .filter(Boolean)
    .join(' ')
}
