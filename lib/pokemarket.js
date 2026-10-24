import fs from 'fs';
import { getUserData, save as saveUsers } from './pokemon.js';

const FILE = 'storage/pokemarket.json';
export const MIN_PRICE = 200;
export const MAX_PRICE = 50_000_000;
export const MAX_LISTINGS = 5;
export const FEE = 0.05;
export const EXPIRE = 3 * 24 * 60 * 60 * 1000;

let store = null;
function load() {
  if (store) return store;
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(FILE, 'utf-8')); } catch {}
  if (Array.isArray(raw.items)) {
    store = raw;
  } else {
    store = { next: 1, items: [] };
    for (const [chatId, m] of Object.entries(raw)) {
      for (const x of m?.items || []) store.items.push({ ...x, id: store.next++, chat: chatId });
    }
  }
  return store;
}
function saveMarket() {
  fs.mkdirSync('storage', { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(store));
}

export function listings() {
  const m = load();
  const now = Date.now();
  const expired = m.items.filter((x) => x.expires < now);
  if (expired.length) {
    for (const x of expired) getUserData(x.seller).pokemon.push(x.poke);
    m.items = m.items.filter((x) => x.expires >= now);
    saveUsers();
    saveMarket();
  }
  return m.items;
}

export function addListing(chatId, seller, poke, price) {
  const m = load();
  const user = getUserData(seller);
  const i = user.pokemon.indexOf(poke);
  if (i === -1) return null;
  user.pokemon.splice(i, 1);
  const item = { id: m.next++, chat: chatId, seller, poke, price, expires: Date.now() + EXPIRE };
  m.items.push(item);
  saveUsers();
  saveMarket();
  return item;
}

export function takeListing(id) {
  const m = load();
  const i = m.items.findIndex((x) => x.id === id);
  if (i === -1) return null;
  const [item] = m.items.splice(i, 1);
  saveMarket();
  return item;
}
