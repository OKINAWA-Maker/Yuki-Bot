import { watchFile, unwatchFile } from "fs";
import chalk from "chalk";
import { fileURLToPath } from "url";

global.owner = ["50581463272"];

global.dev = "© Powered by Zev";

global.links = {
  api: "https://api.yuki-wabot.my.id",
  channel: "https://whatsapp.com/channel/0029VbDGJwNK5cD8WfuLlt26",
  github: "https://github.com/OKINAWA-Maker/Yuki-Bot",
  gmail: "Flowdoble0@gmail.com"
};

global.my = {
  ch1: "120363401404146384@newsletter"
};

global.APIs = {
  yuki: {
    url: "https://api.yuki-wabot.my.id",
    key: "YukiBot-MD"
  },
  vreden: {
    url: "https://api.vreden.web.id",
    key: null
  },
  ootaizumi: {
    url: "https://api.ootaizumi.web.id",
    key: null
  },
  delirius: {
    url: "https://api.delirius.store",
    key: null
  },
  zenzxz: {
    url: "https://api.zenzxz.my.id",
    key: null
  },
  siputzx: {
    url: "https://app.siputzx.my.id",
    key: null
  }
};

global.mess = {
  socket: "《✧》 Este comando solo puede ser ejecutado por un Socket.",
  admin: "《✧》 Este comando solo puede ser ejecutado por los Administradores del Grupo.",
  botAdmin: "《✧》 Este comando solo puede ser ejecutado si el Socket es Administrador del Grupo."
};

const file = fileURLToPath(import.meta.url);

watchFile(file, () => {
  unwatchFile(file);
  console.log(chalk.green("✓ settings.js actualizado."));
  import(`${file}?update=${Date.now()}`);
});
