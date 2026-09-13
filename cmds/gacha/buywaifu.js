import axios from 'axios';
import { promises as fs } from 'fs';
import db from '#db';

const FILE_PATH = './core/characters.json';
const CONFIRM_TIME = 60000;

async function loadCharacters() {
  const raw = await fs.readFile(FILE_PATH, 'utf-8');
  return JSON.parse(raw);
}

function flattenCharacters(chars) {
  return Object.values(chars).flatMap(s =>
    Array.isArray(s.characters) ? s.characters : []
  );
}

function getSeriesNameByCharacter(chars, id) {
  return Object.entries(chars).find(
    ([, serie]) =>
      Array.isArray(serie.characters) &&
      serie.characters.some(c => String(c.id) === String(id))
  )?.[1]?.name || 'Desconocido';
}

function normalizeName(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function formatTag(tag) {
  return String(tag).trim().toLowerCase().replace(/\s+/g, '_');
}

function getRefererForUrl(url) {
  if (url.includes('safebooru.org')) return 'https://safebooru.org/';
  if (url.includes('danbooru.donmai.us')) return 'https://danbooru.donmai.us/';
  if (url.includes('gelbooru.com')) return 'https://gelbooru.com/';
  return '';
}

async function buscarImagenDelirius(tag) {
  const query = formatTag(tag);

  if (!query) return [];

  const urls = [
    `https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1&tags=${query}`,
    `https://danbooru.donmai.us/posts.json?tags=${query}`,
    `https://gelbooru.com/index.php?page=dapi&s=post&q=index&json=1&tags=${query}&api_key=98f554258c88c44f4dd28ccde0c28f36682b2a992490ab35ebcc7baf7e196a86d7550b174bce577b8cc3f544e9b3ad0f6aeb09ad63bf89a9141cc3eddb6fbfd2&user_id=1917269`
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          'Accept': 'application/json'
        }
      });

      const type = res.headers.get('content-type') || '';

      if (!res.ok || !type.includes('json')) continue;

      const json = await res.json();

      const data = Array.isArray(json)
        ? json
        : json?.post || json?.data || [];

      const valid = data
        .map(i =>
          i?.file_url ||
          i?.large_file_url ||
          i?.image ||
          i?.media_asset?.variants?.[0]?.url
        )
        .filter(
          u =>
            typeof u === 'string' &&
            /\.(jpe?g|png)$/i.test(u)
        );

      if (valid.length) return valid;
    } catch {}
  }

  return [];
}

// --- Confirmación pendiente persistida en la base de datos ---
// Antes era un Map en memoria (`confirmations`). Si el framework
// recarga el módulo del comando entre mensajes (o el proceso se
// reinicia), ese Map se pierde y el bot nunca reconoce la segunda
// vez que escribes el comando como una confirmación: siempre
// vuelve a mostrar el prompt de compra desde cero (con una imagen
// random distinta cada vez), y la compra nunca se completa.
// Guardándolo en `db` esto sobrevive sin importar cómo se recargue
// el archivo.

function leerPendingCrudo(chatId, userId) {
  db.setCreate('chat_users', [chatId, userId], 'pendingBuy', null);
  const user = db.getChatUser(chatId, userId);
  if (!user.pendingBuy) return null;
  try {
    return JSON.parse(user.pendingBuy);
  } catch {
    return null;
  }
}

function getPendingVigente(chatId, userId) {
  const pending = leerPendingCrudo(chatId, userId);
  if (!pending) return null;
  if (Date.now() - pending.time >= CONFIRM_TIME) return null; // expiró
  return pending;
}

function setPending(chatId, userId, data) {
  db.setChatUser(chatId, userId, 'pendingBuy', JSON.stringify(data));
}

function clearPending(chatId, userId) {
  db.setChatUser(chatId, userId, 'pendingBuy', null);
}

export default {
  command: ['buywaifu'],
  category: 'gacha',
  description: 'Comprar un personaje directamente.',

  run: async ({ msg, sock, args, usedPrefix, command }) => {
    const chatId = msg.chat;
    const userId = msg.sender;

    let chat = db.getChat(chatId);

    if (chat.adminonly || !chat.gacha) {
      return msg.reply(
        `ꕥ Los comandos de *Gacha* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}gacha on*`
      );
    }

    try {
      if (!args.length) {
        return msg.reply(
          `Debes especificar un personaje para comprar.\n\nEjemplo:\n${usedPrefix + command} Senko`
        );
      }

      const requestedName = args.join(' ').trim();
      const query = normalizeName(requestedName);

      const chars = await loadCharacters();
      const all = flattenCharacters(chars);

      let selected = all.find(
        character => normalizeName(character.name) === query
      );

      if (!selected) {
        selected = all.find(character => {
          const name = normalizeName(character.name);
          return name.includes(query) || query.includes(name);
        });
      }

      if (!selected) {
        return msg.reply(
          `No se encontró el personaje *${requestedName}* en la colección de personajes.`
        );
      }

      const id = String(selected.id);
      const name = String(selected.name || 'Sin nombre');
      const source = getSeriesNameByCharacter(chars, selected.id);

      const value =
        typeof selected.value === 'number'
          ? selected.value
          : Number(selected.value) || 100;

      const price = value * 10;

      let user = db.getChatUser(chatId, userId);

      if (!Array.isArray(user.characters)) {
        user.characters = [];
      }

      if (user.characters.some(c => String(c) === id)) {
        return msg.reply(
          `Ya tienes a *${name}* en tu colección.`
        );
      }

      const pending = getPendingVigente(chatId, userId);

      // Caso 1: hay una confirmación pendiente y es EXACTAMENTE el mismo personaje -> completar compra
      if (
        pending &&
        pending.id === id &&
        pending.name.toLowerCase() === name.toLowerCase()
      ) {
        const freshUser = db.getChatUser(chatId, userId);

        if (!Array.isArray(freshUser.characters)) {
          freshUser.characters = [];
        }

        if (freshUser.characters.some(c => String(c) === id)) {
          clearPending(chatId, userId);
          return msg.reply(`Ya tienes a *${name}* en tu colección.`);
        }

        const saldo = Number(freshUser.coins) || 0;

        if (saldo < price) {
          clearPending(chatId, userId);
          return msg.reply(
            `No tienes suficientes coins para comprar a *${name}*.\n\nPrecio: *${price.toLocaleString()} coins*\nTu saldo: *${saldo.toLocaleString()} coins*`
          );
        }

        const nuevoSaldo = saldo - price;

        freshUser.characters.push(id);

        db.setChatUser(chatId, userId, 'coins', nuevoSaldo);
        db.setChatUser(chatId, userId, 'characters', freshUser.characters);

        const charKey = `${chatId}__${id}`;
        let character = db.getCharacter(charKey) || {};

        character.name = name;
        character.value = value;
        character.user = userId;
        character.claimedAt = Date.now();

        db.setCharacter(charKey, character);

        clearPending(chatId, userId);

        return msg.reply(
          `「 Compra realizada 」\n\n` +
          `Has comprado a *${name}* por *${price.toLocaleString()} coins*.\n\n` +
          `Coins restantes: *${nuevoSaldo.toLocaleString()} coins*\n\n` +
          `*${name}* ha sido añadida a tu colección.`
        );
      }

      // Caso 2: no hay confirmación vigente para ESTE personaje.
      // Si había una oferta anterior (de este u otro personaje) que
      // ya expiró, avisamos explícitamente en vez de quedarnos callados.
      const pendienteCrudo = leerPendingCrudo(chatId, userId);
      const habiaExpirado = !!(pendienteCrudo && Date.now() - pendienteCrudo.time >= CONFIRM_TIME);

      setPending(chatId, userId, { id, name, time: Date.now() });

      const saldo = Number(user.coins) || 0;

      const baseTag = formatTag(selected.tags?.[0] || '');
      const mediaList = await buscarImagenDelirius(baseTag);
      const media = mediaList.length
        ? mediaList[Math.floor(Math.random() * mediaList.length)]
        : null;

      const aviso = habiaExpirado
        ? `_(Tu oferta anterior expiró, aquí tienes una nueva oferta)_\n\n`
        : '';

      const caption =
        `「 Compra de personaje 」\n\n` +
        aviso +
        `Nombre: *${name}*\n` +
        `Género: *${selected.gender || 'Desconocido'}*\n` +
        `Fuente: *${source}*\n` +
        `Valor: *${value.toLocaleString()}*\n` +
        `Precio: *${price.toLocaleString()} coins*\n\n` +
        `Tu saldo: *${saldo.toLocaleString()} coins*\n\n` +
        `Para confirmar la compra escribe nuevamente:\n` +
        `*${usedPrefix + command} ${name}*\n\n` +
        `La oferta expira en 60 segundos.`;

      if (!media) {
        return msg.reply(caption);
      }

      const imgRes = await axios.get(media, {
        responseType: 'arraybuffer',
        timeout: 15000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': getRefererForUrl(media)
        }
      });

      const buffer = Buffer.from(imgRes.data);

      await sock.sendMessage(
        chatId,
        {
          image: buffer,
          caption
        },
        {
          quoted: msg
        }
      );
    } catch (e) {
      await msg.reply(
        `> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`
      );
    }
  }
};

