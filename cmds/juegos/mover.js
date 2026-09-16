import { createCanvas } from '@napi-rs/canvas';

const C = {
  bg: '#0e0e1a', cardBg: '#1a1a2e', cardActive: '#252050',
  boardBg: '#161628', cellBg: '#0d0d22', border: '#7c4dff',
  x: '#00e5ff', o: '#7c4dff', text: '#ffffff', muted: '#555577',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.arcTo(x+w,y,x+w,y+r,r);
  ctx.lineTo(x+w,y+h-r); ctx.arcTo(x+w,y+h,x+w-r,y+h,r);
  ctx.lineTo(x+r,y+h); ctx.arcTo(x,y+h,x,y+h-r,r);
  ctx.lineTo(x,y+r); ctx.arcTo(x,y,x+r,y,r);
  ctx.closePath();
}

function buildImage(game, status) {
  const [W,H] = [620,800];
  const canvas = createCanvas(W,H);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = C.bg; ctx.fillRect(0,0,W,H);
  ctx.fillStyle = C.border; ctx.font='bold 17px sans-serif'; ctx.textAlign='center';
  ctx.fillText('3 EN LÍNEA', W/2, 52);
  ctx.fillStyle = C.text; ctx.font='bold 54px sans-serif';
  ctx.fillText(status, W/2, 118);

  const drawCard = (x, name, sym, color, active) => {
    ctx.fillStyle = active ? C.cardActive : C.cardBg;
    rr(ctx,x,148,220,82,16); ctx.fill();
    if (active) { ctx.strokeStyle=C.border; ctx.lineWidth=2.5; rr(ctx,x,148,220,82,16); ctx.stroke(); }
    ctx.fillStyle=C.text; ctx.font='bold 19px sans-serif'; ctx.textAlign='left';
    ctx.fillText(name.slice(0,11)+(name.length>11?'…':''), x+20, 182);
    ctx.fillStyle=color; ctx.font='bold 28px sans-serif';
    ctx.fillText(sym, x+20, 215);
  };

  drawCard(38,  game.p1Name, '×', C.x, game.turn===game.p1);
  ctx.fillStyle=C.muted; ctx.font='bold 17px sans-serif'; ctx.textAlign='center';
  ctx.fillText('VS', W/2, 196);
  drawCard(362, game.p2Name, '○', C.o, game.turn===game.p2);

  ctx.fillStyle=C.boardBg; rr(ctx,28,252,564,460,26); ctx.fill();
  ctx.strokeStyle=C.border; ctx.lineWidth=3; rr(ctx,28,252,564,460,26); ctx.stroke();

  const cs=158, gap=13, sx=46, sy=268;
  for (let i=0; i<9; i++) {
    const x2 = sx+(i%3)*(cs+gap), y2 = sy+Math.floor(i/3)*(cs+gap);
    ctx.fillStyle=C.cellBg; rr(ctx,x2,y2,cs,cs,18); ctx.fill();
    const cell=game.board[i];
    if (cell==='X') {
      ctx.strokeStyle=C.x; ctx.lineWidth=9; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x2+35,y2+35); ctx.lineTo(x2+cs-35,y2+cs-35);
      ctx.moveTo(x2+cs-35,y2+35); ctx.lineTo(x2+35,y2+cs-35); ctx.stroke();
    } else if (cell==='O') {
      ctx.strokeStyle=C.o; ctx.lineWidth=9;
      ctx.beginPath(); ctx.arc(x2+cs/2,y2+cs/2,48,0,Math.PI*2); ctx.stroke();
    }
  }

  ctx.fillStyle=C.muted; ctx.font='15px sans-serif';
  ctx.textAlign='left'; ctx.fillText('Hasumi Games',48,748);
  ctx.textAlign='right';
  ctx.fillText(status==='En curso'?'RESPONDE CON .m [1-9]':'PARTIDA FINALIZADA', W-48,748);

  return canvas.toBuffer('image/png');
}

function checkWin(board) {
  for (const [a,b,c] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])
    if (board[a] && board[a]===board[b] && board[a]===board[c]) return board[a];
  return null;
}

export const activeGames = global._gatoGames ?? (global._gatoGames = new Map());

export default {
  command: ['m','mover'],
  category: 'juegos',
  description: 'Hacer movimiento en gato. Uso: .m [1-9]',
  run: async ({ sock, msg }) => {
    const remoteJid = msg.chat;
    const senderRaw = msg.sender;
    const games = global._gatoGames;
    if (!games) return;
    const game = games.get(remoteJid);
    if (!game) return;
    if (game.turn !== senderRaw) return sock.sendMessage(remoteJid, { text: 'No es tu turno.' }, { quoted: msg });

    const text = msg.body || '';
    const pos = parseInt(text.split(' ')[1]) - 1;
    if (isNaN(pos) || pos < 0 || pos > 8) return sock.sendMessage(remoteJid, { text: 'Usa un número del 1 al 9.' }, { quoted: msg });
    if (game.board[pos] !== null) return sock.sendMessage(remoteJid, { text: 'Esa casilla ya está ocupada.' }, { quoted: msg });

    game.board[pos] = game.symbols[senderRaw];
    const winner = checkWin(game.board);
    const isDraw = !winner && game.board.every(c => c !== null);

    let status = 'En curso', caption = '';
    if (winner) {
      const wJid = winner === 'X' ? game.p1 : game.p2;
      const wName = winner === 'X' ? game.p1Name : game.p2Name;
      status = `Ganó ${wName.slice(0,12)}`;
      caption = `🏆 @${wJid.split('@')[0]} ganó la partida!`;
      games.delete(remoteJid);
    } else if (isDraw) {
      status = 'Empate'; caption = '🤝 ¡Empate!';
      games.delete(remoteJid);
    } else {
      game.turn = game.turn === game.p1 ? game.p2 : game.p1;
      caption = `Turno de @${game.turn.split('@')[0]} — usa *.m [1-9]*`;
    }

    const img = buildImage(game, status);
    await sock.sendMessage(remoteJid, { image: img, caption, mentions: [game.p1, game.p2] }, { quoted: msg });
  }
};
