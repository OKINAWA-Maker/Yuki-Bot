import { spawn, execFile } from 'child_process'
import fs from 'fs'

const DIR = process.env.HOME + '/mi-api'
const SERVER = DIR + '/server.js'
let hijo = null, cerrando = false

function iniciar() {
  if (cerrando || !fs.existsSync(SERVER)) return
  hijo = spawn('node', [SERVER], { cwd: DIR, stdio: ['ignore', 'inherit', 'inherit'] })
  hijo.on('exit', (code) => {
    hijo = null
    if (cerrando) return
    console.error('[hasumi-api] se cerró (' + code + '), reinicio en 3 s')
    setTimeout(iniciar, 3000)
  })
}

// Mata copias viejas que hayan quedado ocupando el puerto 3100
execFile('pkill', ['-f', 'node server.js'], () => setTimeout(iniciar, 500))

const cerrar = () => { cerrando = true; try { hijo?.kill() } catch {} }
process.on('exit', cerrar)
process.on('SIGINT', () => { cerrar(); process.exit(0) })
process.on('SIGTERM', () => { cerrar(); process.exit(0) })
