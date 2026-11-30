const REPORTES_MALANDREO = [
  "se busca activamente por andar vendiendo repuestos de Corsa que no sirven y pastillas de freno usadas como si fueran de agencia.",
  "fue avistado saltándose la cerca de los chinos en el centro a las 3:00 a.m. cargando un pipote de mantequilla lleno de cables de alta tensión.",
  "está fichado por andar alterando los contadores de luz con un imán de cornetas viejo y un clip.",
  "lo detuvieron temporalmente en una esquina oscura intentando cambiar un Blu Studio por tres empanadas frías y una malta mediecita.",
  "fue capturado en cámara lenta montado en una moto sin escape, haciendo caballito y gritando groserías en plena avenida.",
  "anda azotes de barrio: lo pillaron intentando empeñar un cooler viejo lleno de hielo sintético y un ventilador sin rejilla.",
  "figura en los registros policiales por estafar vendiendo perfume 'Hugo Boss' pirata que huele a insecticida y dura dos minutos.",
  "fue reportado por armar tremendo escándalo a las 4 de la mañana discutiendo con un perro callejero porque supuestamente lo miró feo."
];

function ejecutarMalandreo(nombreUsuario) {
  const reporteAleatorio = REPORTES_MALANDREO[Math.floor(Math.random() * REPORTES_MALANDREO.length)];

  return `🚨 *BOLETÍN OFICIAL DE LA CALLE* 🚨\n\n` +
    `Atención mi gente: Se le informa a la comunidad que el ciudadano *${nombreUsuario}* ` +
    `${reporteAleatorio}\n\n` +
    `⚠️ _Se le pide a los vecinos trancar los portones y esconder los cornetas._`;
}

export default {
  command: ['malandreo'],
  category: 'fun',
  description: 'Genera un boletín policial falso y absurdo sobre alguien.',

  run: async ({ msg, sock }) => {
    const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    const targetInfo = await sock.getContact?.(targetId).catch(() => null);
    const nombreUsuario =
      targetInfo?.notify ||
      targetInfo?.name ||
      (targetId === msg.sender ? (msg.pushName || targetId.split('@')[0]) : targetId.split('@')[0]);

    const mensaje = ejecutarMalandreo(nombreUsuario);

    await sock.sendMessage(
      msg.chat,
      { text: mensaje, mentions: targetId ? [targetId] : [] },
      { quoted: msg }
    );
  }
};
