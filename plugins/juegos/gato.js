import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import path from 'path';
import { fileURLToPath } from 'url';

// Registramos las fuentes descargadas en fonts/ (raíz del proyecto).
// Sin esto, @napi-rs/canvas en Termux no tiene ninguna fuente de sistema
// y las letras simplemente no se dibujan (solo números/símbolos básicos).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fontsDir = path.join(__dirname, '../../fonts');
GlobalFonts.registerFromPath(path.join(fontsDir, 'Roboto-Regular.ttf'), 'Roboto');
GlobalFonts.registerFromPath(path.join(fontsDir, 'Roboto-Bold.ttf'), 'RobotoBold');

// 🔧 FIX: usamos globalThis en vez de una variable de módulo.
// Si tu loader reimporta este archivo en cada mensaje (hot-reload),
// una "const activeGames = new Map()" normal se reinicia vacía cada vez.
// globalThis persiste sin importar cuántas veces se reimporte el módulo.
if (!globalThis.__gatoActiveGames) globalThis.__gatoActiveGames = new Map();
const activeGames = globalThis.__gatoActiveGames;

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

  ctx.fillStyle = C.border; ctx.font='17px RobotoBold'; ctx.textAlign='center';
  ctx.fillText('3 EN LÍNEA', W/2, 52);
  ctx.fillStyle = C.text; ctx.font='54px RobotoBold';
  ctx.fillText(status, W/2, 118);

  const drawCard = (x, jid, name, sym, color, active) => {
    ctx.fillStyle = active ? C.cardActive : C.cardBg;
    rr(ctx,x,148,220,82,16); ctx.fill();
    if (active) { ctx.strokeStyle=C.border; ctx.lineWidth=2.5; rr(ctx,x,148,220,82,16); ctx.stroke(); }
    ctx.fillStyle=C.text; ctx.font='19px RobotoBold'; ctx.textAlign='left';
    ctx.fillText(name.slice(0,11)+(name.length>11?'…':''), x+20, 182);
    ctx.fillStyle=color; ctx.font='28px RobotoBold';
    ctx.fillText(sym, x+20, 215);
  };

  drawCard(38,  game.p1, game.p1Name, '×', C.x, game.turn===game.p1);
  ctx.fillStyle=C.muted; ctx.font='17px RobotoBold'; ctx.textAlign='center';
  ctx.fillText('VS', W/2, 196);
  drawCard(362, game.p2, game.p2Name, '○', C.o, game.turn===game.p2);

  ctx.fillStyle=C.boardBg; rr(ctx,28,252,564,460,26); ctx.fill();
  ctx.strokeStyle=C.border; ctx.lineWidth=3; rr(ctx,28,252,564,460,26); ctx.stroke();

  const cs=158, gap=13, sx=46, sy=268;
  for (let i=0; i<9; i++) {
    const x = sx+(i%3)*(cs+gap), y = sy+Math.floor(i/3)*(cs+gap);
    ctx.fillStyle=C.cellBg; rr(ctx,x,y,cs,cs,18); ctx.fill();
    const cell=game.board[i];
    if (cell==='X') {
      ctx.strokeStyle=C.x; ctx.lineWidth=9; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x+35,y+35); ctx.lineTo(x+cs-35,y+cs-35);
      ctx.moveTo(x+cs-35,y+35); ctx.lineTo(x+35,y+cs-35); ctx.stroke();
    } else if (cell==='O') {
      ctx.strokeStyle=C.o; ctx.lineWidth=9;
      ctx.beginPath(); ctx.arc(x+cs/2,y+cs/2,48,0,Math.PI*2); ctx.stroke();
    }
  }

  ctx.fillStyle=C.muted; ctx.font='15px Roboto';
  ctx.textAlign='left'; ctx.fillText('ZEV GAMES',48,748);
  ctx.textAlign='right';
  ctx.fillText(status==='En curso'?'RESPONDE CON .m [1-9]':'PARTIDA FINALIZADA', W-48,748);

  return canvas.toBuffer('image/png');
}

function checkWin(board) {
  for (const [a,b,c] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])
    if (board[a] && board[a]===board[b] && board[a]===board[c]) return board[a];
  return null;
}

export default [
  {
    command: ['gato','tictactoe','tresenraya'],
    description: 'Inicia Tres en Raya. Uso: .gato @jugador',
    async execute({ sock, msg, remoteJid, senderRaw, getTarget, reply }) {
      if (!remoteJid.endsWith('@g.us')) return reply('Solo disponible en grupos.');
      if (activeGames.has(remoteJid)) return reply('Ya hay una partida activa. Usa .cancelargato para terminarla.');
      const target = await getTarget?.();
      if (!target) return reply('Menciona a alguien.\nEj: .gato @usuario');
      if (target===senderRaw) return reply('No puedes jugar contigo mismo.');

      // Nunca mostramos el número/JID crudo: con LID puede no ser el número real
      // del contacto, así que si no hay nombre guardado usamos un genérico.
      let p1Name='Jugador 1', p2Name='Jugador 2';
      try {
        const meta=await sock.groupMetadata(remoteJid);
        for (const p of meta.participants) {
          const jid=p.jid||p.id;
          const lid=p.lid;
          if ((jid===senderRaw || lid===senderRaw) && p.notify) p1Name=p.notify;
          if ((jid===target || lid===target) && p.notify) p2Name=p.notify;
        }
      } catch {}

      const game={ board:Array(9).fill(null), p1:senderRaw, p1Name, p2:target, p2Name,
        turn:senderRaw, symbols:{[senderRaw]:'X',[target]:'O'} };
      activeGames.set(remoteJid, game);

      const img=buildImage(game,'En curso');
      await sock.sendMessage(remoteJid, {
        image:img,
        caption:`@${senderRaw.split('@')[0]} (×) vs @${target.split('@')[0]} (○)\n\nTurno de @${senderRaw.split('@')[0]}\nUsa *.m [1-9]* para mover`,
        mentions:[senderRaw,target]
      },{ quoted:msg });
    }
  },
  {
    command: ['m','mover','jugar'],
    description: 'Hacer movimiento. Uso: .m [1-9]',
    async execute({ sock, msg, remoteJid, senderRaw, args, reply }) {
      const game=activeGames.get(remoteJid);
      if (!game) return reply('No hay partida activa en este grupo.');
      if (game.turn!==senderRaw) return reply('No es tu turno.');
      const pos=parseInt(args?.[0])-1;
      if (isNaN(pos)||pos<0||pos>8) return reply('Usa un número del 1 al 9.');
      if (game.board[pos]!==null) return reply('Esa casilla ya está ocupada.');

      game.board[pos]=game.symbols[senderRaw];
      const winner=checkWin(game.board);
      const isDraw=!winner&&game.board.every(c=>c!==null);

      let status='En curso', caption='';
      if (winner) {
        const wJid=winner==='X'?game.p1:game.p2;
        const wName=winner==='X'?game.p1Name:game.p2Name;
        status=`Ganó ${wName.slice(0,12)}`;
        caption=`🏆 @${wJid.split('@')[0]} ganó la partida!`;
        activeGames.delete(remoteJid);
      } else if (isDraw) {
        status='Empate'; caption='🤝 ¡Empate! Usa .gato @usuario para jugar de nuevo';
        activeGames.delete(remoteJid);
      } else {
        game.turn=game.turn===game.p1?game.p2:game.p1;
        caption=`Turno de @${game.turn.split('@')[0]} — usa *.m [1-9]*`;
      }

      const img=buildImage(game,status);
      await sock.sendMessage(remoteJid,{ image:img, caption, mentions:[game.p1,game.p2] },{ quoted:msg });
    }
  },
  {
    command: ['cancelargato'],
    description: 'Cancela la partida activa',
    async execute({ remoteJid, senderRaw, isAdmin, reply }) {
      const game=activeGames.get(remoteJid);
      if (!game) return reply('No hay partida activa.');
      if (game.p1!==senderRaw&&game.p2!==senderRaw&&!isAdmin)
        return reply('Solo los jugadores o admins pueden cancelar.');
      activeGames.delete(remoteJid);
      reply('Partida cancelada.');
    }
  }
];

