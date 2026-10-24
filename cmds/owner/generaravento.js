export default {
  command: ['generaravento', 'genevento'],
  category: 'owner',
  description: 'Genera un evento Pokémon global.',
  isOwner: true,
  run: async ({ msg }) => {
    globalThis.__pkmEventoForzado = true;
    await msg.reply('✿ Evento *global* generado. Aparecerá en el próximo grupo donde alguien use *.pkmadivina*.');
  },
};
