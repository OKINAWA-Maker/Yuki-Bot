from pathlib import Path
from datetime import datetime
import shutil
import re

archivo = Path("cmds/socket/subs.js")
backup = Path("cmds/socket/subs.js.auto-backup")

if not archivo.exists():
    print("❌ No existe cmds/socket/subs.js")
    raise SystemExit(1)

texto = archivo.read_text(encoding="utf-8")

# Backup automático
shutil.copy2(archivo, backup)
print(f"✓ Backup creado: {backup}")

# ─────────────────────────────────────────────
# 1. Decorar el caption principal
# ─────────────────────────────────────────────

patron_caption = re.compile(
    r"      const caption =\n"
    r"(?:        `.*?\n` \+\n)+"
    r"        `> Esta cuenta será conectada como \*Sub-Bot de Hasumi Bot\*\.?`;?",
    re.S
)

nuevo_caption = r"""      const caption =
        `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\n\n` +
        `«₊· ✿ E𝗌ƚ⍺𝖽𝗈 » Esperando vinculación\n` +
        `₊· ✤ Tı𝗉𝗈 » Sub Bot\n` +
        `₊· ꕥ B𝗈ƚ » Hasumi Bot»\n\n` +
        `«₊· ✥ C𝗈́𝖽ı𝗀𝗈 » Aquí aparecerá tu código\n` +
        `₊· ✿ N𝗎́𝗆ᧉꭇ𝗈 » ${phone}»\n\n` +
        `ㅤ\n` +
        `ㅤ    ⿻ ㅤ ✿ I𝗇𝗌ƚꭇ𝗎𝖼𝖼ı𝗈𝗇ᧉ𝗌 ㅤ 性\n\n` +
        `«₊· ✿ A𝖻ꭇᧉ W𝗁⍺ƚ𝗌A𝗉𝗉\n` +
        `₊· ✤ Vᧉ 𝗌𝗈 a Dispositivos vinculados\n` +
        `₊· ꕥ P𝗎𝗅𝗌⍺ Vincular un dispositivo\n` +
        `₊· ✥ E𝗅ı𝗀ᧉ Vincular con el número de teléfono»\n\n` +
        `ㅤ\n` +
        `ㅤ    ⿻ ㅤ ꕥ I𝗆𝗉𝗈ꭇƚ⍺𝗇ƚᧉ ㅤ 性\n\n` +
        `«₊· ✽ El código solo funciona en el\n` +
        `número que solicitó la vinculación»`;"""

if patron_caption.search(texto):
    texto = patron_caption.sub(nuevo_caption, texto, count=1)
    print("✓ Caption principal decorado")
else:
    print("⚠ No encontré el caption principal")

# ─────────────────────────────────────────────
# 2. Mensaje de cooldown
# ─────────────────────────────────────────────

viejo = """`ꕥ Debes esperar *${msToTime(
            remainingTime
          )}* para volver a intentar vincular un Sub-Bot.`,`"""

# Reemplazo más seguro por bloque
texto = texto.replace(
"""`ꕥ Debes esperar *${msToTime(
            remainingTime
          )}* para volver a intentar vincular un Sub-Bot.`,
          msg
""",
"""`⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\\n\\n` +
          `«₊· ꕥ C𝗈𝗈𝗅𝖽𝗈𝗐𝗇 » Debes esperar *${msToTime(
            remainingTime
          )}* para volver a intentar vincular un Sub-Bot»`,
          msg
"""
)

# ─────────────────────────────────────────────
# 3. Sin espacios disponibles
# ─────────────────────────────────────────────

texto = texto.replace(
"""'✐ No se han encontrado espacios disponibles para registrar un `Sub-Bot`.'""",
"""`⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\\\\n\\\\n` +
          `«₊· ✐ E𝗌𝗉⍺𝖼ı𝗈𝗌 » No se han encontrado espacios disponibles para registrar un Sub-Bot»`"""
)

# ─────────────────────────────────────────────
# 4. No se pudo obtener el número
# ─────────────────────────────────────────────

texto = texto.replace(
"""'《✧》 No pude obtener tu número de WhatsApp.'""",
"""`⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\\\\n\\\\n` +
          `«₊· ✥ N𝗎́𝗆ᧉꭇ𝗈 » No pude obtener tu número de WhatsApp»`"""
)

# ─────────────────────────────────────────────
# 5. Sesión ya existente
# ─────────────────────────────────────────────

texto = texto.replace(
"""'《✧》 Ya existe una sesión de Sub-Bot para tu número.'""",
"""`⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\\\\n\\\\n` +
          `«₊· ✤ Sᧉ𝗌ı𝗈́𝗇 » Ya existe una sesión de Sub-Bot para tu número»`"""
)

# ─────────────────────────────────────────────
# 6. Envío del caption + FOTO DE PERFIL
# ─────────────────────────────────────────────

viejo_envio = """          const sentMsg =
            await socks.client.sendMessage(
              chatId,
              {
                text: caption
              },
              {
                quoted: msg
              }
            );"""

nuevo_envio = """          let sentMsg;

          try {
            const profilePic =
              await client.profilePictureUrl(
                senderId,
                'image'
              );

            sentMsg =
              await socks.client.sendMessage(
                chatId,
                {
                  image: {
                    url: profilePic
                  },
                  caption
                },
                {
                  quoted: msg
                }
              );
          } catch {
            sentMsg =
              await socks.client.sendMessage(
                chatId,
                {
                  text: caption
                },
                {
                  quoted: msg
                }
              );
          }"""

if viejo_envio in texto:
    texto = texto.replace(viejo_envio, nuevo_envio, 1)
    print("✓ Foto de perfil configurada")
else:
    print("⚠ No encontré el envío del caption")

# ─────────────────────────────────────────────
# 7. Mensaje de Sub-Bot conectado
# ─────────────────────────────────────────────

texto = texto.replace(
"""text:
                `✎ Has conectado un nuevo Sub-Bot de *Hasumi Bot*.\\n\\n` +
                `《✧》 Tu sesión quedó guardada correctamente.`""",
"""text:
                `⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\\\\n\\\\n` +
                `«₊· ✿ E𝗌ƚ⍺𝖽𝗈 » Conectado correctamente\\\\n` +
                `₊· ✤ Tı𝗉𝗈 » Sub Bot\\\\n` +
                `₊· ꕥ B𝗈ƚ » Hasumi Bot»\\\\n\\\\n` +
                `«₊· ✥ Sᧉ𝗌ı𝗈́𝗇 » Tu sesión quedó guardada correctamente»`"""
)

# ─────────────────────────────────────────────
# 8. Error general
# ─────────────────────────────────────────────

texto = texto.replace(
"""`《✧》 No se pudo iniciar la vinculación.\\n\\n${e?.message || e}`""",
"""`⿻ ㅤ ✿ ㅤ S𝗎𝖻 B𝗈ƚ ㅤ 性\\\\n\\\\n` +
        `«₊· ✥ Eꭇꭇ𝗈ꭇ » No se pudo iniciar la vinculación\\\\n\\\\n` +
        `₊· ✿ Detalle » ${e?.message || e}»`"""
)

archivo.write_text(texto, encoding="utf-8")

# ─────────────────────────────────────────────
# 9. Comprobación básica
# ─────────────────────────────────────────────

print()
print("✓ Cambios guardados en cmds/socket/subs.js")
print(f"✓ Backup automático: {backup}")
print()

# Comprobamos que las partes importantes estén presentes
checks = {
    "Estilo Sub Bot": "S𝗎𝖻 B𝗈ƚ" in texto,
    "Foto de perfil": "profilePictureUrl" in texto,
    "Caption": "const caption" in texto,
    "Código": "requestPairingCode" in texto,
}

for nombre, ok in checks.items():
    print(("✓" if ok else "⚠"), nombre)

print()
print("Ahora puedes revisar con:")
print("sed -n '740,810p' cmds/socket/subs.js")
