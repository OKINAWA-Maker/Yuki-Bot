import { createToken, ISSUERS } from '../../lib/premium.js';

export default {
  command: ['tokenow'],
  category: 'owner',
  description: 'Crear un token premium (solo owners).',
  run: async ({ msg, args, usedPrefix, command, isOwner }) => {
    const base = msg.sender.split('@')[0];
    if (!isOwner && !ISSUERS.includes(base)) return msg.reply('《✧》 Este comando es solo para los owners del bot.');
    if (msg.isGroup) return msg.reply('《✧》 Crea los tokens por privado para que nadie los vea.');
    const token = String(args[0] || '').trim();
    if (!token) {
      return msg.reply(`❀ Escribe el token que quieres crear y, si quieres, los días (o *perm*).\n> Ejemplo » *${usedPrefix + command} hola123* (30 días)\n> Ejemplo » *${usedPrefix + command} hola123 7* o *${usedPrefix + command} hola123 perm*`);
    }
    if (token.length < 4) return msg.reply('ꕥ El token debe tener al menos *4* caracteres.');
    const d = String(args[1] || '30').toLowerCase();
    const perm = ['perm', 'permanente', '0'].includes(d);
    const days = perm ? 0 : parseInt(d);
    if (!perm && (isNaN(days) || days < 1 || days > 3650)) {
      return msg.reply('ꕥ Los días deben ser un número entre *1* y *3650*, o *perm* para permanente.');
    }
    if (!createToken(token, days, msg.sender)) return msg.reply('ꕥ Ese token ya existe. Elige otro.');
    await msg.reply(`✿ *Token premium creado*\n> ₊·✿ Token » *${token}*\n> ₊·❀ Duración » *${perm ? 'permanente' : days + ' días'}*\n\n> El usuario lo canjea con *${usedPrefix}conjepremium ${token}*`);
  },
};
