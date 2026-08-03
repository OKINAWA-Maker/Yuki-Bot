export const bodyMenu = `
꧁ ⋆⁺₊✧ *$namebot* ✧₊⁺⋆ ꧂

侍  『 INFORMACIÓN 』  侍
• Dueño     : $owner
• Tipo      : $botType
• Versión   : 3.0 ⋆ Latest
• Sistema   : $device
• Hora      : $tiempo, $tempo
• Usuarios  : $users
• Canal     : $link
𖤐 Bot creado con cariño por Zev
彡  『 CATEGORÍAS 』  彡$cat

✧･ﾟ: *$prefixmenu <categoría>* :･ﾟ✧
`

// Utilidad interna para construir cada categoría con el mismo estilo
const buildCategory = (title, symbol, commands) => {
  const body = commands.map((cmd) => `• ${cmd}`).join('\n')

  return `
${symbol}  『 ${title} 』  ${symbol}
${body}
꧁ ࣪˖ 𐦍 ⋆｡˚ ᡣ𝜗𝜚 ˚｡⋆ ꧂`
}

export const menuObject = {

  economia: buildCategory('ECONOMÍA', '𐔌', [
    '$prefixw » $prefixwork » $prefixtrabajar',
    '$prefixbalance » $prefixbal » $prefixcoins + <mention>',
    '$prefixcoinflip » $prefixflip » $prefixcf + <cantidad / cara|cruz>',
    '$prefixcrime » $prefixcrimen',
    '$prefixdaily » $prefixdiario',
    '$prefixdeposit » $prefixdep » $prefixdepositar » $prefixd + <cantidad|all>',
    '$prefixeconomyboard » $prefixeboard » $prefixbaltop + <page>',
    '$prefixcasino » $prefixapostar » $prefixslot + <amount>',
    '$prefixeconomyinfo » $prefixeinfo',
    '$prefixgivecoins » $prefixpay » $prefixcoinsgive + <cantidad|all / mention>',
    '$prefixroulette » $prefixrt » $prefixruleta + <cantidad / red|black|green>',
    '$prefixslut » $prefixprostituirse',
    '$prefixsteal » $prefixrobar » $prefixrob + <mention>',
    '$prefixwithdraw » $prefixwith » $prefixretirar + <cantidad|all>',
    '$prefixminar » $prefixmine',
    '$prefixcofre » $prefixcoffer',
    '$prefixweekly » $prefixsemanal',
    '$prefixmonthly » $prefixmensual',
    '$prefixaventura » $prefixadventure',
    '$prefixcurar » $prefixheal',
    '$prefixcazar » $prefixhunt',
    '$prefixfish » $prefixpescar',
    '$prefixmazmorra » $prefixdungeon',
    '$prefixmath » $prefixmates + <difficulty>',
    '$prefixppt + <piedra|papel|tijera>',
  ]),

  gacha: buildCategory('GACHA', '𐦯', [
    '$prefixbuycharacter » $prefixbuychar » $prefixbuyc + <waifu>',
    '$prefixcharimage » $prefixwaifuimage » $prefixcimage » $prefixwimage + <waifu>',
    '$prefixcharinfo » $prefixwinfo » $prefixwaifuinfo + <waifu>',
    '$prefixclaim » $prefixc » $prefixreclamar + <cite / waifu>',
    '$prefixdelclaimmsg',
    '$prefixdeletewaifu » $prefixdelwaifu » $prefixdelchar + <waifu>',
    '$prefixfavoritetop » $prefixfavtop',
    '$prefixgachainfo » $prefixginfo » $prefixinfogacha',
    '$prefixgiveallharem + <mention>',
    '$prefixgivechar » $prefixgivewaifu » $prefixregalar + <waifu / mention>',
    '$prefixharem » $prefixwaifus » $prefixclaims + <mention>',
    '$prefixharemshop » $prefixtiendawaifus » $prefixwshop + <page>',
    '$prefixremovesale » $prefixremoverventa + <waifu>',
    '$prefixrollwaifu » $prefixrw » $prefixroll',
    '$prefixsell » $prefixvender + <value> <waifu>',
    '$prefixserieinfo » $prefixainfo » $prefixanimeinfo + <name>',
    '$prefixserielist » $prefixslist » $prefixanimelist',
    '$prefixsetclaimmsg » $prefixsetclaim + <text>',
    '$prefixtrade » $prefixintercambiar + <tu personaje / personaje 2>',
    '$prefixvote » $prefixvotar + <waifu>',
    '$prefixwaifusboard » $prefixwaifustop » $prefixtopwaifus » $prefixwtop + <page>',
  ]),

  downloads: buildCategory('DESCARGAS', '⌁', [
    '$prefixfacebook » $prefixfb + <url>',
    '$prefixmediafire » $prefixmf + <url>',
    '$prefixplay » $prefixmp3 » $prefixplayaudio » $prefixytaudio » $prefixytmp3 + <url|query>',
    '$prefixpinterest » $prefixpin + <url|query>',
    '$prefixplay2 » $prefixmp4 » $prefixplayvideo » $prefixytvideo » $prefixytmp4 + <url|query>',
    '$prefixreel » $prefixig » $prefixinstagram + <url>',
    '$prefixtiktok » $prefixtt + <url|query>',
    '$prefixtwitter » $prefixx + <url>',
    '$prefixytsearch » $prefixsearch » $prefixys + <query>',
    '$prefiximagen » $prefiximg » $prefiximage + <query>',
    '$prefixaptoide » $prefixapk » $prefixapkdl + <query>',
    '$prefixdrive » $prefixgdrive + <url>',
  ]),

  profile: buildCategory('PERFILES', '✎ᝰ', [
    '$prefixprofile » $prefixperfil + <mention>',
    '$prefixleaderboard » $prefixlboard » $prefixlb + <page>',
    '$prefixlevel » $prefixlvl + <mention>',
    '$prefixsetgenre + <hombre|mujer>',
    '$prefixdelgenre',
    '$prefixsetbirth + <dia/mes/año>',
    '$prefixdelbirth',
    '$prefixsetdescription » $prefixsetdesc + <text>',
    '$prefixdeldescription » $prefixdeldesc',
    '$prefixmarry » $prefixcasarse + <mention>',
    '$prefixdivorce',
    '$prefixsetfavourite » $prefixsetfav + <waifu>',
    '$prefixdeletefav » $prefixdelfav + <waifu>',
    '$prefixsetpasatiempo » $prefixsethobby',
    '$prefixdelpasatiempo » $prefixdelhobby',
  ]),

  stickers: buildCategory('STICKERS', '✂', [
    '$prefixsticker » $prefixs + <cite / image|video>',
    '$prefixnewpack » $prefixnewstickerpack + <name pack>',
    '$prefixdelpack + <name pack>',
    '$prefixdelstickermeta » $prefixdelmeta',
    '$prefixgetpack » $prefixstickerpack » $prefixpack + <name pack>',
    '$prefixsetpackprivate » $prefixsetpackpriv + <name pack>',
    '$prefixsetpackpublic » $prefixsetpackpub + <name pack>',
    '$prefixsetstickermeta » $prefixsetmeta + <autor|pack>',
    '$prefixsetstickerpackdesc » $prefixsetpackdesc + <name pack / desc>',
    '$prefixsetstickerpackname » $prefixsetpackname + <name pack / new name>',
    '$prefixstickeradd » $prefixaddsticker + <name pack>',
    '$prefixstickerdel » $prefixdelsticker + <name pack>',
    '$prefixstickerpacks » $prefixpacklist',
    '$prefixbrat » $prefixbratv » $prefixqc » $prefixemojimix + <text|mention>',
  ]),

  utils: buildCategory('UTILIDADES', '⚙', [
    '$prefixmenu » $prefixhelp » $prefixayuda + <category>',
    '$prefixstatus » $prefixestado',
    '$prefixping » $prefixp » $prefixspeed',
    '$prefixreport » $prefixreporte + <error>',
    '$prefixsug » $prefixsuggest + <suggest>',
    '$prefixinvitar » $prefixinvite + <link>',
    '$prefixia » $prefixchatgpt + <query>',
    '$prefixgetpic » $prefixpfp + <mention>',
    '$prefixtoimage » $prefixtoimg + <cite / sticker>',
    '$prefixtourl + <cite / image|video>',
    '$prefixsay » $prefixdecir + <text>',
    '$prefixtrad » $prefixtraducir » $prefixtranslate + <language / text>',
    '$prefixget » $prefixfetch + <url>',
    '$prefixhd » $prefixenhance » $prefixremini + <cite / image>',
    '$prefixgitclone » $prefixgit + <url|query>',
    'inspect » inspeccionar + <url>',
    '$prefixread » $prefixreadviewonce + <cite / image|video>',
  ]),

  grupo: buildCategory('GRUPOS', '侍', [
    '$prefixalerts » $prefixalertas + <on|off>',
    '$prefixantilinks » $prefixantienlaces + <on|off>',
    '$prefixbot + <on|off>',
    '$prefixclose » $prefixcerrar + <time>',
    '$prefixgp » $prefixgroupinfo',
    '$prefixdelwarn + <mention / number|all>',
    '$prefixdemote + <mention>',
    '$prefixeconomy » $prefixeconomia + <on|off>',
    '$prefixgacha » $prefixrpg + <on|off>',
    '$prefixgoodbye » $prefixdespedida + <on|off>',
    '$prefixsetgpbaner + <cite / image>',
    '$prefixsetgpname + <value>',
    '$prefixsetgpdesc + <value>',
    '$prefixkick + <mention>',
    '$prefixnsfw + <on|off>',
    '$prefixonlyadmin » $prefixadminonly + <on|off>',
    '$prefixopen » $prefixabrir + <time>',
    '$prefixpromote + <mention>',
    '$prefixsetgoodbye + <value>',
    '$prefixsetprimary + <mention>',
    '$prefixsetwarnlimit + <number>',
    '$prefixsetwelcome + <value>',
    '$prefixtag » $prefixhidetag » $prefixtagall + <text>',
    '$prefixmsgcount » $prefixcount » $prefixmensajes + <mention / days>',
    '$prefixtopcount » $prefixtopmensajes » $prefixtopmessages + <days>',
    '$prefixtopinactive » $prefixtopinactivos » $prefixtopinactiveusers + <days>',
    '$prefixwarn + <mention / reason>',
    '$prefixwarns + <mention>',
    '$prefixwelcome » $prefixbienvenida + <on|off>',
    '$prefixlink » $prefixrevoke',
    '$prefixclear',
  ]),

  nsfw: buildCategory('NSFW', '⚠', [
    '$prefixxnxx + <query|url>',
    '$prefixxvideos + <query|url>',
    '$prefixdanbooru » $prefixdbooru + <tag>',
    '$prefixgelbooru » $prefixgbooru + <tag>',
    '$prefixrule34 » $prefixr34 + <tag>',
  ]),

  anime: buildCategory('ANIME', '桜', [
    '$prefixwaifu » $prefixneko',
    '$prefixppcouple » $prefixppcp',
    '$prefixhug » $prefixabrazar + <mention>',
    '$prefixkiss » $prefixmuak + <mention>',
    '$prefixpat + <mention>',
    '$prefixslap + <mention>',
    '$prefixcry » $prefixllorar + <mention>',
    '$prefixdance » $prefixbailar + <mention>',
    '$prefixlick » $prefixlamer + <mention>',
    '$prefixbite » $prefixmorder + <mention>',
    '$prefixblush + <mention>',
    '$prefixbonk + <mention>',
    '$prefixcuddle » $prefixacurrucar + <mention>',
    '$prefixkill » $prefixmatar + <mention>',
    '$prefixwave » $prefixsaludar + <mention>',
    '$prefixwink + <mention>',
    '$prefixsmile » $prefixsonreir + <mention>',
    '$prefixsad » $prefixtriste + <mention>',
    '$prefixhappy » $prefixfeliz + <mention>',
    '$prefixangry » $prefixenojado + <mention>',
    '$prefixshy » $prefixtimido + <mention>',
    '$prefixrun » $prefixcorrer + <mention>',
    '$prefixeat » $prefixnom » $prefixcomer + <mention>',
    '...',
  ]),

}

