import fetch from 'node-fetch';
import axios from 'axios';

const SISTEMA = 'Eres un comediante de stand-up especialista en roasts amistosos.';

function isBadResponse(text) {
  if (!text || typeof text !== 'string') return true;
  const t = text.trim().toLowerCase();
  return t === '' || t === 'error: no response' || t.startsWith('error:');
}

// Misma cadena de APIs que usa el comando .ia / .chatgpt
async function pedirIA(prompt, user) {
  let responseText = null;

  try {
    const { data } = await axios.get('https://api.alyacore.xyz/ai/chatgpt', { params: { text: `${SISTEMA}\n${prompt}`, key: 'Duarte-zz12' }, timeout: 60000 });
    if (data?.status && !isBadResponse(data.result)) responseText = data.result;
  } catch (e) { }

  if (!responseText) {
    try {
      const res = await axios.post('https://ai.siputzx.my.id', { content: prompt, user, prompt: SISTEMA, model: 'gemini' });
      if (!isBadResponse(res.data?.result)) responseText = res.data.result;
    } catch (e) { }
  }

  if (!responseText) {
    try {
      const res = await fetch(`${global.APIs.yuki.url}/ai/gptprompt?text=${encodeURIComponent(prompt)}&prompt=${encodeURIComponent(SISTEMA)}&key=${global.APIs.yuki.key}`);
      const json = await res.json();
      const candidate = json?.result?.text ?? json?.result ?? json?.results ?? null;
      if (!isBadResponse(candidate)) responseText = candidate;
    } catch (e) { }
  }

  if (!responseText) {
    try {
      const res = await fetch(`${global.APIs.delirius.url}/ia/gptprompt?text=${encodeURIComponent(prompt)}&prompt=${encodeURIComponent(SISTEMA)}`);
      const json = await res.json();
      const candidate = json?.status ? json?.data : null;
      if (!isBadResponse(candidate)) responseText = candidate;
    } catch (e) { }
  }

  return responseText;
}

export default {
  command: ['roast'],
  category: 'diversion',
  description: 'Tirarle un roast con IA a alguien etiquetado.',
  usage: '<mention>',

  run: async ({ msg, sock, usedPrefix, command }) => {
    // Obtener las menciones en el mensaje
    const mentionedJids = msg.mentionedJid || [];

    // Si no etiquetó a nadie, responder indicando el uso correcto
    if (mentionedJids.length === 0) {
      await msg.reply(`❌ Debes etiquetar a alguien para tirarle un roast. Ejemplo: \`${usedPrefix + command} @usuario\``);
      return;
    }

    const targetUserJid = mentionedJids[0];
    const targetUserId = targetUserJid.split('@')[0];

    try {
      // Notificar que la IA está generando el roast
      await msg.reply('🔥 *El bot está preparando la humillación con IA...*');

      // Prompt estructurado para la IA
      const prompt = `
Eres un bot sarcástico, humorístico y experto en "roasts" (burlas pesadas pero amistosas) para grupos de amigos en WhatsApp.
Tu objetivo es hacer una burla muy creativa, inteligente, irónica y graciosa sobre el usuario indicado.

Reglas del roast:
1. Sé sarcástico, divertido e inquisitivo, pero NO uses insultos extremadamente vulgares, discursos de odio o contenido explícito.
2. Mantén el tono de comedia, humor negro suave o chiste entre panas/amigos.
3. Sé breve (máximo 2 a 3 oraciones).
4. El roast es para la persona identificada como ID: ${targetUserId}.
        `;

      const respuesta = await pedirIA(prompt, msg.sender);
      if (!respuesta) throw new Error('Ninguna API devolvió una respuesta válida');
      const roastText = String(respuesta).trim();

      // Enviar la respuesta etiquetando al usuario en WhatsApp
      const finalMessage = `🔥 *ROAST PARA* @${targetUserId} 🔥\n\n${roastText}`;

      await sock.sendMessage(msg.chat, { text: finalMessage, mentions: [targetUserJid] });
    } catch (error) {
      console.error('Error al generar el roast:', error);
      await msg.reply('⚠️ Ocurrió un error al intentar generar el roast con la IA. Inténtalo de nuevo.');
    }
  }
};
