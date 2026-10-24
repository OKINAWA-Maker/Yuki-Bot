import fs from 'fs';
import path from 'path';

const FILE = path.join(process.cwd(), 'storage', 'mantenimiento.json');
const EXTRA = ['22378115967'];
const CHANNEL = '120363426952208607@newsletter';
const CHANNEL_NAME = 'hasumı - bot - Channel';
export const ALIASES = ['aviso', 'mantenimiento', 'mtto', 'pausa'];

const num = (j) => String(j || '').split('@')[0].split(':')[0].replace(/\D/g, '');

export function leer() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch { return { activo: false, texto: '' }; }
}
export function guardar(d) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(d, null, 2));
}
export const esOwner = (sender) =>
  (global.owner || []).map((n) => String(n).replace(/\D/g, '')).includes(num(sender));
export const puedeAdministrar = (sender) => esOwner(sender) || EXTRA.includes(num(sender));

export async function avisar(sock, msg, texto) {
  return sock.sendMessage(msg.chat, {
    text: texto,
    contextInfo: {
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
        newsletterJid: CHANNEL,
        serverMessageId: '0',
        newsletterName: CHANNEL_NAME
      }
    }
  }, { quoted: msg });
}

export const OFF = ['delaviso', 'quitaraviso'];
