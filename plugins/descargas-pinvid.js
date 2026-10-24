import fetch from 'node-fetch';
import https from 'https';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const agent = new https.Agent({ rejectUnauthorized: false });

const newsletterJid = '120363426952208607@newsletter';
const newsletterName = 'hasumı - bot - Channel  ✿';

const contextInfo = {
    isForwarded: true,
    forwardingScore: 999,
    forwardedNewsletterMessageInfo: {
        newsletterJid,
        newsletterName,
        serverMessageId: -1
    }
};

async function expandUrl(url) {
    try {
        const res = await fetch(url, { agent, redirect: 'follow', method: 'HEAD' });
        return res.url || url;
    } catch { return url; }
}

async function getPinterestMedia(url) {

    // Expandir pin.it corto
    if (url.includes('pin.it')) {
        url = await expandUrl(url);
        console.log('[Pinterest] URL expandida:', url);
    }

    const enc = encodeURIComponent(url);

    // API 1: agatz
    try {
        let res = await fetch(`https://api.agatz.xyz/api/pinterest?url=${enc}`, {
            agent,
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
        });
        console.log('[agatz] Status:', res.status);
        if (res.ok) {
            let json = await res.json();
            console.log('[agatz]', JSON.stringify(json).slice(0, 200));
            if (json.data?.result) return { mediaUrl: json.data.result, sourceUrl: url };
        }
    } catch (e) { console.log('[agatz] Error:', e.message); }

    // API 2: popcat
    try {
        let res = await fetch(`https://api.popcat.xyz/pinterest?url=${enc}`, { agent });
        console.log('[popcat] Status:', res.status);
        if (res.ok) {
            let json = await res.json();
            console.log('[popcat]', JSON.stringify(json).slice(0, 200));
            if (json.url) return { mediaUrl: json.url, sourceUrl: url };
        }
    } catch (e) { console.log('[popcat] Error:', e.message); }

    // API 3: lolhuman
    try {
        let res = await fetch(`https://api.lolhuman.xyz/api/pinterest?apikey=galaxy&url=${enc}`, { agent });
        console.log('[lolhuman] Status:', res.status);
        if (res.ok) {
            let json = await res.json();
            console.log('[lolhuman]', JSON.stringify(json).slice(0, 200));
            if (json.result) return { mediaUrl: json.result, sourceUrl: url };
        }
    } catch (e) { console.log('[lolhuman] Error:', e.message); }

    // Último recurso: yt-dlp
    try {
        console.log('[yt-dlp] Intentando...');
        const { stdout } = await execAsync(`yt-dlp --get-url "${url}" 2>/dev/null`, { timeout: 20000 });
        const mediaUrl = stdout.trim().split('\n')[0];
        if (mediaUrl) return { mediaUrl, sourceUrl: url };
    } catch (e) { console.log('[yt-dlp] Error:', e.message); }

    throw new Error('Todas las APIs fallaron.');
}

let handler = async (m, { conn, text }) => {

    if (!text) {
        return m.reply('Envía la URL del video o imagen de Pinterest.\nEjemplo: .pinvid https://pin.it/xxxxx');
    }

    m.react('⏳');

    try {
        const { mediaUrl, sourceUrl } = await getPinterestMedia(text);
        const isVideo = mediaUrl.includes('.mp4');
        const ext = isVideo ? 'mp4' : 'jpg';
        const caption = `*Pinterest Downloader*\n• Tipo: ${isVideo ? '🎬 Video' : '🖼️ Imagen'}\n• Fuente: ${sourceUrl}`;

        await conn.sendFile(m.chat, mediaUrl, `pinterest.${ext}`, caption, m, null, { contextInfo, quoted: m });
        m.react('✅');

    } catch (error) {
        console.error('Error Pinterest:', error);
        m.react('❌');
        m.reply(`❌ No se pudo descargar.\n${error.message}`);
    }
};

handler.help = ['pinvid *<link>*'];
handler.tags = ['descargas'];
handler.command = ['pinvideo', 'pinvid'];
handler.premium = false;
handler.group = true;
handler.register = true;
handler.coin = 2;

export default handler;
