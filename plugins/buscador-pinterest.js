import axios from 'axios';
// --- CONFIGURACIÓN ---
const newsletterJid = '120363426952208607@newsletter';
const newsletterName = 'hasumı - bot - Channel  ✿';

// --- FUNCIONES AUXILIARES ---
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
    const name = await conn.getName(m.sender);

    const contextInfo = {
        mentionedJid: [m.sender],
        isForwarded: true,
        forwardingScore: 999,
        forwardedNewsletterMessageInfo: { newsletterJid, newsletterName, serverMessageId: -1 },
    };

    if (!text) return m.replyExternal(` *Rastro frío, Proxy ${name}.* Dime qué buscar en Pinterest.`, { contextInfo });

    await m.react('');
    m.replyExternal(` *Iniciando barrido de red...* Buscando: ${text}`, { contextInfo });

    try {
        // 1. LLAMADA A LA API DE SIPUTZX (GET, sin key)
        const response = await axios.get(`https://api.siputzx.my.id/api/s/pinterest`, {
            params: { query: text }
        });

        const json = response.data;

        // 2. VALIDACIÓN DE DATOS
        if (json.status && json.data && json.data.length > 0) {
            let results = json.data;
            shuffleArray(results);
            let selected = results.slice(0, 5); // Tomamos 5 resultados

            // 3. Construye el carousel nativo directamente desde sendMessage.
            const cards = selected.map((item) => ({
                image: { url: item.image_url },
                caption: ` *Descripción:* ${item.grid_title || item.description || 'Sin descripción'}`,
                footer: 'Fuente: Pinterest',
                nativeFlow: item.pin ? [{ text: 'Ver Original ', url: item.pin }] : []
            }));

            await m.react('');
            await conn.sendMessage(m.chat, {
                text: `╭━━━━[ Pinterest Decoded ]━━━━
 *Proxy:* ${name}
 *Búsqueda:* ${text}
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
                footer: "hasumı - bot - Channel  ✿",
                cards,
                contextInfo
            }, { quoted: m });

        } else {
            throw new Error("No se encontraron resultados.");
        }

    } catch (error) {
        console.error(error);
        await m.react('');
        m.replyExternal(` *Anomalía, Proxy ${name}.*\nNo pude obtener las imágenes.\nMotivo: ${error.message}`, { contextInfo });
    }
};

handler.help = ["pinterest <término>"];
handler.tags = ["descargas"];
handler.command = ['pinterest', 'pin'];
handler.register = true;

export default handler;
