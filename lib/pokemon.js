import fs from 'fs';

const API = 'https://pokeapi.co/api/v2';
const FILE = 'storage/pokemon.json';
export const COOLDOWN = 2 * 60 * 1000;
export const MAX_ID = 1025;

const TYPES = { normal: 'Normal', fire: 'Fuego', water: 'Agua', electric: 'Eléctrico', grass: 'Planta', ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno', ground: 'Tierra', flying: 'Volador', psychic: 'Psíquico', bug: 'Bicho', rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragón', dark: 'Siniestro', steel: 'Acero', fairy: 'Hada' };
const STATS = { hp: 'HP', attack: 'Ataque', defense: 'Defensa', 'special-attack': 'Ataque Esp.', 'special-defense': 'Defensa Esp.', speed: 'Velocidad' };

export const senderOf = (msg) => msg.sender || msg.key?.participant || msg.chat;
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

async function fetchJson(path) {
  const res = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`PokeAPI ${res.status}`);
  return res.json();
}

const cache = new Map();
export async function getPokemon(idOrName) {
  const key = String(idOrName).toLowerCase().trim().replace(/\s+/g, '-');
  if (cache.has(key)) return cache.get(key);
  const p = await fetchJson(`pokemon/${key}`);
  const s = await fetchJson(`pokemon-species/${p.id}`);
  const es = s.names.find((n) => n.language.name === 'es')?.name;
  const art = p.sprites?.other?.['official-artwork'];
  const rate = s.capture_rate;
  let rarity = rate >= 150 ? 'Común' : rate >= 75 ? 'Poco común' : rate >= 25 ? 'Raro' : 'Épico';
  if (s.is_mythical) rarity = 'Mítico';
  else if (s.is_legendary) rarity = 'Legendario';
  const data = {
    id: p.id,
    name: es || cap(p.name),
    enName: p.name,
    types: p.types.map((t) => TYPES[t.type.name] || t.type.name),
    height: p.height / 10,
    weight: p.weight / 10,
    stats: p.stats.map((x) => ({ n: STATS[x.stat.name] || x.stat.name, v: x.base_stat })),
    image: art?.front_default || p.sprites?.front_default,
    shinyImage: art?.front_shiny || p.sprites?.front_shiny || null,
    rarity,
    genus: s.genera?.find((g) => g.language.name === 'es')?.genus || '',
    special: !!(s.is_legendary || s.is_mythical),
    chain: s.evolution_chain?.url?.split('/').filter(Boolean).pop() || null,
  };
  cache.set(String(p.id), data);
  cache.set(p.name, data);
  return data;
}

export async function randomPokemon(exclude = new Set()) {
  for (let i = 0; i < 30; i++) {
    const id = Math.floor(Math.random() * MAX_ID) + 1;
    if (exclude.has(id)) continue;
    const p = await getPokemon(id);
    if (!p.special || Math.random() < 0.1) return p;
  }
  const free = [];
  for (let id = 1; id <= MAX_ID; id++) if (!exclude.has(id)) free.push(id);
  if (!free.length) return null;
  return getPokemon(free[Math.floor(Math.random() * free.length)]);
}

let store = null;
function load() {
  if (store) return store;
  try { store = JSON.parse(fs.readFileSync(FILE, 'utf-8')); } catch { store = { users: {} }; }
  if (!store.users) store.users = {};
  return store;
}
export function save() {
  fs.mkdirSync('storage', { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(store));
}
export function getUserData(userId) {
  const d = load();
  if (!d.users[userId]) d.users[userId] = { pokemon: [], lastRoll: 0 };
  return d.users[userId];
}
export function allUsers() { return load().users; }

export function imageOf(p, shiny) { return shiny && p.shinyImage ? p.shinyImage : p.image; }

export function card(p, { title, shiny, level } = {}) {
  const lvl = level ? `\n> ₊·⛀ Nivel » *${level}*` : '';
  return `⿻ ㅤ ✿ ㅤ *${title}* ㅤ 性

> ₊·✿ Nombre » *${p.name}*${shiny ? ' ✨' : ''}
> ₊·✤ Número » *#${p.id}*
> ₊·✽ Tipo » *${p.types.join(' / ')}*
> ₊·ꕥ Rareza » *${p.rarity}*
> ₊·♡ Altura » *${p.height} m*
> ₊·ღ Peso » *${p.weight} kg*${lvl}`;
}

export function findOwned(user, query) {
  const q = norm(query);
  if (!q) return null;
  return user.pokemon.find((x) => norm(x.name) === q || String(x.id) === q || (x.nick && norm(x.nick) === q)) || null;
}

const chains = new Map();
export async function evolutionOptions(p) {
  if (!p.chain) return { options: [] };
  if (!chains.has(p.chain)) chains.set(p.chain, (await fetchJson(`evolution-chain/${p.chain}`)).chain);
  const idOf = (n) => Number(n.species.url.split('/').filter(Boolean).pop());
  const find = (n, depth) => {
    if (idOf(n) === p.id) return { n, depth };
    for (const c of n.evolves_to) {
      const r = find(c, depth + 1);
      if (r) return r;
    }
    return null;
  };
  const found = find(chains.get(p.chain), 0);
  if (!found) return { options: [] };
  const options = found.n.evolves_to.map((c) => ({
    id: idOf(c),
    level: c.evolution_details?.[0]?.min_level || (found.depth === 0 ? 20 : 36),
  }));
  return { options };
}

export const pendingTrades = new Map();
export function cleanTrades() {
  for (const [k, t] of pendingTrades) if (t.expires < Date.now()) pendingTrades.delete(k);
}

export function isEnabled(chatId) {
  return !!load().chats?.[chatId];
}
export function setEnabled(chatId, on) {
  const d = load();
  if (!d.chats) d.chats = {};
  if (on) d.chats[chatId] = true;
  else delete d.chats[chatId];
  save();
}
export const offText = (p) => `ꕥ Los comandos de *Pokémon* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${p}pokemon on*`;

// ── Sistema de captura (salvajes difíciles por rareza) ──
export const RARITY_SYMBOL = { 'Común': '◇', 'Poco común': '◈', 'Raro': '❖', 'Épico': '✦', 'Legendario': '✪', 'Mítico': '✺' };
const ACCEPT = { 'Común': 1, 'Poco común': 0.25, 'Raro': 0.08, 'Épico': 0.03, 'Legendario': 0.01, 'Mítico': 0.005 };
const CATCH_BASE = { 'Común': 62, 'Poco común': 38, 'Raro': 20, 'Épico': 9, 'Legendario': 3, 'Mítico': 1.5 };
const LEVELS = { 'Común': [2, 12], 'Poco común': [4, 16], 'Raro': [6, 22], 'Épico': [10, 28], 'Legendario': [25, 45], 'Mítico': [30, 50] };

export function wildLevel(rarity) {
  const [lo, hi] = LEVELS[rarity] || [2, 12];
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}
export function catchChance(rarity, level) {
  const base = CATCH_BASE[rarity] ?? 30;
  return Math.max(1, Math.min(85, Math.round(base - (level - 5) * 0.4)));
}
export async function spawnPokemon(owned = new Set()) {
  for (let i = 0; i < 40; i++) {
    const id = Math.floor(Math.random() * MAX_ID) + 1;
    if (owned.has(id)) continue;
    let p;
    try { p = await getPokemon(id); } catch { continue; }
    if (Math.random() < (ACCEPT[p.rarity] ?? 0.1)) return p;
  }
  return randomPokemon(owned);
}
