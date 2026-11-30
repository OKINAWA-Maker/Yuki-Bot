import { leer, esOwner, puedeAdministrar, ALIASES, OFF, avisar } from './lib/mantenimiento.js';
import { canonicalCommand } from '#system/cmdName';
import ws from 'ws';
import moment from 'moment-timezone';
import chalk from 'chalk';
import fs from "fs";
import path from 'path';
import gradient from 'gradient-string';
import { getCachedMeta, setCachedMeta } from '#serialize';
import db from '#db';

export default async (sock, msg) => {
  if (msg.fromMe && !msg.key.participant && msg.isBot) return;
  const sender = msg.sender;
  let body = msg.body || '';

  const from = msg.key.remoteJid;
  const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
  const chat = db.getChat(msg.chat);
  const settings = db.getSettings(botJid);
  const user = db.getUser(sender);
  const users = db.getChatUser(String(msg.chat), String(sender));
  const pushname = msg.pushName || 'Sin nombre';
  const senderBase = sender.split('@')[0];
  const ownerNumbers = (global.owner || []).map(num => String(num).replace(/\D/g, ''));
  const isOwner = ownerNumbers.includes(senderBase);
  const isROwner =
    sender === botJid ||
    sender === settings.owner ||
    ownerNumbers.includes(senderBase);

  let groupMetadata = null;
  let groupName = '';
  if (msg.isGroup) {
    groupMetadata = getCachedMeta(msg.chat);
    if (!groupMetadata) {
      groupMetadata = await sock.groupMetadata(msg.chat).catch(() => null);
      if (groupMetadata) setCachedMeta(msg.chat, groupMetadata);
    }
    groupName = groupMetadata?.subject || '';
  }
  const participants = groupMetadata?.participants || [];
  const adminSet = new Set(participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin').flatMap(p => [p.id?.split('@')[0], p.lid?.split('@')[0], p.phoneNumber?.split('@')[0]].filter(Boolean)));
  const botBase = botJid.split('@')[0];
  const botLidBase = (sock.user?.lid || '').split(':')[0].split('@')[0];
  const isBotAdmins = msg.isGroup ? (adminSet.has(botBase) || (!!botLidBase && adminSet.has(botLidBase))) : false;
  const isAdmins = msg.isGroup ? adminSet.has(senderBase) : false;

  Promise.allSettled((global.cmdsExecute ?? []).filter(p => p.type === 'all').map(p => p.fn({ msg, sock, groupMetadata, participants, isAdmins, isBotAdmins, isOwner, __dirname: p.dirname }).catch(e => console.error(chalk.gray(`[ ✿ ] Error all-plugin ${p.key}: ${e.message}`)))));

  const today = new Date().toLocaleDateString('es-CO', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-');
  if (!users.stats) users.stats = {};
  if (!users.stats[today]) users.stats[today] = { msgs: 0, cmds: 0 };
  users.stats[today].msgs++;
  db.setChatUser(from, sender, 'stats', users.stats);

  const rawBotname = settings.namebot || 'ZeroTwo';
  const tipo = settings.type || 'Sub';
  const cleanBotname = rawBotname.replace(/[^a-zA-Z0-9\s]/g, '');
  const namebot = cleanBotname || 'ZeroTwo';
  const shortForms = [namebot.charAt(0), namebot.split(" ")[0], tipo.split(" ")[0], namebot.split(" ")[0].slice(0, 2), namebot.split(" ")[0].slice(0, 3)];
  const prefixes = shortForms.map(name => `${name}`);
  prefixes.unshift(namebot);
  let prefix;
  if (Array.isArray(settings.prefix) || typeof settings.prefix === 'string') {
    const prefixArray = Array.isArray(settings.prefix) ? settings.prefix : [settings.prefix];
    prefix = new RegExp('^(' + prefixes.join('|') + ')?(' + prefixArray.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'i');
  } else if (settings.prefix === 1) {
    prefix = new RegExp('^', 'i');
  } else {
    prefix = new RegExp('^(' + prefixes.join('|') + ')?', 'i');
  }
  const strRegex = (str) => str.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&');
  let customCmd = null;
  let pluginPrefix = prefix;
  for (const [cmdName, data] of global.comandos) {
    if (!data.customPrefix) continue;
    const cp = data.customPrefix;
    const ms = cp instanceof RegExp ? [[cp.exec(msg.text), cp]] : Array.isArray(cp) ? cp.map(p => { let r = p instanceof RegExp ? p : new RegExp(strRegex(p)); return [r.exec(msg.text), r]; }) : typeof cp === 'string' ? [[new RegExp(strRegex(cp)).exec(msg.text), new RegExp(strRegex(cp))]] : [[null, null]];
    if (ms.find(p => p[0])) { customCmd = cmdName; pluginPrefix = cp; break; }
  }
  let matchs = pluginPrefix instanceof RegExp ? [[pluginPrefix.exec(msg.text), pluginPrefix]] : Array.isArray(pluginPrefix) ? pluginPrefix.map(p => {
    let regex = p instanceof RegExp ? p : new RegExp(strRegex(p));
    return [regex.exec(msg.text), regex];
  }) : typeof pluginPrefix === 'string' ? [[new RegExp(strRegex(pluginPrefix)).exec(msg.text), new RegExp(strRegex(pluginPrefix))]] : [[null, null]];
  let match = matchs.find(p => p[0]) || null;

  const botprimaryId = chat?.primaryBot;
  if (!botprimaryId || botprimaryId === botJid) {
    for (const p of (global.cmdsExecute ?? [])) {
      if (p.type !== 'before') continue;
      try {
        if (await p.fn({ msg, sock, match, groupMetadata, participants, isAdmins, isBotAdmins, isOwner, __dirname: p.dirname })) continue;
      } catch (e) {
        console.error(chalk.gray(`[ ✿ ] Error before-plugin ${p.key}: ${e.message}`));
      }
    }
  }

  if (!match) return;
  if (msg.isCommands) return;
  let usedPrefix = (match[0] || [])[0] || '';
  let args = msg.text.slice(usedPrefix.length).trim().split(" ");
  let command = customCmd ?? (args.shift() || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let text = args.join(' ');
  if (!command) return;

  if (global.mantenimiento) {
    await sock.sendMessage(msg.chat, {
      text: `《✧》 ${settings.botname || 'Yuki'} está en mantenimiento\n\nEstamos arreglando algunos errores y realizando mejoras para que todo vuelva a funcionar correctamente\n\nPor favor, espera un poco mientras terminamos\n\n> Adrian es gay`,
    }, { quoted: msg }).catch(() => {});
    return;
  }


  global.mantenimiento = global.mantenimiento ?? false;

  const chatData = db.getChat(from);
  const consolePrimary = chatData.primaryBot;
  if (!consolePrimary || consolePrimary === botJid) {
    console.log(chalk.bold.blue(`╭────────────────────────────···\n│ ${chalk.cyan('Bot')}: ${gradient('lime', 'green')(botJid)}\n│ ${chalk.bold.yellow('Fecha')}: ${gradient('orange', 'yellow')(moment().format('DD/MM/YY HH:mm:ss'))}\n│ ${chalk.bold.blueBright('Usuario')}: ${gradient('cyan', 'blue')(pushname)}\n│ ${chalk.bold.magentaBright('Remitente')}: ${gradient('deepskyblue', 'darkorchid')(sender)}\n${msg.isGroup ? '│' + chalk.bold.green(' Grupo') + ': ' + gradient('green', 'lime')(groupName) : '│' + chalk.bold.green(' Privado') + ': ' + gradient('pink', 'magenta')('Chat Privado')}\n${'│' + chalk.bold.magenta(' ID') + ': ' + gradient('violet', 'midnightblue')(msg.isGroup ? from : 'Chat Privado')}\n│ ${chalk.bold.cyanBright('Comando usado')}: ${chalk.gray(command ? command : 'No Command')}\n╰────────────────────────────···\n`));
  }

  const hasPrefix = settings.prefix === 1 ? 1 : (Array.isArray(settings.prefix) ? settings.prefix : typeof settings.prefix === 'string' ? [settings.prefix] : []).some(p => msg.text?.startsWith(p));
  if (botprimaryId && botprimaryId !== botJid) {
    if (hasPrefix) {
      const groupJids = participants.map(p => p.id);
      function getAllSessionBots() {
        const bots = [];
        for (const dir of ['./Sessions/Subs']) {
          try {
            for (const sub of fs.readdirSync(path.resolve(dir))) {
              if (fs.existsSync(path.resolve(dir, sub, 'creds.json')))
                bots.push(sub + '@s.whatsapp.net');
            }
          } catch {}
        }
        try {
          if (fs.existsSync(path.resolve('./Sessions/Owner/creds.json'))) {
            const ownerId = global.sock?.user?.id?.split(':')[0] + '@s.whatsapp.net';
            if (ownerId) bots.push(ownerId);
          }
        } catch {}
        return bots;
      }
      const sessionBots = getAllSessionBots();
      const primaryInGroup = groupJids.includes(botprimaryId);
      const isPrimarySelf = botprimaryId === botJid;
      const primaryInSessions = sessionBots.includes(botprimaryId);
      if (!primaryInSessions || !primaryInGroup) return;
      if ((primaryInSessions && primaryInGroup) || isPrimarySelf) return;
    }
  }

  if (!isROwner && settings.self) return;
  if (msg.chat && !msg.chat.endsWith('g.us')) {
    const cmds = ['allmenu', 'help', 'menu', 'infobot', 'botinfo', 'invite', 'invitar', 'ping', 'speed', 'p', 'status', 'estado', 'report', 'reporte', 'sug', 'suggest', 'token', 'join', 'unir', 'logout', 'reload', 'self', 'setbanner', 'setbotbanner', 'setchannel', 'setbotchannel', 'setbotcurrency', 'setcurrency', 'seticon', 'setboticon', 'setlink', 'setbotlink', 'setbotname', 'setname', 'setbotowner', 'setowner', 'setimage', 'setpfp', 'setprefix', 'setbotprefix', 'setstatus', 'setusername', 'code', 'qr', 'codepremium', 'qrpremium', 'codemod', 'qrmod', 'facto', 'dashboard', 'canjepremium', 'conjepremium', 'tokenow', 'premium'];
    if (!isOwner && !cmds.includes(command)) return;
  }
  if (chat?.isBanned && !(command === 'bot' && text === 'on') && !isOwner) {
    await msg.reply(`ꕥ El bot *${settings.botname || 'Yuki'}* está desactivado en este grupo.\n\n> ✎ Un *administrador* puede activarlo con el comando:\n> » *${usedPrefix}bot on*`);
    return;
  }

  if (!users.stats) users.stats = {};
  if (!users.stats[today]) users.stats[today] = { msgs: 0, cmds: 0 };
  if (chat.adminonly && !isAdmins) return;
  const cmdData = global.comandos.get(command);
  if (!cmdData) {
    if (settings.prefix === 1) return;
    await sock.readMessages([msg.key]);
    // (los comandos que no existen ya no se cuentan)
    return;
  }
  if (cmdData.isOwner && !isOwner) {
    if (settings.prefix === 1) return;
    return msg.reply('《✧》 Este comando es solo para los *owners* del bot.');
  }
  if (cmdData.isAdmin && !isAdmins) {
    return sock.sendMessage(
      msg.chat,
      {
        text: `✿ 𝚂o𝗅o 𝖺𝖽𝗆𝗂𝗇𝗌 𝗉𝗎𝖾𝖽𝖾𝗇 𝗎𝗌𝖺𝗋 *${command}*`,
        contextInfo: {
          isForwarded: true,
          forwardedNewsletterMessageInfo: {
            newsletterJid: '120363426952208607@newsletter',
            serverMessageId: '0',
            newsletterName: 'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐'
          }
        }
      },
      {
        quoted: msg
      }
    );
  }
  if (cmdData.botAdmin && !isBotAdmins) {
    return sock.sendMessage(
      msg.chat,
      {
        text: `✿ 𝖤𝗅 𝖻oƗ 𝗇𝖾𝖼𝖾𝗌𝗂Ɨ𝖺 𝗌𝖾𝗋 𝖺𝖽𝗆𝗂𝗇 𝗉𝖺𝗋𝖺 *${command}*`,
        contextInfo: {
          isForwarded: true,
          forwardedNewsletterMessageInfo: {
            newsletterJid: '120363426952208607@newsletter',
            serverMessageId: '0',
            newsletterName: 'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐'
          }
        }
      },
      {
        quoted: msg
      }
    );
  }
  {
    // __ruletaBlock: muteados de la ruleta, sin excepciones
    {
      const __r = global.__ruletaMute?.[msg.chat]?.[String(msg.sender || '').split('@')[0].split(':')[0]];
      if (msg.isGroup && __r && Date.now() < __r) return;
    }
    // __muteBlock: ignora en silencio a los muteados (hasta unmute)
    {
      let __datos = global.__muteados;
      if (!__datos) { try { __datos = JSON.parse(fs.readFileSync('./core/system/muteados.json', 'utf8')); } catch { __datos = {}; } }
      const __n = String(msg.sender || '').split('@')[0].split(':')[0];
      if (msg.isGroup && __datos[msg.chat]?.[__n] && !isOwner && !isROwner && !isAdmins) return;
    }
    const __mt = leer();
    const __cmd = String(command).toLowerCase();
    if (__mt.activo && !(isOwner || esOwner(msg.sender)) && !(puedeAdministrar(msg.sender) && [...ALIASES, ...OFF].includes(__cmd))) {
      await avisar(sock, msg, __mt.texto);
      return;
    }
  }
  try {
    await sock.sendPresenceUpdate('composing', msg.chat);
    await sock.readMessages([msg.key]);
    user.usedcommands = (user.usedcommands || 0) + 1;
    user.exp = (user.exp || 0) + Math.floor(Math.random() * 100);
    user.name = msg.pushName;
    db.setUser(sender, 'usedcommands', user.usedcommands);
    db.setUser(sender, 'exp', user.exp);
    db.setUser(sender, 'name', user.name);
    users.usedTime = new Date();
    users.lastCmd = Date.now();
    users.stats[today].cmds++;
    db.setChatUser(msg.chat, sender, 'usedTime', users.usedTime);
    db.setChatUser(msg.chat, sender, 'lastCmd', users.lastCmd);
    db.setChatUser(msg.chat, sender, 'stats', users.stats);
    settings.commandsejecut = (settings.commandsejecut || 0) + 1;
    db.setSettings(botJid, 'commandsejecut', settings.commandsejecut);
    let __fallo = false;
    try {
      const __reply = msg.reply?.bind(msg);
      if (__reply) Object.defineProperty(msg, 'reply', {
        value: (...args) => {
          if (typeof args[0] === 'string' && /An unexpected error occurred|\[Error:/i.test(args[0])) __fallo = true;
          return __reply(...args);
        },
        writable: true,
        configurable: true
      });
    } catch {}
    await cmdData.run({
      msg,
      sock,
      args,
      usedPrefix,
      command,
      text,
      groupMetadata,
      participants,
      isAdmins,
      isBotAdmins,
      isOwner,
      __dirname: global.plugins[cmdData.pluginKey]?.dirname
    });
    db.recordCommandResult(canonicalCommand(command, cmdData), !__fallo);
  } catch (error) {
    db.recordCommandResult(canonicalCommand(command, cmdData), false);

    const fecha = moment.tz('America/Managua').format('dddd, D [de] MMMM [de] YYYY');

    const nombre = msg.pushName || 'Usuario desconocido';
    const numero = msg.sender.split('@')[0];

    const reporte = `
Error de comando

Nombre:
> ${nombre}

Número:
> wa.me/${numero}

Fecha:
> ${fecha}

Comando:
> ${usedPrefix}${command}

Chat:
> ${msg.chat}

Problema:
> ${error.message || error}
`;

    for (const owner of global.owner) {
      try {
        await sock.sendMessage(
          `${owner}@s.whatsapp.net`,
          { text: reporte }
        );
      } catch {}
    }

    await sock.sendMessage(
      msg.chat,
      {
        text:
`《✧》 Ocurrió un error al ejecutar este comando.

> El problema fue enviado a mi creador.`
      },
      { quoted: msg }
    );
  }
};

