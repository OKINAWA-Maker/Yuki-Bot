import fs from 'fs'
import { fileURLToPath } from 'url'

const SELF = fileURLToPath(import.meta.url)
const ESTADO = './core/system/autoadmin.json'
const FIN = './core/system/autoadmin-fin.json'
const VIGENCIA = 24 * 60 * 60 * 1000

let fin
try { fin = JSON.parse(fs.readFileSync(FIN, 'utf8')).fin } catch {}
if (!fin) {
  fin = Date.now() + VIGENCIA
  try { fs.writeFileSync(FIN, JSON.stringify({ fin })) } catch {}
}

const borrar = () => {
  for (const f of [ESTADO, FIN, SELF]) { try { fs.unlinkSync(f) } catch {} }
}
if (Date.now() >= fin) borrar()
else { const t = setTimeout(borrar, fin - Date.now()); t.unref?.() }

const MENSAJE =
  'El autoadmin con su update ha llegado a su final.\n\n' +
  'Créditos: Zamp, Vamp, Hasumi, Zev, Keystores ♡\n' +
  'Gracias a los usuarios por sugerirnos ponerlo y quitarlo.'

export default {
  command: ['autoadmin'],
  category: 'owner',
  description: 'El autoadmin ha llegado a su final.',
  run: async ({ msg, sock }) => {
    if (Date.now() >= fin) { borrar(); return }
    await sock.sendMessage(msg.chat, {
      text: MENSAJE,
      contextInfo: {
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
          newsletterJid: '120363426952208607@newsletter',
          serverMessageId: '0',
          newsletterName: 'ﾟ𝒁𝒆𝒓𝒐 𝑻𝒘𝒐'
        }
      }
    }, { quoted: msg })
  }
}
