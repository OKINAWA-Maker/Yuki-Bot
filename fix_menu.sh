cd ~/YukiBot-MD

cp core/system/commands.js core/system/commands.js.bak
cp cmds/main/help.js cmds/main/help.js.bak

cat > core/system/commands.js <<'EOF'
export const bodyMenu = `
ㅤ    ꒰  ㅤ 🕸️ ㅤ *$namebot* ㅤ ⫏⫏  ꒱
ㅤ    ⿻ ㅤ ✿ ㅤ 𝗜𝗻𝗳𝗼 木 𝗠𝗲𝗻𝘂 ㅤ 性

> ₊· ⫏⫏ ㅤ Hola $senderMention, *$welcome* al menú de *$namebot*
> ₊· ⫏⫏ ㅤ Usa *$prefixmenu <categoría>* para ver los comandos
₊· ⫏⫏ ㅤ 𝗗𝘂𝗲ñ𝗼  $owner
> ₊· ⫏⫏ ㅤ 𝗖𝗮𝗻𝗮𝗹 › https://whatsapp.com/channel/0029VbDGJwNK5cD8WfuLlt26

$cat
`

export const canalJid = "120363426952208607@newsletter"
export const canalNombre = "hasumı - bot - Channel  ✿"

const buildCategory = (title, commands) => {
  const body = commands
    .map(cmd => `> ₊· ⫏⫏ ㅤ ${cmd}`)
    .join('\n')

  return `ㅤ    ꒰  ㅤ ✿ ㅤ *${title}* ㅤ ⫏⫏  ꒱
ㅤ    ⿻ ㅤ 性 ㅤ Seccion ㅤ ✿
${body}
`
}

export const menuObject = {

  economia: buildCategory('Ecᦅnᦅmy', [
    '$prefixwork',
    '$prefixbalance',
    '$prefixcf + [cantidad] + [cara/cruz]',
    '$prefixcrime',
    '$prefixdaily',
    '$prefixdep + [cantidad|all]',
    '$prefixeconomyboard + [página]',
    '$prefixapostar + [cantidad]',
    '$prefixslot + [cantidad]',
    '$prefixeinfo',
    '$prefixpay + [cantidad]',
    '$prefixrt + [cantidad] + [color]',
    '$prefixslut',
    '$prefixrobar',
    '$prefixwithdraw + [cantidad|all]',
    '$prefixmine',
    '$prefixcofre',
    '$prefixweekly',
    '$prefixmonthly',
    '$prefixadventure',
    '$prefixheal',
    '$prefixcazar',
    '$prefixpescar',
    '$prefixdungeon',
    '$prefixritual',
    '$prefixshop',
    '$prefixmath + [dificultad]',
    '$prefixppt + [piedra/papel/tijera]',
  ]),

  gacha: buildCategory('Gαchα', [
    '$prefixbuyc + [personaje]',
    '$prefixcharimage + [personaje]',
    '$prefixcharinfo + [personaje]',
    '$prefixclaim + [personaje]',
    '$prefixdelclaimmsg',
    '$prefixdelchar + [personaje]',
    '$prefixfavtop + [página]',
    '$prefixgachainfo',
    '$prefixgiveallharem',
    '$prefixgivechar + [personaje]',
    '$prefixharem',
    '$prefixwshop + [página]',
    '$prefixremovesale + [personaje]',
    '$prefixrobwaifu',
    '$prefixrollwaifu',
    '$prefixsell + [valor] + [personaje]',
    '$prefixserieinfo + [nombre]',
    '$prefixserielist + [página]',
    '$prefixsetclaim + [texto]',
    '$prefixsetfav + [personaje]',
    '$prefixtrade + [personaje1] + [personaje2]',
    '$prefixvote + [personaje]',
    '$prefixwaifusboard + [página]',
  ]),

  descargas: buildCategory('Dᦅwnlᦅαdᧉr', [
    '$prefixfb + [link]',
    '$prefixmediafire + [link]',
    '$prefixplay + [link/texto]',
    '$prefixpin + [texto/link]',
    '$prefixplay2 + [link/texto]',
    '$prefixinstagram + [link]',
    '$prefixtiktok + [link/texto]',
    '$prefixtwitter + [link]',
    '$prefixytsearch + [texto]',
    '$prefiximagen + [texto]',
    '$prefixapk + [texto]',
    '$prefixdrive + [link]',
    '$prefixroblox + [texto]',
    '$prefixlyrics + [texto]',
    '$prefixshazam + [audio/video]',
    '$prefixspotify + [texto]',
    '$prefixpinterestvideos + [link]',
  ]),

  perfiles: buildCategory('Rᧉgistᧉr', [
    '$prefixprofile',
    '$prefixlboard + [página]',
    '$prefixlevel',
    '$prefixafk + [motivo]',
    '$prefixsetgenre + [hombre/mujer]',
    '$prefixdelgenre',
    '$prefixsetbirth + [dd/mm/aaaa]',
    '$prefixdelbirth',
    '$prefixnickname + [apodo]',
    '$prefixdelnick',
    '$prefixsetdescription + [texto]',
    '$prefixdeldescription',
    '$prefixmarry',
    '$prefixdivorce',
    '$prefixsetfavourite + [personaje]',
    '$prefixdeletefav + [personaje]',
    '$prefixsetpasatiempo + [texto]',
    '$prefixdelpasatiempo',
    '$prefixsetcover + [imagen]',
    '$prefixdelcover',
  ]),

  stickers: buildCategory('Słickᧉrs', [
    '$prefixsticker + [imagen/video]',
    '$prefixstickerpack',
    '$prefixnewpack + [nombre_pack]',
    '$prefixdelpack + [nombre_pack]',
    '$prefixdelmeta',
    '$prefixgetpack + [nombre_pack]',
    '$prefixsetpackprivate + [nombre_pack]',
    '$prefixsetpackpublic + [nombre_pack]',
    '$prefixsetmeta + [autor] + [pack]',
    '$prefixsetpackdesc + [nombre_pack] + [desc]',
    '$prefixsetpackname + [nombre_pack] + [nombre_nuevo]',
    '$prefixaddsticker + [nombre_pack]',
    '$prefixstickerdel + [nombre_pack]',
    '$prefixpacklist',
    '$prefixbrat + [texto]',
    '$prefixbratv + [texto]',
    '$prefixqc + [imagen]',
    '$prefixemojimix + [emoji1] + [emoji2]',
    '$prefixwanted',
    '$prefixcapturar',
  ]),

  utilidades: buildCategory('Tᦅᦅls', [
    '$prefixmenu + [categoría]',
    '$prefixinfobot',
    '$prefixstatus',
    '$prefixping',
    '$prefixreport + [texto]',
    '$prefixinvite + [link]',
    '$prefixia + [texto]',
    '$prefixhasumi + [texto]',
    '$prefixpfp',
    '$prefixtoimg + [sticker]',
    '$prefixtourl + [imagen/video]',
    '$prefixsay + [texto]',
    '$prefixtts + [texto]',
    '$prefixrap + [palabra1] + [palabra2]',
    '$prefixtrad + [idioma] + [texto]',
    '$prefixget + [link]',
    '$prefixhd + [imagen]',
    '$prefixgitclone + [link/texto]',
    '$prefixinspect + [link]',
    '$prefixreadviewonce + [imagen/video]',
    '$prefixvozrobotica',
    '$prefixaudiofunny + [voz]',
    '$prefixremix + [beat]',
    '$prefixcolor',
    '$prefixgoogle + [texto]',
    '$prefixresumeaudio + [audio/video]',
    '$prefixshorten + [link]',
  ]),

  grupo: buildCategory('Grᦅups', [
    '$prefixalerts + [on/off]',
    '$prefixantilink + [on/off]',
    '$prefixantistatus + [on/off]',
    '$prefixbot + [on/off]',
    '$prefixclose + [tiempo]',
    '$prefixgp',
    '$prefixdelwarn + [número|all]',
    '$prefixdemote',
    '$prefixeconomy + [on/off]',
    '$prefixgacha + [on/off]',
    '$prefixgoodbye + [on/off]',
    '$prefixsetgpbanner + [imagen]',
    '$prefixsetgpname + [texto]',
    '$prefixsetgpdesc + [texto]',
    '$prefixkick',
    '$prefixrandomkick',
    '$prefixmute',
    '$prefixunmute',
    '$prefixdelete',
    '$prefixnsfw + [on/off]',
    '$prefixonlyadmin + [on/off]',
    '$prefixopen + [tiempo]',
    '$prefixpromote',
    '$prefixsetgoodbye + [texto]',
    '$prefixsetprimary',
    '$prefixsetwarnlimit + [número]',
    '$prefixsetwelcome + [texto]',
    '$prefixhidetag + [texto]',
    '$prefixtagall + [texto]',
    '$prefixcount + [días]',
    '$prefixtopcount + [días]',
    '$prefixtopinactive + [días]',
    '$prefixwarn + [razón]',
    '$prefixwarns',
    '$prefixwelcome + [on/off]',
    '$prefixlink',
    '$prefixrevoke',
    '$prefixclear',
    '$prefixantitoxic + [on/off]',
    '$prefixantispam + [on/off]',
  ]),

  nsfw: buildCategory('Nsfw +18', [
    '$prefixxnxx + [texto/link]',
    '$prefixxvideos + [texto/link]',
    '$prefixdanbooru + [tag]',
    '$prefixgelbooru + [tag]',
    '$prefixr34 + [tag]',
    '$prefixanal',
    '$prefixcum',
    '$prefixundress',
    '$prefixfuck',
    '$prefixspank',
    '$prefixlickpussy',
    '$prefixfap',
    '$prefixgrope',
    '$prefixsixnine',
    '$prefixsuckboobs',
    '$prefixgrabboobs',
    '$prefixblowjob',
    '$prefixboobjob',
    '$prefixyuri',
    '$prefixfootjob',
    '$prefixcummouth',
    '$prefixcumshot',
    '$prefixhandjob',
    '$prefixlickass',
    '$prefixlickdick',
    '$prefixfingering',
    '$prefixcreampie',
    '$prefixfacesitting',
    '$prefixdeepthroat',
    '$prefixthighjob',
    '$prefixbondage',
    '$prefixpegging',
    '$prefixfutanari',
    '$prefixyaoi',
    '$prefixbukkake',
    '$prefixorgy',
    '$prefixsquirt',
    'Uso exclusivo en grupos +18 con $prefixnsfw on',
  ]),

  anime: buildCategory('Rᧉαccꪱᦅnes', [
    '$prefixwaifu',
    '$prefixmatame',
    '$prefixship',
    '$prefixppcp',
    '$prefixhug',
    '$prefixkiss',
    '$prefixpat',
    '$prefixslap',
    '$prefixcry',
    '$prefixdance',
    '$prefixlick',
    '$prefixbite',
    '$prefixblush',
    '$prefixbonk',
    '$prefixcuddle',
    '$prefixkill',
    '$prefixwave',
    '$prefixwink',
    '$prefixsmile',
    '$prefixsad',
    '$prefixhappy',
    '$prefixangry',
    '$prefixshy',
    '$prefixrun',
    '$prefixeat',
    '$prefixlaugh',
    '$prefixlove',
    '$prefixpunch',
    '$prefixseduce',
    '$prefixsleep',
    '$prefixthink',
    '$prefixwalk',
    '$prefixbully',
    '$prefixbath',
    '$prefixsmug',
    '$prefixhighfive',
    '$prefixhandhold',
    '$prefixsing',
    '$prefixtickle',
    '$prefixscream',
    '$prefixpush',
    '$prefixjump',
    '$prefixgaming',
    '$prefixdraw',
    '$prefixcall',
    '$prefixsnuggle',
    '$prefixblowkiss',
    '$prefixtrip',
    '$prefixstare',
    '$prefixsniff',
    '$prefixcurious',
    '$prefixcomfort',
    '$prefixbleh',
    '$prefixmeh',
    '$prefixbored',
    '$prefixclap',
    '$prefixcoffee',
    '$prefixdramatic',
    '$prefixdrunk',
    '$prefixcold',
    '$prefiximpregnate',
    '$prefixkisscheek',
    '$prefixpout',
    '$prefixscared',
    '$prefixsmoke',
    '$prefixspit',
    '$prefixstep',
    '$prefixcringe',
    '$prefixnope',
    '$prefixheat',
    '$prefixthinkhard',
    '$prefixpeek',
    '$prefixtop + [número] + [texto]',
  ]),

  sistema: buildCategory('S𝗂𝗌ƚ𝖾𝗆⍺', [
    '$prefixdashboard',
  ]),

  owner: buildCategory('Oωnᧉr', [
    '$prefixaddcoins + [cantidad]',
    '$prefixdelcoins + [cantidad]',
    '$prefixresetcoins',
    '$prefixreseteconomy',
  ]),
}
EOF

cat > cmds/main/help.js <<'EOF'
import fetch from 'node-fetch'
import { getDevice } from 'baileys'
import fs from 'fs'
import path from 'path'
import axios from 'axios'
import moment from 'moment-timezone'
import { bodyMenu, menuObject } from '#system/commands'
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
        botSettings.botname || 'Hasumi Bot'

      const namebot =
        botSettings.namebot || 'hasumı - bot'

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
        'hasumı - bot - Channel  ✿'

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

      const content =
        cat
          ? String(menuObject[cat] || '')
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
        $uptime: time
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

      if (
        banner &&
        (
          banner.includes('.mp4') ||
          banner.includes('.webm')
        )
      ) {
        message = {
          video: {
            url: banner
          },
          gifPlayback: true,
          caption: menu.trim(),
          contextInfo
        }
      } else if (banner) {
        message = {
          image: {
            url: banner
          },
          caption: menu.trim(),
          contextInfo
        }
      } else {
        const menuImage = './menu.jpg'
        message = {
          image: fs.readFileSync(menuImage),
          caption: menu.trim(),
          contextInfo
        }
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
EOF

node --check core/system/commands.js
node --check cmds/main/help.js
