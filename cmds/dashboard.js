import db from '#db';
import { canonicalCommand } from '#system/cmdName';

export default {
  command: ['dash', 'dashboard'],
  category: 'general',
  description: 'Muestra las estadísticas reales del bot',

  async run({ msg, sock }) {
    // Solo comandos que existen en el bot y que se ejecutaron al menos una vez
    const grouped = new Map();
    for (const item of db.getCommandStats()) {
      const data = global.comandos?.get(item.command);
      if (!data) continue;
      const name = canonicalCommand(item.command, data);
      const g = grouped.get(name) || { command: name, uses: 0, successes: 0, failures: 0, last_used: 0 };
      g.uses += Number(item.uses || 0);
      g.successes += Number(item.successes || 0);
      g.failures += Number(item.failures || 0);
      g.last_used = Math.max(g.last_used, Number(item.last_used || 0));
      grouped.set(name, g);
    }
    const stats = [...grouped.values()]
      .filter((item) => item.uses > 0)
      .sort((a, b) => b.uses - a.uses || a.command.localeCompare(b.command));

    const totalCommands = global.comandos?.size || 0;
    const totalUses = stats.reduce((sum, item) => sum + Number(item.uses || 0), 0);
    const totalSuccesses = stats.reduce((sum, item) => sum + Number(item.successes || 0), 0);
    const pct = (ok, total) => (total > 0 ? Math.min(100, (ok / total) * 100).toFixed(1) : '0.0');
    const successRate = pct(totalSuccesses, totalUses);
    const top = stats.slice(0, 10);

    const tiempo = (timestamp) => {
      if (!timestamp) return 'sin registros';
      const seconds = Math.max(0, Math.floor((Date.now() - Number(timestamp)) / 1000));
      if (seconds < 60) return 'hace unos segundos';
      if (seconds < 3600) return `hace ${Math.floor(seconds / 60)} min`;
      if (seconds < 86400) return `hace ${Math.floor(seconds / 3600)} h`;
      return `hace ${Math.floor(seconds / 86400)} días`;
    };

    const topText = top.length
      ? top.map((item, index) => (
          `\`(#${index + 1})\` ${item.command}\n` +
          `> ₊·✿ U𝗌𝗈𝗌 » ${Number(item.uses)}\n` +
          `> ₊·✽ Tasa de Éxito » ${pct(Number(item.successes), Number(item.uses))}%\n` +
          `> ₊·ꕥ Usado » ${tiempo(item.last_used)}`
        )).join('\n\n')
      : '> ₊·✿ Todavía no hay comandos registrados';

    const text =
      `⿻ ㅤ ✿ ㅤ *D⍺𝗌𝗁𝖻𝗈⍺ꭇ𝖽* ㅤ 性\n\n` +
      `> ₊·✿ T𝗈ƚ⍺𝗅 C𝗈𝗆⍺𝗇𝖽𝗈𝗌 » *${totalCommands}*\n` +
      `> ₊·❀ T𝗈ƚ⍺𝗅 U𝗌𝗈𝗌 » *${totalUses}*\n` +
      `> ₊·✽ Tasa de Éxito » *${successRate}%*\n` +
      `> ₊·ꕥ C𝗈𝗆⍺𝗇𝖽𝗈𝗌 T𝗈𝗉 » *Top ${top.length}*\n\n` +
      topText;

    await sock.sendMessage(msg.chat, { text }, { quoted: msg });
  }
};
