import {
  alivePlayers, aliveTripulantes, checkWinner,
  muteEliminado, unmuteJugador, repartirPremio, deleteGame,
  DISCUSSION_MS, VOTE_MS, MIN_PLAYERS, KILL_COOLDOWN_MS, pistaRandom, numberByPlayer
} from './infiltradoState.js';
import { generarCollageGanadores } from './infiltradoCollage.js';

export async function iniciarRonda(sock, game) {
  if (game.phase === 'lobby') {
    if (game.players.size < MIN_PLAYERS) {
      await sock.sendMessage(game.chat, {
        text: 'No se alcanzo el minimo de jugadores. Partida cancelada.'
      });
      deleteGame(game.chat);
      return;
    }

    const { assignRoles } = await import('./infiltradoState.js');
    assignRoles(game);

    const { default: db } = await import('#db');
    const listaTexto = game.numberedPlayers
      .map((jid, i) => {
        const nombre = db.getUser(jid)?.name || jid.split('@')[0];
        return `${i + 1}. ${nombre}`;
      })
      .join('\n');

    for (const [jid, data] of game.players) {
      const otros = [...game.players.entries()]
        .filter(([id, p]) => p.role === 'infiltrado' && id !== jid)
        .map(([id]) => id.split('@')[0]);

      const numeroPropio = numberByPlayer(game, jid);

      const texto = data.role === 'infiltrado'
        ? `Partida de Infiltrado.\nEres INFILTRADO (numero ${numeroPropio}).\n${otros.length ? 'Otros infiltrados: ' + otros.join(', ') : 'Eres el unico infiltrado.'}\nNadie mas conoce tu rol. Finge ser tripulante durante la discusion.\n\nLista de jugadores:\n${listaTexto}\n\nPara eliminar a alguien escribeme aqui .kill numero\nEjemplo: .kill 3`
        : `Partida de Infiltrado.\nEres TRIPULANTE (numero ${numeroPropio}).\nDebes descubrir quien es el infiltrado durante la discusion y votar por esa persona.\n\nLista de jugadores:\n${listaTexto}`;

      try {
        await sock.sendMessage(jid, { text: texto });
      } catch (e) {
        console.error('[infiltrado] no se pudo enviar DM a', jid, e);
        await sock.sendMessage(game.chat, {
          text: `No se pudo enviar el rol en privado a @${jid.split('@')[0]}. Debe escribirle al bot en privado al menos una vez.`,
          mentions: [jid]
        });
      }
    }

    await sock.sendMessage(game.chat, {
      text: `Roles asignados. Jugadores: ${game.players.size}. Comienza la discusion.`
    });
  }

  iniciarDiscusion(sock, game);
}

export function iniciarDiscusion(sock, game) {
  game.phase = 'discussion';
  game.votes = new Map();
  sock.sendMessage(game.chat, {
    text: `Fase de discusion. Tienen ${Math.floor(DISCUSSION_MS / 1000)} segundos antes de que se abra la votacion.`
  });
  game.discussionTimer = setTimeout(() => iniciarVotacion(sock, game), DISCUSSION_MS);
}

export function iniciarVotacion(sock, game) {
  game.phase = 'voting';
  game.votes = new Map();
  const vivos = alivePlayers(game).map(([jid]) => jid);
  sock.sendMessage(game.chat, {
    text: `Votacion abierta. Usa .votar @usuario o .votar skip.\nJugadores vivos: ${vivos.map(j => '@' + j.split('@')[0]).join(', ')}`,
    mentions: vivos
  });
  game.voteTimer = setTimeout(() => resolverVotos(sock, game), VOTE_MS);
}

export async function resolverVotos(sock, game) {
  if (game.phase !== 'voting') return;
  clearTimeout(game.voteTimer);

  const conteo = new Map();
  for (const target of game.votes.values()) {
    conteo.set(target, (conteo.get(target) || 0) + 1);
  }

  let max = 0;
  let empatados = [];
  for (const [target, count] of conteo) {
    if (count > max) { max = count; empatados = [target]; }
    else if (count === max) { empatados.push(target); }
  }

  const hayGanadorClaro = max > 0 && empatados.length === 1 && empatados[0] !== 'skip';

  if (!hayGanadorClaro) {
    await sock.sendMessage(game.chat, { text: 'Nadie fue expulsado en esta ronda.' });
  } else {
    const expulsado = empatados[0];
    const data = game.players.get(expulsado);
    data.alive = false;
    muteEliminado(game.chat, expulsado);
    await sock.sendMessage(game.chat, {
      text: `@${expulsado.split('@')[0]} fue expulsado por votacion.\nEra ${data.role === 'infiltrado' ? 'INFILTRADO' : 'TRIPULANTE'}.`,
      mentions: [expulsado]
    });
  }

  const ganador = checkWinner(game);
  if (ganador) {
    await finalizarPartida(sock, game, ganador);
  } else {
    iniciarDiscusion(sock, game);
  }
}

export async function finalizarPartida(sock, game, ganador) {
  game.phase = 'ended';
  const rolGanador = ganador === 'tripulantes' ? 'tripulante' : 'infiltrado';
  const winnerIds = [...game.players.entries()]
    .filter(([, p]) => p.role === rolGanador)
    .map(([jid]) => jid);

  for (const jid of game.players.keys()) {
    unmuteJugador(game.chat, jid);
  }

  const { premioTotal, porCabeza } = repartirPremio(game.chat, game, winnerIds);

  const caption = `Partida terminada. Ganaron los ${ganador === 'tripulantes' ? 'TRIPULANTES' : 'INFILTRADOS'}.\n` +
    `Premio total: ${premioTotal.toLocaleString()}\n` +
    `Cada ganador recibe: ${porCabeza.toLocaleString()}\n` +
    `Ganadores: ${winnerIds.map(j => '@' + j.split('@')[0]).join(', ')}`;

  try {
    const buffer = await generarCollageGanadores(sock, winnerIds, ganador);
    await sock.sendMessage(game.chat, {
      image: buffer,
      caption,
      mentions: winnerIds
    });
  } catch (e) {
    console.error('[infiltrado] fallo al generar collage:', e);
    await sock.sendMessage(game.chat, { text: caption, mentions: winnerIds });
  }

  deleteGame(game.chat);
}

export async function procesarKill(sock, game, killerJid, victimJid) {
  if (game.phase !== 'discussion') {
    return { ok: false, reason: 'No se puede matar en este momento.' };
  }

  const killer = game.players.get(killerJid);
  if (!killer || !killer.alive || killer.role !== 'infiltrado') {
    return { ok: false, reason: 'No eres un infiltrado vivo en esta partida.' };
  }

  const victim = game.players.get(victimJid);
  if (!victim || !victim.alive) {
    return { ok: false, reason: 'Ese jugador no esta vivo en esta partida.' };
  }

  if (victimJid === killerJid) {
    return { ok: false, reason: 'No puedes eliminarte a ti mismo.' };
  }

  const now = Date.now();
  if (game.lastKillAt && now - game.lastKillAt < KILL_COOLDOWN_MS) {
    const restante = Math.ceil((KILL_COOLDOWN_MS - (now - game.lastKillAt)) / 1000);
    return { ok: false, reason: `Debes esperar ${restante} segundos antes de volver a eliminar.` };
  }

  game.lastKillAt = now;
  victim.alive = false;
  muteEliminado(game.chat, victimJid);

  clearTimeout(game.discussionTimer);
  clearTimeout(game.voteTimer);

  await sock.sendMessage(game.chat, {
    text: `Se encontro un cuerpo.\n` +
      `@${victimJid.split('@')[0]} fue encontrado ${pistaRandom()}.\n` +
      `Se reinicia la discusion.`,
    mentions: [victimJid]
  });

  const ganador = checkWinner(game);
  if (ganador) {
    await finalizarPartida(sock, game, ganador);
    return { ok: true, ended: true };
  }

  iniciarDiscusion(sock, game);
  return { ok: true, ended: false };
}
