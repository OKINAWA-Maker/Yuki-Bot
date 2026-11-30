export default {
  command: ['generarnavidad', 'gnar'],
  category: 'owner',
  description: 'Genera un Pokémon navideño global.',
  isOwner: true,
  run: async ({ msg, usedPrefix }) => {
    globalThis.__pkmNavidadForzado = true;
    await msg.reply(`🎄 Evento navideño *global* generado. La próxima persona que use *${usedPrefix}pokemon* (en cualquier grupo) recibirá un Pokémon navideño y el comando *${usedPrefix}pkmvip* por 4 minutos.`);
  },
};
