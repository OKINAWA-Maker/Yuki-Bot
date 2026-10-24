#!/bin/bash
cd ~/YukiBot-MD

cp cmds/owner/autoadmin.js cmds/owner/autoadmin.js.bak

python3 << 'EOF'
with open('cmds/owner/autoadmin.js', 'r') as f:
    content = f.read()

old = "text: 'Este comando solo lo puede usar el owner o los moderadores'"
new = """text: '*₊·✿* Este comando solo lo puede usar el *owner* o los *moderadores*.',
          contextInfo: { isForwarded: true, forwardedNewsletterMessageInfo: { newsletterJid: '120363426952208607@newsletter', serverMessageId: '0', newsletterName: 'hasumı - bot - Channel' } }"""

content = content.replace(old, new)

old2 = "text: `《✧》 *AUTΟADMIN*\\n\\n> @${senderBase} ahora es administrador`,"
new2 = """text: `✿ *AUTOADMIN*\\n\\n> @${senderBase} ahora es *administrador*`,
        contextInfo: { isForwarded: true, forwardedNewsletterMessageInfo: { newsletterJid: '120363426952208607@newsletter', serverMessageId: '0', newsletterName: 'hasumı - bot - Channel' } },"""

content = content.replace(old2, new2)

with open('cmds/owner/autoadmin.js', 'w') as f:
    f.write(content)
print('✅ Listo')
EOF

node --check cmds/owner/autoadmin.js
