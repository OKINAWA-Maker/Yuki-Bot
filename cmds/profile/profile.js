import moment from 'moment-timezone';
import db from '#db';
import { generateProfileCard, generateAnimatedProfileCard } from '../../lib/profileCard.js';
import fs from 'fs';

const growth = Math.pow(Math.PI / Math.E, 1.618) * Math.E * 0.75;

function xpRange(level, multiplier = global.multiplier || 2) {
  if (level < 0) throw new TypeError('level cannot be negative value');
  level = Math.floor(level);
  const min = level === 0 ? 0 : Math.round(Math.pow(level, growth) * multiplier) + 1;
  const max = Math.round(Math.pow(level + 1, growth) * multiplier);
  return { min, max, xp: max - min };
}

export default {
  command: ['profile', 'perfil'],
  category: 'profile',
  description: 'Ver tu perfil o el de un usuario.',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const userId = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    db.setCreate('chat_users', [msg.chat, userId], 'favorite', '');
    const chat = db.getChat(msg.chat) || {};
    let user = db.getChatUser(msg.chat, userId);
    if (!user) {
      return msg.reply('✎ El usuario *mencionado* no está *registrado* en el bot');
    }
    const idBot = sock.user.id.split(':')[0] + '@s.whatsapp.net' || '';
    const settings = db.getSettings(idBot) || {};
    const currency = settings.currency || '';
    const user2 = db.getUser(userId) || {};
    const name = user2.name || '';
    const birth = user2.birth || 'Sin especificar';
    const genero = user2.genre || 'Oculto';
    const comandos = user2.usedcommands || '0';
    let pareja = 'Nadie';
    if (user2.marry) {
      const partner = db.getUser(user2.marry) || {};
      pareja = partner?.name || 'Alguien';
    }
    const exp = user2.exp || 0;
    const nivel = user2.level || 0;
    const chocolates = user.coins || 0;
    const banco = user.bank || 0;
    const totalCoins = chocolates + banco;
    const ownedIDs = Array.isArray(user.characters) ? user.characters : [];
    let haremValue = 0;
    for (const id of ownedIDs) {
      const character = db.getCharacter(id);
      if (character) {
        haremValue += character.value || 0;
      }
    }
    const haremCount = ownedIDs.length;
    const perfil = await sock.profilePictureUrl(userId, 'image').catch((_) => 'menu.jpg');
    const allUsers = db.getUser() || [];
    const users = Array.isArray(allUsers) ? allUsers.map(u => ({ ...u, jid: u.id })) : [];
    const sortedLevel = users.sort((a, b) => (b.level || 0) - (a.level || 0));
    try {
      const rank = sortedLevel.findIndex((u) => u.jid === userId) + 1;
      const { min, xp } = xpRange(nivel, global.multiplier);
      const progreso = exp - min;
      const porcentaje = xp > 0 ? Math.floor((progreso / xp) * 100) : 0;

      const borde = '♡♡ ⟡ ︵‿︵‿︵‿︵ 🎄 ︵‿︵‿︵‿︵ ⟡ ♡♡';
      const nieve = '₊ ˚ ❆ ⋆ ˖ ❅ ⋆ ˚ ❆ ₊';
      const linea = '⋆ ˚ ｡ ❄ ｡ ˚ ⋆';
      const pasatiempo = user2.pasatiempo || 'No definido';
      const profileText = `${borde}
🎄 ◌ ˚ *P̲e̲r̲f̲i̲l̲ d̲e̲ @${userId.split('@')[0]}* ˚ ◌ 🍪
${nieve}

⟡ ${linea} ⟡
> ❄ U𝗌𝗎⍺ꭇı𝗈 » @${userId.split('@')[0]}
> ✦ Dᧉ𝗌𝖼ꭇı𝗉𝖼ı𝗈𝗇 » *${user2.description || 'Sin descripción'}*
> ❆ P⍺𝗌⍺𝗍ı ᧉ𝗆𝗉𝗈 » *${pasatiempo}*
> ✧ E𝖽⍺𝖽 » *${user2.age ? Math.floor(Number(user2.age)) + ' años' : 'Desconocida'}*
> ❅ C𝗎𝗆𝗉𝗅ᧉ⍺ñ𝗈𝗌 » *${birth || 'No especificado'}*
> ♡ Gᧉ𝗇ᧉꭇ𝗈 » *${genero || 'No especificado'}*
> ˚₊ C⍺𝗌⍺𝖽𝗈 𝖼𝗈𝗇 » *${pareja}*
⟡ ${linea} ⟡

⟡ ${linea} ⟡
> ❄ Nı𝗏ᧉ𝗅 » *${nivel}*
> ✦ E𝗑𝗉 » *${exp.toLocaleString()}*
> 🍪 C𝗈ı𝗇𝗌 » *${chocolates.toLocaleString()} ${currency}*
> 🥛 B⍺𝗇𝖼𝗈 » *${banco.toLocaleString()} ${currency}*
> ❆ C𝗆𝖽𝗌 E𝗃ᧉ𝖼𝗎ƚ⍺𝖽𝗈𝗌 » *${comandos.toLocaleString()}*
⟡ ${linea} ⟡

${nieve}
🥛 ˚ ◌ *Galletas y leche para Santa* ◌ ˚ 🍪
${borde}`;

      const idNum = userId.split('@')[0];
      const coverJpg = `storage/covers/${idNum}.jpg`;
      const coverMp4 = `storage/covers/${idNum}.mp4`;

      if (fs.existsSync(coverMp4)) {
        let videoBuffer;
        try {
          videoBuffer = await generateAnimatedProfileCard({ name, avatarUrl: perfil, coverPath: coverMp4 });
        } catch (err) {
          console.error('[profile] fallo ffmpeg:', err.message);
        }
        await sock.sendMessage(msg.chat, {
          video: videoBuffer || { url: coverMp4 },
          mimetype: 'video/mp4',
          gifPlayback: true,
          caption: profileText,
          mentions: [userId]
        }, { quoted: msg });
      } else if (fs.existsSync(coverJpg)) {
        const cardBuffer = await generateProfileCard({
          name, level: nivel, rank, progreso, xp, porcentaje,
          coins: totalCoins, currency, haremCount, haremValue,
          avatarUrl: perfil, coverPath: coverJpg
        });
        await sock.sendMessage(msg.chat, { image: cardBuffer, caption: profileText, mentions: [userId] }, { quoted: msg });
      } else {
        await sock.sendMessage(msg.chat, { image: { url: perfil }, caption: profileText, mentions: [userId] }, { quoted: msg });
      }
    } catch (e) {
      return msg.reply(`> Ocurrió un error al ejecutar *${usedPrefix + command}*.\n> [Error: *${e.message}*]`);
    }
  }
};
