import fetch from 'node-fetch';
import db from '#db';

const symbols = ['(⁠◠⁠‿⁠◕⁠)', '˃͈◡˂͈', '૮(˶ᵔᵕᵔ˶)ა', '(づ｡◕‿‿◕｡)づ', '(✿◡‿◡)', '(꒪⌓꒪)', '(✿✪‿✪｡)', '(*≧ω≦)', '(✧ω◕)', '˃ 𖥦 ˂', '(⌒‿⌒)', '(¬‿¬)', '(✧ω✧)', '✿(◕ ‿◕)✿', 'ʕ•́ᴥ•̀ʔっ', '(ㅇㅅㅇ❀)', '(∩︵∩)', '(✪ω✪)', '(✯◕‿◕✯)', '(•̀ᴗ•́)و ̑̑'];
function getRandomSymbol() { return symbols[Math.floor(Math.random() * symbols.length)]; }

const captions = {
  peek: (from, to) => from === to ? 'está espiando detrás de una puerta por diversión.' : 'está espiando a',
  comfort: (from, to) => from === to ? 'se está consolando a sí mismo.' : 'está consolando a',
  thinkhard: (from, to) => from === to ? 'se quedó pensando muy intensamente.' : 'está pensando profundamente en',
  curious: (from, to) => from === to ? 'se muestra curioso por todo.' : 'está curioso por lo que hace',
  sniff: (from, to) => from === to ? 'se olfatea como si buscara algo raro.' : 'está olfateando a',
  stare: (from, to) => from === to ? 'se queda mirando al techo sin razón.' : 'se queda mirando fijamente a',
  trip: (from, to) => from === to ? 'se tropezó consigo mismo, otra vez.' : 'tropezó accidentalmente con',
  blowkiss: (from, to) => from === to ? 'se manda un beso al espejo.' : 'le lanzó un beso a',
  snuggle: (from, to) => from === to ? 'se acurruca con una almohada suave.' : 'se acurruca dulcemente con',
  sleep: (from, to) => from === to ? 'está durmiendo plácidamente.' : 'está durmiendo con',
  cold: (from, to) => from === to ? 'tiene mucho frío.' : 'se congela por el frío de',
  sing: (from, to) => from === to ? 'está cantando.' : 'le está cantando a',
  tickle: (from, to) => from === to ? 'se está haciendo cosquillas.' : 'le está haciendo cosquillas a',
  scream: (from, to) => from === to ? 'está gritando al viento.' : 'le está gritando a',
  push: (from, to) => from === to ? 'se empujó a sí mismo.' : 'empujó a',
  nope: (from, to) => from === to ? 'expresa claramente su desacuerdo.' : 'dice "¡No!" a',
  jump: (from, to) => from === to ? 'salta de felicidad.' : 'salta feliz con',
  heat: (from, to) => from === to ? 'siente mucho calor.' : 'tiene calor por',
  gaming: (from, to) => from === to ? 'está jugando solo.' : 'está jugando con',
  draw: (from, to) => from === to ? 'hace un lindo dibujo.' : 'dibuja inspirado en',
  call: (from, to) => from === to ? 'marca su propio número esperando respuesta.' : 'llamó al número de',
  seduce: (from, to) => from === to ? 'lanzó una mirada seductora al vacío.' : 'está intentando seducir a',
  shy: (from, to, genero) => from === to ? 'se sonrojó tímidamente y desvió la mirada.' : `se siente demasiado ${genero === 'Hombre' ? 'tímido' : genero === 'Mujer' ? 'tímida' : 'tímide'} para mirar a`,
  slap: (from, to, genero) => from === to ? `se dio una bofetada a sí ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'}.` : 'le dio una bofetada a',
  angry: (from, to, genero) => from === to ? `está muy ${genero === 'Hombre' ? 'enojado' : genero === 'Mujer' ? 'enojada' : 'enojadx'}.` : `está super ${genero === 'Hombre' ? 'enojado' : genero === 'Mujer' ? 'enojada' : 'enojadx'} con`,
  bored: (from, to, genero) => from === to ? `está muy ${genero === 'Hombre' ? 'aburrido' : genero === 'Mujer' ? 'aburrida' : 'aburridx'}.` : `está ${genero === 'Hombre' ? 'aburrido' : genero === 'Mujer' ? 'aburrida' : 'aburridx'} de`,
  bite: (from, to, genero) => from === to ? `se mordió ${genero === 'Hombre' ? 'solito' : genero === 'Mujer' ? 'solita' : 'solitx'}.` : 'mordió a',
  bleh: (from, to) => from === to ? 'se sacó la lengua frente al espejo.' : 'le está haciendo muecas con la lengua a',
  bonk: (from, to, genero) => from === to ? `se dio un bonk a sí ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'}.` : 'le dio un golpe a',
  blush: (from, to) => from === to ? 'se sonrojó.' : 'se sonrojó por',
  impregnate:(from, to) => from === to ? 'se embarazó.' : 'embarazó a',
  bully: (from, to, genero) => from === to ? `se hace bullying ${genero === 'Hombre' ? 'el mismo' : genero === 'Mujer' ? 'ella misma' : 'el/ella mismx'}… alguien ${genero === 'Hombre' ? 'que lo abrace' : genero === 'Mujer' ? 'que la abrace' : 'que lx ayude'}.` : 'le está haciendo bullying a',
  cry: (from, to) => from === to ? 'está llorando.' : 'está llorando por',
  happy: (from, to) => from === to ? 'está feliz.' : 'está feliz con',
  coffee: (from, to) => from === to ? 'está tomando café.' : 'está tomando café con',
  clap: (from, to) => from === to ? 'está aplaudiendo por algo.' : 'está aplaudiendo por',
  cringe: (from, to) => from === to ? 'siente cringe.' : 'siente cringe por',
  dance: (from, to) => from === to ? 'está bailando.' : 'está bailando con',
  cuddle: (from, to, genero) => from === to ? `se acurrucó ${genero === 'Hombre' ? 'solo' : genero === 'Mujer' ? 'sola' : 'solx'}.` : 'se acurrucó con',
  drunk: (from, to, genero) => from === to ? `está demasiado ${genero === 'Hombre' ? 'borracho' : genero === 'Mujer' ? 'borracha' : 'borrachx'}.` : `está ${genero === 'Hombre' ? 'borracho' : genero === 'Mujer' ? 'borracha' : 'borrachx'} con`,
  dramatic: (from, to) => from === to ? 'está haciendo un drama exagerado.' : 'le está haciendo un drama a',
  handhold: (from, to, genero) => from === to ? `se dio la mano consigo ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'}.` : 'le agarró la mano a',
  eat: (from, to) => from === to ? 'está comiendo algo delicioso.' : 'está comiendo con',
  highfive: (from, to) => from === to ? 'se chocó los cinco frente al espejo.' : 'chocó los 5 con',
  hug: (from, to, genero) => from === to ? `se abrazó a sí ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'}.` : 'le dio un abrazo a',
  kill: (from, to) => from === to ? 'se autoeliminó en modo dramático.' : 'asesinó a',
  kiss: (from, to) => from === to ? 'se mandó un beso al aire.' : 'le dio un beso a',
  kisscheek: (from, to) => from === to ? 'se besó en la mejilla usando un espejo.' : 'le dio un beso en la mejilla a',
  lick: (from, to) => from === to ? 'se lamió por curiosidad.' : 'lamió a',
  laugh: (from, to) => from === to ? 'se está riendo de algo.' : 'se está burlando de',
  pat: (from, to) => from === to ? 'se acarició la cabeza con ternura.' : 'le dio una caricia a',
  love: (from, to, genero) => from === to ? `se quiere mucho a sí ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'}.` : 'siente atracción por',
  pout: (from, to, genero) => from === to ? `está haciendo pucheros ${genero === 'Hombre' ? 'solo' : genero === 'Mujer' ? 'sola' : 'solx'}.` : 'está haciendo pucheros con',
  punch: (from, to) => from === to ? 'lanzó un puñetazo al aire.' : 'le dio un puñetazo a',
  run: (from, to) => from === to ? 'está corriendo por su vida.' : 'está corriendo con',
  scared: (from, to, genero) => from === to ? `está ${genero === 'Hombre' ? 'asustado' : genero === 'Mujer' ? 'asustada' : 'asustxd'} por algo.` : `está ${genero === 'Hombre' ? 'asustado' : genero === 'Mujer' ? 'asustada' : 'asustxd'} por`,
  sad: (from, to) => from === to ? 'está triste.' : 'está expresando su tristeza a',
  smoke: (from, to) => from === to ? 'está fumando tranquilamente.' : 'está fumando con',
  smile: (from, to) => from === to ? 'está sonriendo.' : 'le sonrió a',
  spit: (from, to, genero) => from === to ? `se escupió a sí ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'} por accidente.` : 'le escupió a',
  smug: (from, to) => from === to ? 'está presumiendo mucho últimamente.' : 'está presumiendo a',
  think: (from, to) => from === to ? 'está pensando profundamente.' : 'no puede dejar de pensar en',
  step: (from, to, genero) => from === to ? `se pisó a sí ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'} por accidente.` : 'está pisando a',
  wave: (from, to, genero) => from === to ? `se saludó a sí ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'} en el espejo.` : 'está saludando a',
  walk: (from, to) => from === to ? 'salió a caminar en soledad.' : 'decidió dar un paseo con',
  wink: (from, to, genero) => from === to ? `se guiñó a sí ${genero === 'Hombre' ? 'mismo' : genero === 'Mujer' ? 'misma' : 'mismx'} en el espejo.` : 'le guiñó a',
};

const alias = {
  angry: ['angry','enojado','enojada'],
  bleh: ['bleh','meh'],
  bored: ['bored','aburrido','aburrida'],
  clap: ['clap','aplaudir'],
  coffee: ['coffee','cafe'],
  dramatic: ['dramatic','drama'],
  drunk: ['drunk','ebria','ebrio'],
  cold: ['cold'],
  impregnate:['impregnate','preg','preñar','embarazar'],
  kisscheek: ['kisscheek','beso','besar'],
  laugh: ['laugh','reír'],
  love: ['love','amor'],
  pout: ['pout','mueca'],
  punch: ['punch','golpear'],
  run: ['run','correr'],
  sad: ['sad','triste'],
  scared: ['scared','asustado','asustada'],
  seduce: ['seduce','seducir'],
  shy: ['shy','timido','timida'],
  sleep: ['sleep','dormir'],
  smoke: ['smoke','fumar'],
  spit: ['spit','escupir'],
  step: ['step','pisar'],
  think: ['think','pensar'],
  walk: ['walk','caminar'],
  hug: ['hug','abrazar'],
  kill: ['kill','matar'],
  eat: ['eat','nom','comer'],
  kiss: ['kiss','muak','besar'],
  wink: ['wink','guiñar'],
  pat: ['pat','acariciar'],
  happy: ['happy','feliz'],
  bully: ['bully','molestar'],
  bite: ['bite','morder'],
  blush: ['blush','sonrojarse'],
  wave: ['wave','saludar'],
  smug: ['smug','presumir'],
  smile: ['smile','sonreir'],
  highfive: ['highfive','chocar'],
  handhold: ['handhold','tomar'],
  cringe: ['cringe','avergonzarse','asco'],
  bonk: ['bonk','golpe'],
  cry: ['cry','llorar'],
  lick: ['lick','lamer'],
  slap: ['slap','bofetada'],
  dance: ['dance','bailar'],
  cuddle: ['cuddle','acurrucar'],
  sing: ['sing','cantar'],
  tickle: ['tickle','cosquillas'],
  scream: ['scream','gritar'],
  push: ['push','empujar'],
  nope: ['nope','nop'],
  jump: ['jump','saltar'],
  heat: ['heat','calor'],
  gaming: ['gaming','jugar'],
  draw: ['draw','dibujar'],
  call: ['call','llamar'],
  snuggle: ['snuggle','acurrucarse'],
  blowkiss: ['blowkiss','besito'],
  trip: ['trip','tropezar'],
  stare: ['stare','mirar'],
  sniff: ['sniff','oler'],
  curious: ['curious','curioso','curiosa'],
  thinkhard: ['thinkhard','pensar'],
  comfort: ['comfort','consolar'],
  peek: ['peek','mirar'],
};

export default {
  command: ['angry','enojado','enojada','bleh','meh','bored','aburrido','aburrida','clap','aplaudir','coffee','cafe','dramatic','drama','drunk','ebria','ebrio','cold','impregnate','preg','preñar','embarazar','kisscheek','beso','besar','laugh','reír','love','amor','pout','mueca','punch','golpear','run','correr','sad','triste','scared','asustado','asustada','seduce','seducir','shy','timido','timida','sleep','dormir','smoke','fumar','spit','escupir','step','pisar','think','pensar','walk','caminar','hug','abrazar','kill','matar','eat','nom','comer','kiss','muak','besar','wink','guiñar','pat','acariciar','happy','feliz','bully','molestar','bite','morder','blush','sonrojarse','wave','saludar','smug','presumir','smile','sonreir','highfive','chocar','handhold','tomar','cringe','avergonzarse','asco','bonk','golpe','cry','llorar','lick','lamer','slap','bofetada','dance','bailar','cuddle','acurrucar','sing','cantar','tickle','cosquillas','scream','gritar','push','empujar','nope','nop','jump','saltar','heat','calor','gaming','jugar','draw','dibujar','call','llamar','snuggle','acurrucarse','blowkiss','besito','trip','tropezar','stare','mirar','sniff','oler','curious','curioso','curiosa','thinkhard','pensar','comfort','consolar','peek','mirar'],
  category: 'anime',
  description: 'Comandos de reacciones de anime.',
  run: async ({ msg, sock, usedPrefix, command }) => {
    const currentCommand = Object.keys(alias).find(key => alias[key].includes(command)) || command;
    if (!captions[currentCommand]) return;
    const who = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    const fromName = db.getUser(msg.sender)?.name || '@' + msg.sender.split('@')[0];
    const toName = db.getUser(who)?.name || '@' + who.split('@')[0];
    const genero = db.getUser(msg.sender)?.genre || 'Oculto';
    const captionText = captions[currentCommand](fromName, toName, genero);
    const caption = who !== msg.sender ? `\`${fromName}.\` ${captionText} \`${toName}.\` ${getRandomSymbol()}.` : `\`${fromName}\` ${captionText} ${getRandomSymbol()}.`;
    try {
      const response = await fetch(`${global.APIs.yuki.url}/sfw/interaction?inter=${currentCommand}&key=${global.APIs.yuki.key}`);
      const json = await response.json();
      const result = json?.result || json?.url || json?.data;
      if (!result) throw new Error('Sin resultado de la API.');
      await enviarVideo(sock, msg, result, caption, [who, msg.sender], async () => {
        const r = await fetch(`${global.APIs.yuki.url}/sfw/interaction?inter=${currentCommand}&key=${global.APIs.yuki.key}`);
        const j = await r.json();
        return j?.result || j?.url || j?.data;
      });
    } catch (e) {
      await msg.reply(`> An unexpected error occurred while executing command *${usedPrefix + command}*. Please try again or contact support if the issue persists.\n> [Error: *${e.message}*]`);
    }
  },
};

const DESC = {
  angry: 'Estar enojado', bath: 'Bañarse', bite: 'Morder', bleh: 'Sacar la lengua', blowkiss: 'Lanzar un beso',
  blush: 'Sonrojarse', bonk: 'Golpear', bored: 'Estar aburrido', bully: 'Hacer bullying', call: 'Llamar a alguien',
  clap: 'Aplaudir', coffee: 'Tomar café', cold: 'Sentir mucho frío', comfort: 'Consolar a alguien', cringe: 'Sentir cringe',
  cry: 'Llorar', cuddle: 'Acurrucarse', curious: 'Sentir curiosidad', dance: 'Bailar', dramatic: 'Hacer un drama',
  draw: 'Hacer un dibujo', drunk: 'Estar borracho', eat: 'Comer', gaming: 'Jugar videojuegos', handhold: 'Tomar de la mano',
  happy: 'Saltos de felicidad', heat: 'Sentir calor', highfive: 'Chocar los cinco', hug: 'Dar un abrazo', impregnate: 'Embarazar',
  jump: 'Saltar de felicidad', kill: 'Asesinar', kiss: 'Dar un beso', kisscheek: 'Besar en la mejilla', laugh: 'Reírse',
  lick: 'Lamer', love: 'Sentir atracción', nope: 'Expresar desacuerdo', pat: 'Dar una caricia', peek: 'Espiar a alguien',
  pout: 'Hacer pucheros', punch: 'Dar un puñetazo', push: 'Empujar a alguien', run: 'Correr', sad: 'Sentir tristeza',
  scared: 'Estar asustado', scream: 'Gritar fuerte', seduce: 'Seducir', shy: 'Sentir timidez', sing: 'Cantarle a alguien',
  slap: 'Dar una bofetada', sleep: 'Dormir', smile: 'Sonreír', smoke: 'Fumar', smug: 'Presumir', sniff: 'Olfatear a alguien',
  snuggle: 'Acurrucarse con alguien', spit: 'Escupir', stare: 'Mirar fijamente', step: 'Pisar', think: 'Pensar',
  thinkhard: 'Pensar intensamente', tickle: 'Hacer cosquillas', trip: 'Tropezar accidentalmente', walk: 'Caminar',
  wave: 'Saludar', wink: 'Guiñar'
};

export const menuEntries = Object.keys(captions).map((k) => ({
  command: (alias[k] || [k]).slice(0, 3),
  description: DESC[k] || 'Reacción de anime',
  usage: '<mention>',
}));

async function enviarVideo(sock, msg, firstUrl, caption, mentions, nuevaUrl) {
  let url = firstUrl;
  let lastError;
  for (let i = 0; i < 4; i++) {
    try {
      return await sock.sendMessage(msg.chat, { video: { url }, gifPlayback: true, caption, mentions }, { quoted: msg });
    } catch (e) {
      lastError = e;
      try { url = (await nuevaUrl()) || url; } catch {}
    }
  }
  throw lastError;
}
