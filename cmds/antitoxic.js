import db from '#db';

const toxicWords = [
  'idiota', 'estupido', 'estúpido', 'imbecil', 'imbécil', 'pendejo',
  'maricon', 'maricón', 'puta', 'puto', 'zorra', 'perra',
  'hijodeputa', 'hijueputa', 'marica', 'gilipollas', 'cabron', 'cabrón'
];

const toxicRegex = new RegExp(`\\b(${toxicWords.join('|')})\\b`, 'i');

export async function before({ msg, sock, groupMetadata, isAdmins, isBotAdmins }) {
  if (!msg.isGroup || !msg.text) return;
  if (msg.isBot) return;
  if (!groupMetadata) return;

  const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
  const chat = db.getChat(msg.chat) || {};
  const settings = db.getSettings(botId) || {};
  const isSelf = (settings.self ?? false) || (chat.isMute ?? false);
  if (isSelf) return;

  const primaryBotId = chat?.primaryBot;
  const isPrimary = !primaryBotId || primaryBotId === botId;

  const isToxic = toxicRegex.test(msg.text);
  if (!isToxic || !chat?.antitoxic || isAdmins || !isBotAdmins || !isPrimary) return;

  await sock.sendMessage(msg.chat, {
    delete: {
      remoteJid: msg.chat,
      fromMe: false,
      id: msg.key.id,
      participant: msg.key.participant
    }
  });

  db.setCreate('chats', msg.chat, 'warnLimit', 3);
  db.setCreate('chats', msg.chat, 'expulsar', 1);
  db.setCreate('chat_users', [msg.chat, msg.sender], 'warnings', []);

  let user = db.getChatUser(msg.chat, msg.sender);
  let warnings = user.warnings;
  if (typeof warnings === 'string') {
    try { warnings = JSON.parse(warnings); } catch { warnings = []; }
  }

  const now = new Date();
  const timestamp = now.toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });

  warnings.unshift({ reason: 'Lenguaje ofensivo (AntiTóxico)', timestamp, by: 'Sistema' });
  db.setChatUser(msg.chat, msg.sender, 'warnings', warnings);

  const total = warnings.length;
  const userGlobal = db.getUser(msg.sender);
  const name = userGlobal?.name || 'Usuario';
  const warnLimit = chat.warnLimit || 3;
  const expulsar = chat.expulsar === 1;

  let message = `> ꕥ Se eliminó un mensaje de @${msg.sender.split('@')[0]} por \`Anti-Tóxico\`.\n✿ Advertencias totales \`(${total}/${warnLimit})\``;

  if (total >= warnLimit && expulsar) {
    try {
      await sock.groupParticipantsUpdate(msg.chat, [msg.sender], 'remove');
      db.setChatUser(msg.chat, msg.sender, 'warnings', []);
      message += `\n\n> ❖ El usuario alcanzó el límite de advertencias y fue expulsado.`;
    } catch {
      message += `\n\n> ❖ El usuario alcanzó el límite, pero no se pudo expulsar automáticamente.`;
    }
  } else if (total >= warnLimit) {
    message += `\n\n> ❖ El usuario alcanzó el límite de advertencias.`;
  }

  await sock.reply(msg.chat, message, msg, { mentions: [msg.sender] });
}
