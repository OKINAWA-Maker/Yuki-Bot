<p align="center">
  <img src="https://iili.io/qpPn1K7.gif" alt="YukiBot-MD" width="75%">
</p>

<p align="center">
  <a href="https://github.com/OKINAWA-Maker/Yuki-Bot">
    <img src="https://img.shields.io/badge/YukiBot--MD-Bot gratuito y de código abierto-purple?colorA=%239b33b0&colorB=%231c007b&style=for-the-badge">
  </a>
</p>

---

## Requisitos

Antes de instalar, asegúrate de tener:

- **Termux** actualizado
- **Node.js** (se instala con el comando de abajo)
- **Git**, **FFmpeg** e **ImageMagick** (se instalan con el comando de abajo)
- Una cuenta de WhatsApp activa

---

## Instalación

Ejecuta los siguientes comandos en orden dentro de Termux:

```bash
termux-setup-storage
```

```bash
apt update && apt upgrade && pkg install -y git nodejs ffmpeg imagemagick
```

```bash
git clone https://github.com/OKINAWA-Maker/Yuki-Bot.git YukiBot-MD
```

```bash
cd YukiBot-MD
```

```bash
npm install
```

```bash
npm start
```

---

## Volver a iniciar el bot

Si cerraste Termux o reiniciaste tu dispositivo:

```bash
cd ~/YukiBot-MD
npm start
```

---

## Obtener una nueva sesión

Si necesitas vincular el bot nuevamente, detén la ejecución y ejecuta:

```bash
cd ~/YukiBot-MD
rm -rf Sessions/Owner
npm start
```

