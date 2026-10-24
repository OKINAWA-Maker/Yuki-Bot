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
  throw new Error('Fuente desconocida');
}
