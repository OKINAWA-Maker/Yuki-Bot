import db from '#db';

const MAX_VALID_AFK_MS = 7 * 24 * 60 * 60 * 1000;
const COINS_PER_MINUTE = 20;

const formatTiempo = (ms) => {
  const totalSeconds = Math.floor(ms / 1000);

  const horas = Math.floor(totalSeconds / 3600);
  const minutos = Math.floor((totalSeconds % 3600) / 60);
  const segundos = totalSeconds % 60;

  const partes = [];

  if (horas > 0) {
    partes.push(`${horas} ${horas === 1 ? 'hora' : 'horas'}`);
  }

  if (minutos > 0) {
    partes.push(`${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`);
  }

  if (segundos > 0 || partes.length === 0) {
    partes.push(`${segundos} ${segundos === 1 ? 'segundo' : 'segundos'}`);
  }

  return partes.join(' ');
};

const limpiarAFK = (chat, jid) => {
  db.setChatUser(chat, jid, 'afk', -1);
  db.setChatUser(chat, jid, 'afkReason', '');
};

const calcularRecompensa = (ms) => {
  const minutos = Math.floor(ms / 60000);
  return minutos * COINS_PER_MINUTE;
};

export async function before({ msg, sock }) {
  const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

  const chatData = db.getChat(msg.chat);
  const primaryBot = chatData.primaryBot;

  if (primaryBot && botJid !== primaryBot) {
    return;
  }

  const settings = db.getSettings(botJid);
  const currency = settings?.currency || 'coins';

  const user = db.getChatUser(msg.chat, msg.sender);

  // SALIR DEL AFK
  if (typeof user.afk === 'number' && user.afk > 0) {
    const ahora = Date.now();
    const tiempoMs = ahora - user.afk;

    const userData = db.getUser(msg.sender);
    const nombre = userData?.name || 'Usuario';
    const motivo = user.afkReason || 'sin especificar';

    // Evita recompensas absurdas por registros corruptos
    if (
      user.afk > ahora ||
      !Number.isFinite(tiempoMs) ||
      tiempoMs > MAX_VALID_AFK_MS
    ) {
      limpiarAFK(msg.chat, msg.sender);

      await sock.reply(
        msg.chat,
        `ꕥ *${nombre}* Dejaste de estar inactivo.\n` +
        `> ○ Motivo » *${motivo}*\n` +
        `> ○ Tiempo inactivo » *Registro inválido*\n` +
        `> ○ Recompensa » *0 ${currency}*`,
        msg
      );

      return true;
    }

    const tiempo = formatTiempo(tiempoMs);
    const coins = calcularRecompensa(tiempoMs);

    // SIN LÍMITE DE COINS
    if (coins > 0) {
      const saldoActual = Number(user.coins) || 0;
      const nuevoSaldo = saldoActual + coins;

      db.setChatUser(
        msg.chat,
        msg.sender,
        'coins',
        nuevoSaldo
      );
    }

    await sock.reply(
      msg.chat,
      `ꕥ *${nombre}* Dejaste de estar inactivo.\n` +
      `> ○ Motivo » *${motivo}*\n` +
      `> ○ Tiempo inactivo » *${tiempo}*\n` +
      `> ○ Recompensa » *${coins.toLocaleString()} ${currency}*`,
      msg
    );

    limpiarAFK(msg.chat, msg.sender);
  }

  // AVISAR SI ALGUIEN ESTÁ AFK
  const jids = [
    ...new Set([
      ...(msg.mentionedJid || []),
      ...(msg.quoted?.sender ? [msg.quoted.sender] : [])
    ].filter(
      jid =>
        jid &&
        jid.endsWith('@s.whatsapp.net') &&
        jid !== 'status@broadcast'
    ))
  ];

  for (const jid of jids) {
    const target = db.getChatUser(msg.chat, jid);

    if (
      !target ||
      typeof target.afk !== 'number' ||
      target.afk <= 0
    ) {
      continue;
    }

    const tiempoMs = Date.now() - target.afk;

    if (
      target.afk > Date.now() ||
      !Number.isFinite(tiempoMs) ||
      tiempoMs > MAX_VALID_AFK_MS
    ) {
      limpiarAFK(msg.chat, jid);
      continue;
    }

    const tiempo = formatTiempo(tiempoMs);
    const userData = db.getUser(jid);

    await sock.reply(
      msg.chat,
      `ꕥ El usuario *${userData?.name || 'Usuario'}* está AFK.\n` +
      `> ○ Motivo » *${target.afkReason || 'sin especificar'}*\n` +
      `> ○ Tiempo inactivo » *${tiempo}*`,
      msg
    );

    msg.isCommands = true;
  }

  return true;
}
