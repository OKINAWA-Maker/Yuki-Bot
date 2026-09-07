#!/bin/bash
set -e

G='\033[92m'; Y='\033[93m'; R='\033[91m'; W='\033[0m'; B='\033[1m'
ok()  { echo -e "${G}${B}[✓]${W} ${G}$1${W}"; }
warn(){ echo -e "${Y}${B}[!]${W} ${Y}$1${W}"; }
err() { echo -e "${R}${B}[✗]${W} ${R}$1${W}"; exit 1; }

FILE="${1:-index.js}"
TMP="./_warmup_fix.js"

[ -f "$FILE" ] || err "No se encontró: $FILE"

cp "$FILE" "$FILE.bak"
ok "Backup guardado en $FILE.bak"

cat > "$TMP" << 'EOF'
async function warmupGroups(sock) {
  try {
    await new Promise(res => setTimeout(res, 12_000));
    const allChats = db.getChat();
    const chatIds = allChats
      .map(c => c.id)
      .filter(id => typeof id === 'string' && id.endsWith('@g.us'))
      .slice(0, 50);
    if (!chatIds.length) return;
    console.log(chalk.gray(`[ ✿ ] Precargando metadata de ${chatIds.length} grupos...`));
    const t = Date.now();
    for (let i = 0; i < chatIds.length; i += 3) {
      const batch = chatIds.slice(i, i + 3);
      await Promise.allSettled(batch.map(async id => {
        try {
          const meta = await sock.groupMetadata(id);
          if (meta) setCachedMeta(id, meta);
        } catch (e) {
          console.log(chalk.gray(`[ ✿ ] skip warmup ${id}: ${e?.message || e}`));
        }
      }));
      if (i + 3 < chatIds.length) {
        await new Promise(res => setTimeout(res, 2000));
      }
    }
    console.log(chalk.gray(`[ ✿ ] Warmup completado en ${Date.now() - t}ms`));
  } catch (e) {
    console.log(chalk.gray(`[ ✿ ] warmupGroups → ${e?.message || e}`));
  }
}
EOF

awk -v tmp="$TMP" '
/^async function warmupGroups/ {
    in_func=1; depth=0
    while ((getline ln < tmp) > 0) print ln
    close(tmp)
}
in_func {
    for (i=1; i<=length($0); i++) {
        c = substr($0,i,1)
        if (c=="{") depth++
        else if (c=="}") { depth--; if (depth==0) in_func=0 }
    }
    next
}
{ print }
' "$FILE" > "$FILE.tmp" && mv "$FILE.tmp" "$FILE"

rm -f "$TMP"
ok "Fix aplicado en $FILE"
warn "Reinicia el bot para que tome efecto"
