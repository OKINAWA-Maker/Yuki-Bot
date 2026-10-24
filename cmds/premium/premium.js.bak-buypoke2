import { premiumInfo } from '../../lib/premium.js';

const fmt = (ts) => new Date(ts).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });

export default {
  command: ['premium'],
  category: 'premium',
  description: 'Ver tu estado premium y sus beneficios.',
  run: async ({ msg, usedPrefix }) => {
    const info = premiumInfo(msg.sender);
    let text = `⿻ ㅤ ✿ ㅤ *Premium* ㅤ 性\n> ₊·✿ Estado » *${info.active ? 'Activado ✓' : 'No activado ✗'}*`;
    if (info.active) text += `\n> ₊·❀ Vence » *${info.until === null ? 'Nunca' : fmt(info.until)}*`;
    text += `\n\n*Beneficios:*\n> ₊·✤ ${usedPrefix}pokemon cada *1 minuto* y shiny al *5%*\n> ₊·✤ ${usedPrefix}pkmvip: captura del tipo que elijas, cada hora\n> ₊·✤ Mercado: *10 ventas* y comisión del *2%*\n> ₊·✤ ${usedPrefix}alimentar a *mitad de precio*\n> ₊·✤ ${usedPrefix}pkmforzar, ${usedPrefix}soltarmasivo y ${usedPrefix}pkmtitulo\n> ₊·✤ ${usedPrefix}buypoke: compra el Pokémon que quieras, cada 24 horas\n> ₊·✤ ${usedPrefix}pkmnick: apodos para tus Pokémon y *10 favoritos* en vez de 5`;
    if (!info.active) text += `\n\n> Pide un token al owner y canjéalo con *${usedPrefix}conjepremium <token>*`;
    await msg.reply(text);
  },
};
