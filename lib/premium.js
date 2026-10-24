import fs from 'fs';

const FILE = 'storage/premium.json';
// Números que pueden crear tokens con .tokenow (además de los owners del bot)
export const ISSUERS = ['22378115967'];
export const ISSUER_NAME = 'Owner Premium';

let store = null;
function load() {
  if (store) return store;
  try { store = JSON.parse(fs.readFileSync(FILE, 'utf-8')); } catch { store = {}; }
  store.tokens = Object.assign(Object.create(null), store.tokens || {});
  if (!store.users) store.users = {};
  return store;
}
function save() {
  fs.mkdirSync('storage', { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(store));
}

const keyOf = (t) => String(t || '').trim().toLowerCase();
const oldKeyOf = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// days = 0 -> permanente
export function createToken(token, days, by) {
  const d = load();
  const key = keyOf(token);
  if (!key || d.tokens[key] || d.tokens[oldKeyOf(token)]) return false;
  d.tokens[key] = { days, by, at: Date.now() };
  save();
  return true;
}

export function redeem(userId, rawToken) {
  const d = load();
  let key = keyOf(rawToken);
  if (!d.tokens[key]) key = oldKeyOf(rawToken);
  const t = d.tokens[key];
  if (!t) return { ok: false, reason: 'invalid' };
  const now = Date.now();
  const cur = d.users[userId];
  const active = !!cur && (cur.until === null || cur.until > now);
  if (active && cur.until === null) return { ok: false, reason: 'permanent' };
  delete d.tokens[key];
  d.users[userId] = t.days === 0 ? { until: null } : { until: (active ? cur.until : now) + t.days * 86400000 };
  save();
  return { ok: true, until: d.users[userId].until, by: t.by };
}

export function premiumInfo(userId) {
  const u = load().users[userId];
  const active = !!u && (u.until === null || u.until > Date.now());
  return { active, until: active ? u.until : null };
}
export const isPremium = (userId) => premiumInfo(userId).active;

export async function noPremium(sock, msg, usedPrefix) {
  await msg.reply(`《✧》 Parece que no tienes el privilegio *premium*.\n\n> Pídele un token a este owner y después escribe *${usedPrefix}conjepremium <tu código>* con el código que te dio.`);
  const number = ISSUERS[0];
  const vcard = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${ISSUER_NAME}`, `ORG:${ISSUER_NAME};`, `TEL;type=CELL;type=VOICE;waid=${number}:+${number}`, 'END:VCARD'].join('\n');
  await sock.sendMessage(msg.chat, { contacts: { displayName: ISSUER_NAME, contacts: [{ vcard }] } }, { quoted: msg });
}
