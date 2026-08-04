import { watchFile, unwatchFile } from "fs";
import chalk from "chalk";
import { fileURLToPath } from "url";

global.owner = ["50581463272"];

global.dev = "© Powered by Zev";

global.links = {
  api: "",
  channel: "",
  github: "",
  gmail: "Flowdoble0@gmail.com"
};

global.my = {
  ch1: ""
};

global.APIs = {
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
  },
  yuki: {
    url: "https://api.yuki-wabot.my.id",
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
