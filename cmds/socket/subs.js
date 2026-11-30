import makeWASocket, {
  Browsers,
  makeCacheableSignalKeyStore,
  DisconnectReason,
  jidDecode,
  useMultiFileAuthState
} from 'baileys';

import NodeCache from 'node-cache';
import main from '#main';
import events from '#events';
import qrcode from 'qrcode';
import pino from 'pino';
import fs from 'fs';
import path from 'path';
import chalk from 'chalk';
import { smsg, patchGroupMetadata } from '#serialize';
import db from '#db';

if (!global.conns) global.conns = [];

let reintentos = {};
let commandFlags = {};

const cleanJid = (jid = '') =>
  jid.replace(/:\d+/, '').split('@')[0];

const msgRetryCounterCache = new NodeCache({
  stdTTL: 3600,
  checkperiod: 600
});

const userDevicesCache = new NodeCache({
  stdTTL: 86400,
  checkperiod: 3600
});

const sessionsPath = path.resolve(process.cwd(), 'Sessions');
const subsPath = path.join(sessionsPath, 'Subs');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getClient(client) {
  const userId = client?.user?.id?.split(':')[0];

  if (!userId) return client;

  return (
    global.conns?.find(
      (c) => c?.user?.id?.split(':')[0] === userId
    ) || client
  );
}

function normalizePhone(input) {
  let s = String(input).replace(/\D/g, '');

  if (!s) return '';

  if (s.startsWith('0')) {
    s = s.replace(/^0+/, '');
  }

  if (s.length === 10 && s.startsWith('3')) {
    s = '57' + s;
  }

  if (
    s.startsWith('52') &&
    !s.startsWith('521') &&
    s.length >= 12
  ) {
    s = '521' + s.slice(2);
  }

  if (
    s.startsWith('54') &&
    !s.startsWith('549') &&
    s.length >= 11
  ) {
    s = '549' + s.slice(2);
  }

  return s;
}

export async function startSubBot(
  msg,
  client,
  caption = '',
  isCode = false,
  phone = '',
  chatId = '',
  isCommand = false
) {
  const id = normalizePhone(
    phone || (msg?.sender || '').split('@')[0]
  );

  if (!id) {
    throw new Error(
      'No se pudo obtener el número del Sub-Bot.'
    );
  }

  ensureDir(subsPath);

  const sessionFolder = path.join(subsPath, id);
  const senderId = msg?.sender;

  const {
    state,
    saveCreds: saveCredsDB
  } = await useMultiFileAuthState(sessionFolder);

  let saveCredsTimer = null;

  const saveCreds = () => {
    clearTimeout(saveCredsTimer);

    saveCredsTimer = setTimeout(
      saveCredsDB,
      2000
    );
  };

  const msgStore = new Map();
  const msgLimit = 500;

  console.info = () => {};

  const socks = makeWASocket({
    version: [2, 3000, 1044006379],

    logger: pino({
      level: 'silent'
    }),

    printQRInTerminal: false,

    browser: Browsers.macOS('Chrome'),

    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(
        state.keys,
        pino({
          level: 'silent'
        })
      )
    },

    shouldIgnoreJid: (jid) =>
      jid.endsWith('@broadcast'),

    markOnlineOnConnect: true,

    generateHighQualityLinkPreview: true,

    syncFullHistory: false,

    keepAliveIntervalMs: 30_000,

    msgRetryCounterCache,

    userDevicesCache,

    getMessage: async (key) =>
      msgStore.get(
        key.remoteJid + ':' + key.id
      )
  });

  patchGroupMetadata(socks);

  socks.isCommand = isCommand;
  socks.senderId = senderId;
  socks.chatId = chatId;
  socks.client = client;
  socks.isCode = isCode;
  socks.sessionFolder = sessionFolder;

  socks.ev.on(
    'creds.update',
    saveCreds
  );

  socks.decodeJid = (jid) => {
    if (!jid) return jid;

    if (/:\\d+@/gi.test(jid)) {
      const decode = jidDecode(jid) || {};

      return (
        decode.user &&
        decode.server &&
        decode.user + '@' + decode.server
      ) || jid;
    }

    return jid;
  };

  let bootTime = Date.now();
  let botReady = false;

  socks.ev.on(
    'messages.upsert',
    async ({ messages, type }) => {
      if (!botReady) return;
      if (type !== 'notify') return;

      for (const raw of messages) {
        if (
          raw?.message &&
          raw?.key?.id
        ) {
          const sid =
            raw.key.remoteJid +
            ':' +
            raw.key.id;

          msgStore.set(
            sid,
            raw.message
          );

          if (msgStore.size > msgLimit) {
            msgStore.delete(
              msgStore.keys().next().value
            );
          }
        }

        try {
          if (
            !raw?.message ||
            raw.key?.remoteJid ===
              'status@broadcast'
          ) {
            continue;
          }

          if (
            raw.messageTimestamp * 1000 <
            bootTime - 15_000
          ) {
            continue;
          }

          if (
            raw.message.ephemeralMessage
          ) {
            raw.message =
              raw.message.ephemeralMessage.message;
          }


          const m = await smsg(
            socks,
            raw
          );

          if (typeof main === 'function') {
            main(
              socks,
              m,
              messages
            ).catch((err) =>
              console.error(
                '[ ✿ ] Main Sub »',
                err?.message || err
              )
            );
          }
        } catch (e) {
          console.log(e);
        }
      }
    }
  );

  try {
    await events(socks, msg);
  } catch (err) {
    console.log(
      chalk.gray(
        `[ EVENT ERROR ] → ${err}`
      )
    );
  }

  socks.ev.on(
    'connection.update',
    async ({
      connection,
      lastDisconnect,
      qr
    }) => {
      if (connection === 'open') {
        bootTime = Date.now();
        botReady = true;

        socks.uptime = Date.now();

        socks.userId = cleanJid(
          socks.user?.id?.split('@')[0]
        );

        const botDir =
          socks.userId +
          '@s.whatsapp.net';

        const settings =
          db.getSettings(botDir);

        settings.type = 'Sub';

        db.setSettings(
          botDir,
          'type',
          settings.type
        );

        const conss =
          global.conns.findIndex(
            (c) =>
              c.userId === socks.userId
          );

        if (conss !== -1) {
          global.conns[conss] = socks;
        } else {
          global.conns.push(socks);
        }

        delete reintentos[
          socks.userId || id
        ];

        console.log(
          chalk.gray(
            `[ ✿ ] SUB-BOT conectado: ${socks.userId}`
          )
        );

        const sentFlagFile =
          path.join(
            socks.sessionFolder,
            'msg_sent.flag'
          );

        const hasSentMessage =
          fs.existsSync(sentFlagFile);

        if (
          msg &&
          socks.isCommand &&
          !hasSentMessage &&
          socks.client &&
          socks.chatId
        ) {
          await socks.client.sendMessage(
            chatId,
            {
              text:
                `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\n\n` +
                `«₊· ✿ E𝗌ƚ⍺𝖽𝗈 » Conectado correctamente\n` +
                `₊· ✤ Tı𝗉𝗈 » Sub Bot\n` +
                `₊· ꕥ B𝗈ƚ » Hasumi Bot»\n\n` +
                `«₊· ✥ Sᧉ𝗌ı𝗈́𝗇 » Tu sesión quedó guardada correctamente»`
            },
            {
              quoted: msg
            }
          );

          fs.writeFileSync(
            sentFlagFile,
            '1'
          );

          socks.isCommand = false;

          if (commandFlags[socks.senderId]) {
            delete commandFlags[
              socks.senderId
            ];
          }
        }
      }

      if (connection === 'close') {
        const botId =
          socks.userId || id;

        const reason =
          lastDisconnect?.error?.output
            ?.statusCode ||
          lastDisconnect?.reason ||
          0;

        const intentos =
          reintentos[botId] || 0;

        reintentos[botId] =
          intentos + 1;

        if (
          [401, 403].includes(reason)
        ) {
          if (intentos < 5) {
            console.log(
              chalk.gray(
                `[ ✿ ] SUB-BOT ${botId} ` +
                `Conexión cerrada (código ${reason}) ` +
                `intento ${intentos}/5 → Reintentando...`
              )
            );

            setTimeout(
              () =>
                startSubBot(
                  msg,
                  getClient(client),
                  caption,
                  isCode,
                  phone,
                  chatId,
                  isCommand
                ),
              4000
            );
          } else {
            console.log(
              chalk.gray(
                `[ ✿ ] SUB-BOT ${botId} ` +
                `Falló tras 5 intentos. Eliminando sesión.`
              )
            );

            try {
              fs.rmSync(
                sessionFolder,
                {
                  recursive: true,
                  force: true
                }
              );
            } catch (e) {
              console.error(
                `[ ✿ ] No se pudo eliminar ${sessionFolder}:`,
                e
              );
            }

            delete reintentos[botId];
          }

          return;
        }

        if (
          [
            DisconnectReason.connectionClosed,
            DisconnectReason.connectionLost,
            DisconnectReason.timedOut,
            DisconnectReason.connectionReplaced
          ].includes(reason)
        ) {
          setTimeout(
            () =>
              startSubBot(
                msg,
                getClient(client),
                caption,
                isCode,
                phone,
                chatId,
                isCommand
              ),
            4000
          );

          return;
        }

        setTimeout(
          () =>
            startSubBot(
              msg,
              getClient(client),
              caption,
              isCode,
              phone,
              chatId,
              isCommand
            ),
          4000
        );
      }

      if (
        qr &&
        isCode &&
        phone &&
        socks.client &&
        chatId &&
        senderId &&
        commandFlags[senderId]
      ) {
        try {
          let codeGen =
            await socks.requestPairingCode(
              phone
            );

          codeGen =
            codeGen
              .match(/.{1,4}/g)
              ?.join('-') ||
            codeGen;

          let sentMsg;

          try {
            const profilePic =
              await client.profilePictureUrl(
                senderId,
                'image'
              );

            sentMsg =
              await socks.client.sendMessage(
                chatId,
                {
                  image: {
                    url: profilePic
                  },
                  caption
                },
                {
                  quoted: msg
                }
              );
          } catch {
            sentMsg =
              await socks.client.sendMessage(
                chatId,
                {
                  text: caption
                },
                {
                  quoted: msg
                }
              );
          }

          const msgCode =
            await socks.client.sendMessage(
              chatId,
              {
                text: codeGen
              },
              {
                quoted: msg
              }
            );

          delete commandFlags[
            senderId
          ];

          setTimeout(
            async () => {
              try {
                await socks.client.sendMessage(
                  chatId,
                  {
                    delete: sentMsg.key
                  }
                );
              } catch {}

              try {
                await socks.client.sendMessage(
                  chatId,
                  {
                    delete: msgCode.key
                  }
                );
              } catch {}
            },
            60000
          );
        } catch (err) {
          console.error(
            '[Código Error]',
            err
          );
        }
      }

      // QR deshabilitado intencionalmente.
    }
  );

  return socks;
}

function msToTime(ms) {
  const totalSeconds =
    Math.floor(
      Math.abs(ms) / 1000
    );

  const minutes =
    Math.floor(
      totalSeconds / 60
    );

  const seconds =
    totalSeconds % 60;

  return minutes > 0
    ? `${minutes} minuto${
        minutes !== 1
          ? 's'
          : ''
      } y ${seconds} segundo${
        seconds !== 1
          ? 's'
          : ''
      }`
    : `${seconds} segundo${
        seconds !== 1
          ? 's'
          : ''
      }`;
}

export default {
  command: ['code'],

  category: 'socket',

  description:
    'Conectar una cuenta como Sub-Bot de Hasumi Bot.',

  run: async ({
    msg,
    sock,
    args,
    command
  }) => {
    try {
      db.setCreate(
        'users',
        msg.sender,
        'Subs',
        0
      );

      const user =
        db.getUser(msg.sender);

      if (
        Date.now() - user.Subs <
        80000
      ) {
        const remainingTime =
          user.Subs +
          80000 -
          Date.now();

        return sock.reply(
          msg.chat,
          `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\n\n` +
          `«₊· ꕥ C𝗈𝗈𝗅𝖽𝗈𝗐𝗇 » Debes esperar *${msToTime(
            remainingTime
          )}* para volver a intentar vincular un Sub-Bot»`,
          msg
        );
      }

      ensureDir(subsPath);

      const allSubs =
        fs.readdirSync(
          subsPath,
          {
            withFileTypes: true
          }
        )
          .filter(
            (dir) =>
              dir.isDirectory() &&
              fs.existsSync(
                path.join(
                  subsPath,
                  dir.name,
                  'creds.json'
                )
              )
          )
          .map(
            (dir) => dir.name
          );

      const activeSubNumbers =
        new Set();

      if (
        global.conns &&
        Array.isArray(global.conns)
      ) {
        for (
          const conn of global.conns
        ) {
          if (
            conn?.user?.id
          ) {
            activeSubNumbers.add(
              conn.user.id.split(':')[0]
            );
          }
        }
      }

      const activeSubs =
        allSubs.filter(
          (num) =>
            activeSubNumbers.has(
              num
            )
        );

      if (
        activeSubs.length >= 50
      ) {
        return sock.reply(
          msg.chat,
          `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\n\n` +
          `«₊· ✐ E𝗌𝗉⍺𝖼ı𝗈𝗌 » No se han encontrado espacios disponibles para registrar un Sub-Bot»`,
          msg
        );
      }

      const textoCmd =
        (typeof args !== 'undefined' && Array.isArray(args) ? args.join(' ') : '') +
        ' ' +
        (msg.text || msg.body || '');

      const phone =
        normalizePhone(
          textoCmd.match(/\d{8,15}/)?.[0] ||
          msg.sender.split('@')[0]
        );

      if (!phone) {
        return sock.reply(
          msg.chat,
          `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\n\n` +
          `«₊· ✥ N𝗎́𝗆ᧉꭇ𝗈 » No pude obtener tu número de WhatsApp»`,
          msg
        );
      }

      const existingSession =
        path.join(
          subsPath,
          phone
        );

      if (
        fs.existsSync(
          path.join(
            existingSession,
            'creds.json'
          )
        )
      ) {
        return sock.reply(
          msg.chat,
          `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\n\n` +
          `«₊· ✤ Sᧉ𝗌ı𝗈́𝗇 » Ya existe una sesión de Sub-Bot para tu número»`,
          msg
        );
      }

      commandFlags[
        msg.sender
      ] = true;

      const caption =
        `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\n\n` +
        `«₊· ✿ E𝗌ƚ⍺𝖽𝗈 » Esperando vinculación\n` +
        `₊· ✤ Tı𝗉𝗈 » Sub Bot\n` +
        `₊· ꕥ B𝗈ƚ » Hasumi Bot»\n\n` +
        `«₊· ✥ C𝗈́𝖽ı𝗀𝗈 » Aquí aparecerá tu código\n` +
        `₊· ✿ N𝗎́𝗆ᧉꭇ𝗈 » ${phone}»\n\n` +
        `ㅤ\n` +
        `ㅤ    ⿻ ㅤ ✿ I𝗇𝗌ƚꭇ𝗎𝖼𝖼ı𝗈𝗇ᧉ𝗌 ㅤ 性\n\n` +
        `«₊· ✿ A𝖻ꭇᧉ W𝗁⍺ƚ𝗌A𝗉𝗉\n` +
        `₊· ✤ Vᧉ 𝗌𝗈 a Dispositivos vinculados\n` +
        `₊· ꕥ P𝗎𝗅𝗌⍺ Vincular un dispositivo\n` +
        `₊· ✥ E𝗅ı𝗀ᧉ Vincular con el número de teléfono»\n\n` +
        `ㅤ\n` +
        `ㅤ    ⿻ ㅤ ꕥ I𝗆𝗉𝗈ꭇƚ⍺𝗇ƚᧉ ㅤ 性\n\n` +
        `«₊· ✽ El código solo funciona en el\n` +
        `número que solicitó la vinculación»`;

      await startSubBot(
        msg,
        sock,
        caption,
        true,
        phone,
        msg.chat,
        true
      );

      db.setUser(
        msg.sender,
        'Subs',
        Date.now()
      );
    } catch (e) {
      console.error(
        '[SUB-BOT ERROR]',
        e
      );

      delete commandFlags[
        msg.sender
      ];

      return sock.reply(
        msg.chat,
        `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\n\n` +
        `«₊· ✥ Eꭇꭇ𝗈ꭇ » No se pudo iniciar la vinculación\n\n` +
        `₊· ✿ Detalle » ${e?.message || e}»`,
        msg
      );
    }
  }
};
