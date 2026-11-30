import fs from 'fs';
// Fuentes de contenido NSFW: cada una devuelve la URL de un archivo
const UA = { 'User-Agent': 'YukiBot/1.0' };
// Nunca se acepta contenido etiquetado como menor de edad
const BAD = /(^|\s)(loli|shota|lolicon|shotacon|toddlercon|child|underage|infant|toddler|baby|age_regression)(\s|$)/;

async function json(url, ms = 15000) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) { let m = ''; try { m = (await r.text()).slice(0, 120); } catch {} throw new Error('HTTP ' + r.status + ' ' + m); }
  return r.json();
}

export async function getUrl(src, key) {
  if (src === 'purrbot') {
    const j = await json(`https://api.purrbot.site/v2/img/nsfw/${key}`);
    if (j.error || !j.link) throw new Error('Sin resultado');
    return j.link;
  }
  if (src === 'nekobot') {
    const j = await json(`https://nekobot.xyz/api/image?type=${key}`);
    if (!j.success || !j.message) throw new Error('Sin resultado');
    return j.message;
  }
  if (src === 'nekoslife') {
    const j = await json(`https://nekos.life/api/v2/img/${key}`);
    if (!j.url) throw new Error('Sin resultado');
    return j.url;
  }
  if (src === 'danbooru') {
    const tags = encodeURIComponent(`${key} rating:explicit`);
    for (let i = 0; i < 6; i++) {
      const p = await json(`https://danbooru.donmai.us/posts/random.json?tags=${tags}`);
      if (BAD.test(String(p.tag_string || ''))) continue;
      if (!['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(p.file_ext)) continue;
      const u = p.large_file_url || p.file_url;
      if (u && String(u).startsWith('http')) return u;
    }
    throw new Error('Sin resultado');
  }
  if (src === 'dangif') {
    const tags = encodeURIComponent(key + ' animated_gif');
    const start = 1 + Math.floor(Math.random() * 3);
    for (const page of [start, 1]) {
      const list = await json('https://danbooru.donmai.us/posts.json?tags=' + tags + '&limit=100&page=' + page);
      const good = (Array.isArray(list) ? list : []).filter((p) =>
        p.rating === 'e' && p.file_ext === 'gif' && p.file_url &&
        Number(p.file_size || 0) > 0 && Number(p.file_size) <= 6_000_000 &&
        !BAD.test(String(p.tag_string || '')));
      if (good.length) return good[Math.floor(Math.random() * good.length)].file_url;
    }
    throw new Error('no hay gifs válidos para ese tema');
  }
    if (src === 'r34gif') {
    let auth = '';
    try {
      const m = fs.readFileSync(new URL('../cmds/nsfw/rule34.js', import.meta.url), 'utf8');
      const k = m.match(/api_key=([a-f0-9]+)/), u = m.match(/user_id=(\d+)/);
      if (k && u) auth = '&api_key=' + k[1] + '&user_id=' + u[1];
    } catch {}
    const MAP = { doggystyle: 'doggy_style', cowgirl_position: 'cowgirl_position', reverse_cowgirl_position: 'reverse_cowgirl_position', missionary: 'missionary_position', mating_press: 'mating_press', prone_bone: 'prone_bone', full_nelson: 'full_nelson', standing_sex: 'standing_sex', double_penetration: 'double_penetration', spitroast: 'spitroast', clothed_sex: 'clothed_sex', suspended_congress: 'suspended_congress' };
    const t = MAP[key] || key;
    let total = 0;
    for (const extra of ['animated', 'animated_gif']) {
      for (const pid of [Math.floor(Math.random() * 3), 0]) {
        const q = encodeURIComponent(t + ' ' + extra + ' -ai_generated');
        let list;
        try { list = await json('https://api.rule34.xxx/index.php?page=dapi&s=post&q=index&json=1&limit=100&pid=' + pid + '&tags=' + q + auth); } catch (e) { throw new Error('r34: ' + e.message); }
        list = Array.isArray(list) ? list : [];
        total += list.length;
        const dim = (p) => Math.max(Number(p.width || 0), Number(p.height || 0));
        const good = list.filter((p) => /\.(gif|mp4)$/i.test(String(p.file_url || '')) && !BAD.test(String(p.tags || '').toLowerCase()) && dim(p) > 0 && dim(p) <= 720);
        if (good.length) return good[Math.floor(Math.random() * good.length)].file_url;
      }
    }
    throw new Error('r34: ' + total + ' resultados, ninguno gif (' + t + ')');
  }
    if (src === 'r34img') {
    let auth = '';
    try {
      const m = fs.readFileSync(new URL('../cmds/nsfw/rule34.js', import.meta.url), 'utf8');
      const k = m.match(/api_key=([a-f0-9]+)/), u = m.match(/user_id=(\d+)/);
      if (k && u) auth = '&api_key=' + k[1] + '&user_id=' + u[1];
    } catch {}
    const MAP = { mature_female: 'milf' };
    const t = MAP[key] || key;
    const isImg = (x) => /\.(jpe?g|png|webp)$/i.test(String(x || ''));
    for (const pid of [Math.floor(Math.random() * 5), 0]) {
      const q = encodeURIComponent(t + ' -animated -video -ai_generated');
      let list = [];
      try { list = await json('https://api.rule34.xxx/index.php?page=dapi&s=post&q=index&json=1&limit=100&pid=' + pid + '&tags=' + q + auth); }
      catch (e) { if (/HTTP/.test(e.message)) throw new Error('r34: ' + e.message); }
      const good = (Array.isArray(list) ? list : []).filter((p) => isImg(p.file_url) && !BAD.test(String(p.tags || '').toLowerCase()));
      if (good.length) { const p = good[Math.floor(Math.random() * good.length)]; return isImg(p.sample_url) ? p.sample_url : p.file_url; }
    }
    throw new Error('r34: sin imágenes (' + t + ')');
  }
  throw new Error('Fuente desconocida');
}
