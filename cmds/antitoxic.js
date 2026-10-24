import db from '#db';
import { checkAntitoxic } from '#system/antitoxicYuta';

export async function before({ msg, sock, groupMetadata, isBotAdmins }) {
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
  if (!chat?.antitoxic || !isPrimary) return;

  // No se espera: así la IA no retrasa el resto de comandos del mensaje
  checkAntitoxic({
    sock,
    msg: {
      key: {
        remoteJid: msg.chat,
        fromMe: false,
        id: msg.key.id,
        participant: msg.key.participant || msg.sender
      }
    },
    from: msg.chat,
    sender: msg.sender,
    body: msg.text,
    isBotAdmin: isBotAdmins
  }).catch(e => console.error('[ANTITOXIC]', e.message));
}
