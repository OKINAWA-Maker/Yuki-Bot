const CASOS_TAXIDERMIA = [
  "fue encontrado descuidado en una esquina. Los expertos recomiendan rellenarlo con periódico viejo, espuma de colchón y montarlo en la sala apuntando hacia la puerta para espantar visitas.",
  "presenta un nivel de desgaste tan avanzado que la mejor opción de taxidermia es secarlo al sol, aplicarle una capa gruesa de esmalte sintético transparente y usarlo como perchero en el porche.",
  "fue catalogado por los taxidermistas locales como un espécimen inrecuperable; sin embargo, sugieren extraerle el esqueleto para armar una estructura de antena parabólica artesanal.",
  "tiene la postura perfecta para ser disecado con una lata de refresco caliente en la mano y montado permanentemente en una silla rimax en la acera.",
  "según el gremio de taxidermistas, su piel ya está tan curtida por el sol y la mala vida que se puede reciclar directamente para forrar un asiento de moto libre de escape.",
  "fue declarado apto para taxidermia experimental: planean rellenarlo de aserrín aromatizado a pino y dejarlo fijo en la entrada del callejón como espantapájaros de malandros.",
  "no sirve ni para disecarlo entero, pero los especialistas sugieren salvar las manos para usarlas como pisapapeles o llaveros de buena suerte en el taller."
];

function ejecutarTaxidermia(nombreUsuario) {
  const casoAleatorio = CASOS_TAXIDERMIA[Math.floor(Math.random() * CASOS_TAXIDERMIA.length)];

  return `🔬 *INFORME DE TAXIDERMIA URBANA* 🔬\n\n` +
    `Atención laboratorio del caos: Tras analizar los restos de *${nombreUsuario}*, ` +
    `el equipo forense determinó que ${casoAleatorio}\n\n` +
    `🧬 _Procedimiento autorizado por el ministerio del desmadre._`;
}

export default {
  command: ['taxidermia'],
  category: 'fun',
  description: 'Genera un informe de taxidermia urbana falso y bizarro sobre alguien.',

  run: async ({ msg, sock }) => {
    const targetId = msg.mentionedJid?.[0] || msg.quoted?.sender || msg.sender;
    const targetInfo = await sock.getContact?.(targetId).catch(() => null);
    const nombreUsuario =
      targetInfo?.notify ||
      targetInfo?.name ||
      (targetId === msg.sender ? (msg.pushName || targetId.split('@')[0]) : targetId.split('@')[0]);

    const mensaje = ejecutarTaxidermia(nombreUsuario);

    await sock.sendMessage(
      msg.chat,
      { text: mensaje, mentions: targetId ? [targetId] : [] },
      { quoted: msg }
    );
  }
};
