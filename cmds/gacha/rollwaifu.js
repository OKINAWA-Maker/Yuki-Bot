import axios from 'axios';
import { promises as fs } from 'fs';
import db from '#db';

const FILE_PATH = './core/characters.json';
const rollLocks = new Map();

function cleanOldLocks() {
  const now = Date.now();
  for (const [userId, lockTime] of rollLocks.entries()) {
    if (now - lockTime > 30000) rollLocks.delete(userId);
  }
}

async function loadCharacters() {
  try {
    await fs.access(FILE_PATH);
  } catch {
    await fs.writeFile(FILE_PATH, '{}');
  }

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

  const urls = [
    `https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1&tags=${query}`,
    `https://danbooru.donmai.us/posts.json?tags=${query}`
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

      const nsfwTags = [
        'explicit',
        'questionable',
        'nsfw',
        'porn',
        'pornography',
        'sex',
        'sexual',
        'nude',
        'nudity',
        'naked',
        'topless',
        'nipples',
        'breasts',
        'penis',
        'vagina',
        'genitals',
        'cum',
        'anal',
        'oral',
        'fellatio',
        'penetration',
        'bdsm',
        'fetish',
        'lingerie'
      ];

      const valid = data
        .filter(i => {
          const tags = String(
            i?.tags ||
            i?.tag_string ||
            i?.tag_string_general ||
            ''
          ).toLowerCase();

          const rating = String(
            i?.rating ||
            i?.rating_name ||
            ''
          ).toLowerCase();

          return (
            !['e', 'q', 'explicit', 'questionable'].includes(rating) &&
            !nsfwTags.some(tag =>
              tags.split(/\s+/).includes(tag)
            )
          );
        })
        .map(i =>
          i?.file_url ||
          i?.large_file_url ||
          i?.image ||
          i?.media_asset?.variants?.[0]?.url
        )
        .filter(
          u =>
            typeof u === 'string' &&
            /\.(jpe?g|png|webp)$/i.test(u)
        );

      if (valid.length) return valid;
    } catch {}
  }

  return [];
}

export default {
  command: ['rollwaifu', 'rw', 'roll'],
  category: 'gacha',
  description: 'Waifu o husbando aleatorio.',

  run: async ({ msg, sock, usedPrefix, command }) => {
    const userId = msg.sender;
    const chatId = msg.chat;

    cleanOldLocks();

    const now = Date.now();


    let chat = db.getChat(chatId);

    if (chat.adminonly || !chat.gacha) {
      return msg.reply(
        `ꕥ Los comandos de *Gacha* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}gacha on*`
      );
    }

    let user = db.getChatUser(chatId, userId);
    let me = user;

    rollLocks.set(userId, now);

    try {
      const chars = await loadCharacters();
      const all = flattenCharacters(chars);

      if (!all.length) {
        rollLocks.delete(userId);
        return msg.reply('ꕥ No hay personajes disponibles.');
      }

      const selected =
        all[Math.floor(Math.random() * all.length)];

      const id = String(selected.id);

      const source =
        getSeriesNameByCharacter(chars, selected.id);

      const baseTag =
        formatTag(selected.tags?.[0] || '');

      const mediaList =
        await buscarImagenDelirius(baseTag);

      const media =
        mediaList.length
          ? mediaList[Math.floor(Math.random() * mediaList.length)]
          : null;

      if (!media) {
        rollLocks.delete(userId);
        return msg.reply(
          `ꕥ No se encontró imágenes para el personaje *${selected.name}*.`
        );
      }

      const charKey = chatId + '__' + id;

      if (!db.getCharacter(charKey)) {
        db.setCharacter(charKey, {
          name: String(selected.name || 'Sin nombre')
        });
      } else if (!db.getCharacter(charKey)?.name) {
        db.setCharacter(charKey, {
          ...db.getCharacter(charKey),
          name: String(selected.name || 'Sin nombre')
        });
      }

      const globalChar = db.getCharacter(id) || {};

      let chatChar =
        db.getCharacter(charKey) || {};

      chatChar.name =
        String(selected.name || 'Sin nombre');

      chatChar.value =
        typeof globalChar.value === 'number'
          ? globalChar.value
          : Number(selected.value) || 100;

      chatChar.votes =
        Number(
          chatChar.votes ||
          globalChar.votes ||
          0
        );

      chatChar.reservedBy = userId;
      chatChar.reservedUntil = now + 20000;
      chatChar.expiresAt = now + 60000;

      db.setCharacter(charKey, chatChar);

      const claimedBy =
        chatChar?.user || null;

      const owner = claimedBy
        ? (db.getUser(claimedBy))?.name ||
          claimedBy.split('@')[0]
        : 'desconocido';

      const caption =
        `⿻ ㅤ ✿ ㅤ *R𝗈𝗅𝗅 - W⍺ı𝖿𝗎* ㅤ 性

> ₊·✿ N𝗈𝗆𝖻ꭇᧉ » *${chatChar.name}*
> ₊·❀ F𝗎ᧉ𝗇ƚᧉ » *${source}*
> ₊·ꕥ V⍺𝗅𝗈ꭇ » *${chatChar.value.toLocaleString()}*
> ₊·✤ E𝗌ƚ⍺𝖽𝗈 » *${claimedBy ? `Rᧉ𝖼𝗅⍺𝗆⍺𝖽𝗈 𝗉𝗈𝗋 ${owner}` : 'Libre'}*

> U𝗌⍺ *.𝖼𝗅⍺ı𝗆* 𝗉⍺ꭇ⍺ ꭇᧉ𝖼𝗅⍺𝗆⍺ꭇ𝗅⍺

ㅤ
> ₊·ꕥ H⍺𝗌𝗎𝗆ı*`;

      const imgRes = await axios.get(media, {
        responseType: 'arraybuffer',
        timeout: 15000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': getRefererForUrl(media)
        }
      });

      const buffer =
        Buffer.from(imgRes.data);

      const sent =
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

      chat.rolls[sent.key.id] = {
        id,
        charKey,
        name: chatChar.name,
        expiresAt: chatChar.expiresAt,
        reservedBy: userId,
        reservedUntil: chatChar.reservedUntil
      };

      db.setChat(
        chatId,
        'rolls',
        chat.rolls
      );

    } catch (e) {
      await msg.reply(
        `> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`
      );
    } finally {
    }
  }
};
