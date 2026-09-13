import db from '#db';

const games = globalThis.__infiltradoGames ??= new Map();
const playerGame = globalThis.__infiltradoPlayerGame ??= new Map();

export const KILL_COOLDOWN_MS = 20_000;

export const PISTAS = [
  'cerca de la cocina, junto a una taza de cafe a medio tomar',
  'en el pasillo, con el celular todavia encendido en el piso',
  'junto a la ventana, como si hubiera estado esperando a alguien',
  'en el estacionamiento, con las llaves de auto tiradas cerca',
  'en el bano, con la luz apagada',
  'en la azotea, sin ningun testigo alrededor',
  'detras de una puerta entreabierta',
  'en el almacen, entre cajas movidas de lugar'
];


export const JOIN_WINDOW_MS = 60_000;
export const DISCUSSION_MS = 120_000;
export const VOTE_MS = 45_000;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 20;
export const REWARD_PER_PLAYER = 100000;

function infiltradosCount(total) {
  if (total <= 5) return 1;
  if (total <= 9) return 2;
  if (total <= 14) return 3;
  return 4;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getStats(user) {
  if (!user) return {};
  let stats = user.stats;
  if (typeof stats === 'string') {
    try { stats = JSON.parse(stats); } catch { stats = {}; }
  }
  return stats && typeof stats === 'object' ? stats : {};
}

export function getGame(chat) {
  return games.get(chat) || null;
}

export function createGame(chat, hostId) {
  const game = {
    chat,
    hostId,
    phase: 'lobby',
    players: new Map(),
    votes: new Map(),
    joinTimer: null,
    discussionTimer: null,
    voteTimer: null,
    createdAt: Date.now()
  };
  game.players.set(hostId, { alive: true, role: null });
  playerGame.set(hostId, chat);
  games.set(chat, game);
  return game;
}

export function deleteGame(chat) {
  const game = games.get(chat);
  if (game) {
    clearTimeout(game.joinTimer);
    clearTimeout(game.discussionTimer);
    clearTimeout(game.voteTimer);
    for (const jid of game.players.keys()) {
      if (playerGame.get(jid) === chat) playerGame.delete(jid);
    }
  }
  games.delete(chat);
}

export function addPlayer(game, jid) {
  if (game.players.has(jid)) return false;
  if (game.players.size >= MAX_PLAYERS) return false;
  game.players.set(jid, { alive: true, role: null });
  playerGame.set(jid, game.chat);
  return true;
}

export function alivePlayers(game) {
  return [...game.players.entries()].filter(([, p]) => p.alive);
}

export function aliveInfiltrados(game) {
  return alivePlayers(game).filter(([, p]) => p.role === 'infiltrado');
}

export function aliveTripulantes(game) {
  return alivePlayers(game).filter(([, p]) => p.role === 'tripulante');
}

export function assignRoles(game) {
  const jids = [...game.players.keys()];
  const numInfiltrados = infiltradosCount(jids.length);
  const shuffled = shuffle(jids);
  const infiltradoIds = new Set(shuffled.slice(0, numInfiltrados));
  for (const jid of jids) {
    game.players.get(jid).role = infiltradoIds.has(jid) ? 'infiltrado' : 'tripulante';
  }
  game.numberedPlayers = jids;
}

export function playerByNumber(game, number) {
  if (!game.numberedPlayers) return null;
  const idx = Number(number) - 1;
  if (!Number.isInteger(idx) || idx < 0 || idx >= game.numberedPlayers.length) return null;
  return game.numberedPlayers[idx];
}

export function numberByPlayer(game, jid) {
  if (!game.numberedPlayers) return null;
  const idx = game.numberedPlayers.indexOf(jid);
  return idx === -1 ? null : idx + 1;
}

export function checkWinner(game) {
  const infiltrados = aliveInfiltrados(game).length;
  const tripulantes = aliveTripulantes(game).length;
  if (infiltrados === 0) return 'tripulantes';
  if (infiltrados >= tripulantes) return 'infiltrados';
  return null;
}

export function muteEliminado(chat, jid) {
  const user = db.getChatUser(chat, jid);
  const stats = getStats(user);
  stats.mute = true;
  stats.muteLimit = 0;
  stats.muteCount = 0;
  stats.muteSince = Date.now();
  db.setChatUser(chat, jid, 'stats', stats);
}

export function unmuteJugador(chat, jid) {
  const user = db.getChatUser(chat, jid);
  const stats = getStats(user);
  if (stats.mute !== true) return;
  stats.mute = false;
  stats.muteCount = 0;
  stats.muteSince = null;
  stats.lastMuteAction = 0;
  db.setChatUser(chat, jid, 'stats', stats);
}

export function repartirPremio(chat, game, winnerIds) {
  const premioTotal = REWARD_PER_PLAYER * game.players.size;
  const porCabeza = Math.floor(premioTotal / winnerIds.length);
  for (const jid of winnerIds) {
    const user = db.getChatUser(chat, jid);
    db.setChatUser(chat, jid, 'coins', (user.coins || 0) + porCabeza);
  }
  return { premioTotal, porCabeza };
}

export function getGameByPlayer(jid) {
  const chat = playerGame.get(jid);
  if (!chat) return null;
  return games.get(chat) || null;
}

export function pistaRandom() {
  return PISTAS[Math.floor(Math.random() * PISTAS.length)];
}
