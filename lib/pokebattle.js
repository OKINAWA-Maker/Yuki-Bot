const API = 'https://pokeapi.co/api/v2';
const EN = { Normal: 'normal', Fuego: 'fire', Agua: 'water', 'Eléctrico': 'electric', Planta: 'grass', Hielo: 'ice', Lucha: 'fighting', Veneno: 'poison', Tierra: 'ground', Volador: 'flying', 'Psíquico': 'psychic', Bicho: 'bug', Roca: 'rock', Fantasma: 'ghost', 'Dragón': 'dragon', Siniestro: 'dark', Acero: 'steel', Hada: 'fairy' };

export const BATTLE_COOLDOWN = 3 * 60 * 1000;
export const pendingBattles = new Map();
export function cleanBattles() {
  for (const [k, b] of pendingBattles) if (b.expires < Date.now()) pendingBattles.delete(k);
}

const typeCache = new Map();
async function typeData(name) {
  if (typeCache.has(name)) return typeCache.get(name);
  const res = await fetch(`${API}/type/${name}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`PokeAPI ${res.status}`);
  const d = (await res.json()).damage_relations;
  const names = (arr) => new Set(arr.map((x) => x.name));
  const data = { double: names(d.double_damage_to), half: names(d.half_damage_to), none: names(d.no_damage_to) };
  typeCache.set(name, data);
  return data;
}

export async function effectiveness(attTypes, defTypes) {
  let best = 0;
  for (const at of attTypes) {
    const a = await typeData(EN[at] || at);
    let m = 1;
    for (const dt of defTypes) {
      const d = EN[dt] || dt;
      if (a.none.has(d)) m *= 0;
      else if (a.double.has(d)) m *= 2;
      else if (a.half.has(d)) m *= 0.5;
    }
    best = Math.max(best, m);
  }
  return best === 0 ? 0.1 : best;
}

const stat = (p, name) => p.stats.find((s) => s.n === name)?.v || 50;
export function battleStats(p, level) {
  const f = (b) => Math.floor((2 * b * level) / 100) + 5;
  return {
    hp: Math.floor((2 * stat(p, 'HP') * level) / 100) + level + 10,
    atk: f(stat(p, 'Ataque')),
    def: f(stat(p, 'Defensa')),
    spa: f(stat(p, 'Ataque Esp.')),
    spd: f(stat(p, 'Defensa Esp.')),
    spe: f(stat(p, 'Velocidad')),
  };
}

export const hpBar = (hp, max) => {
  const n = Math.max(hp > 0 ? 1 : 0, Math.round((hp / max) * 10));
  return '█'.repeat(n) + '░'.repeat(10 - n);
};

function damage(att, def) {
  const physical = att.stats.atk >= att.stats.spa;
  const A = physical ? att.stats.atk : att.stats.spa;
  const D = physical ? def.stats.def : def.stats.spd;
  const base = ((((2 * att.level) / 5 + 2) * 60 * A) / D) / 50 + 2;
  const crit = Math.random() < 1 / 16;
  const rnd = 0.85 + Math.random() * 0.15;
  const dmg = Math.max(1, Math.floor(base * att.mult * rnd * (crit ? 1.5 : 1)));
  return { dmg, crit };
}

export function fight(a, b) {
  a.hp = a.stats.hp;
  b.hp = b.stats.hp;
  const first = a.stats.spe === b.stats.spe ? (Math.random() < 0.5 ? a : b) : a.stats.spe > b.stats.spe ? a : b;
  const second = first === a ? b : a;
  const crits = new Map([[a, 0], [b, 0]]);
  const rounds = [];
  for (let r = 1; r <= 15 && a.hp > 0 && b.hp > 0; r++) {
    const lines = [];
    for (const [att, def] of [[first, second], [second, first]]) {
      if (att.hp <= 0 || def.hp <= 0) continue;
      if (Math.random() < 0.05) {
        lines.push(`✰ ${att.label} falló su ataque.`);
        continue;
      }
      const { dmg, crit } = damage(att, def);
      def.hp = Math.max(0, def.hp - dmg);
      if (crit) crits.set(att, crits.get(att) + 1);
      let extra = '';
      if (att.mult >= 2) extra += ' ¡Es muy eficaz!';
      else if (att.mult <= 0.1) extra += ' ¡Casi no le afecta!';
      else if (att.mult < 1) extra += ' No es muy eficaz...';
      if (crit) extra += ' ¡Golpe crítico!';
      lines.push(`✰ ${att.label} ataca a ${def.label}: -${dmg} HP.${extra}`);
    }
    rounds.push({ n: r, lines, hpA: a.hp, hpB: b.hp });
  }
  let winner;
  let byTime = false;
  if (a.hp <= 0) winner = b;
  else if (b.hp <= 0) winner = a;
  else {
    byTime = true;
    const ra = a.hp / a.stats.hp;
    const rb = b.hp / b.stats.hp;
    winner = ra === rb ? first : ra > rb ? a : b;
  }
  return { rounds, winner, loser: winner === a ? b : a, crits, byTime };
}

export function explain(w, l, res) {
  const out = [];
  if (res.byTime) out.push('el tiempo se agotó y quedó con más vida');
  if (w.level > l.level) out.push(`tenía más nivel (nv. ${w.level} contra nv. ${l.level})`);
  if (w.mult >= 2 && w.mult > l.mult) out.push(`su tipo era fuerte contra ${l.name} (daño x${w.mult})`);
  else if (l.mult < 1 && l.mult < w.mult) out.push(`el tipo de ${l.name} le hacía muy poco daño`);
  if (w.stats.spe > l.stats.spe) out.push('era más rápido y golpeaba primero');
  const atk = (f) => Math.max(f.stats.atk, f.stats.spa);
  if (atk(w) > atk(l)) out.push('tenía más poder de ataque');
  if (w.stats.hp + w.stats.def + w.stats.spd > l.stats.hp + l.stats.def + l.stats.spd) out.push('era más resistente');
  if (res.crits.get(w) > res.crits.get(l)) out.push('conectó más golpes críticos');
  if (!out.length) out.push('tuvo más suerte en una pelea muy pareja');
  return out.slice(0, 3);
}
