#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const origin = 'https://lpg.bielsko.pl';
const skip = new Set(['google120d8cfd6a20b59a.html']);
const notIndexed = new Set(['404.html']);

const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);

const htmlFiles = fs
  .readdirSync(root)
  .filter((f) => f.endsWith('.html') && !skip.has(f))
  .sort();

const pages = htmlFiles.map((file) => ({
  file,
  html: fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n'),
}));

function urlFor(file) {
  if (file === 'index.html') return `${origin}/`;
  return `${origin}/${file.replace(/\.html$/, '')}`;
}

function attr(html, re) {
  const m = html.match(re);
  return m ? m[1].trim() : null;
}

function meta(html, key, value) {
  const re = new RegExp(`<meta\\s+${key}="${value}"\\s+content="([^"]*)"`, 'i');
  return attr(html, re);
}

function normalizeChrome(block) {
  return block
    .replace(/\sdata-edit-id="[^"]*"/g, '')
    .replace(/ is-scrolled"/g, '"')
    .replace(/href="#top"/g, 'href="/"')
    .replace(/href="#([a-z0-9-]+)"/g, 'href="/#$1"');
}

function checkChrome(name, re) {
  const blocks = pages.map(({ file, html }) => {
    const m = html.match(re);
    if (!m) fail(file, `brak bloku ${name}`);
    return { file, block: m ? normalizeChrome(m[0]) : null };
  });
  const counts = new Map();
  for (const { block } of blocks) if (block !== null) counts.set(block, (counts.get(block) || 0) + 1);
  if (!counts.size) return;
  const refBlock = [...counts.entries()].sort((x, y) => y[1] - x[1])[0][0];
  const ref = blocks.find((b) => b.block === refBlock);
  for (const { file, block } of blocks) {
    if (block === null || block === ref.block) continue;
    const a = ref.block.split('\n');
    const b = block.split('\n');
    let line = 0;
    while (line < Math.max(a.length, b.length) && a[line] === b[line]) line++;
    fail(file, `${name} rozni sie od ${ref.file} (linia bloku ${line + 1}): ${(b[line] || '').trim().slice(0, 120)}`);
  }
}

checkChrome('naglowek', /<nav class="site-header[\s\S]*?\n<\/nav>/);
checkChrome('stopka', /<footer[\s\S]*?<\/footer>/);

for (const { file, html } of pages) {
  const scriptTags = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
  for (const tag of scriptTags) {
    const open = tag.match(/<script\b[^>]*>/i)[0];
    if (/type="application\/ld\+json"/i.test(open)) {
      const body = tag.replace(/^<script\b[^>]*>/i, '').replace(/<\/script>$/i, '');
      try {
        JSON.parse(body);
      } catch (e) {
        fail(file, `niepoprawny JSON-LD: ${e.message}`);
      }
      continue;
    }
    if (!/\ssrc="/i.test(open)) fail(file, `inline'owy <script> bez src (zablokuje go CSP)`);
    else if (tag.replace(/^<script\b[^>]*>/i, '').replace(/<\/script>$/i, '').trim()) {
      fail(file, '<script src> z kodem w srodku');
    }
  }

  const tags = html.match(/<[a-z][a-z0-9-]*\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const handler = tag.match(/\s(on[a-z]+)\s*=/i);
    if (handler) fail(file, `inline'owy handler ${handler[1]}= (zablokuje go CSP): ${tag.slice(0, 80)}`);
    if (/\b(?:href|src)\s*=\s*["']\s*javascript:/i.test(tag)) fail(file, `link javascript: ${tag.slice(0, 80)}`);
  }

  if (!attr(html, /<title>([^<]+)<\/title>/i)) fail(file, 'brak <title>');
  if (!/<html lang="pl"/.test(html)) fail(file, 'brak <html lang="pl">');

  if (notIndexed.has(file)) {
    if (!/<meta name="robots" content="noindex"/i.test(html)) fail(file, 'brak noindex');
    continue;
  }

  const expected = urlFor(file);
  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/i);
  if (!canonical) fail(file, 'brak canonical');
  else if (canonical !== expected) fail(file, `canonical ${canonical} zamiast ${expected}`);

  if (!meta(html, 'name', 'description')) fail(file, 'brak meta description');
  for (const key of ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:locale']) {
    if (!meta(html, 'property', key)) fail(file, `brak ${key}`);
  }
  for (const key of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
    if (!meta(html, 'name', key)) fail(file, `brak ${key}`);
  }
  const ogUrl = meta(html, 'property', 'og:url');
  if (ogUrl && ogUrl !== expected) fail(file, `og:url ${ogUrl} zamiast ${expected}`);

  for (const key of ['og:image', 'twitter:image']) {
    const src = meta(html, key.startsWith('og') ? 'property' : 'name', key);
    if (src && src.startsWith(origin)) {
      const local = path.join(root, decodeURI(src.slice(origin.length)));
      if (!fs.existsSync(local)) fail(file, `${key} wskazuje nieistniejacy plik ${src}`);
    }
  }

  if (!/<script type="application\/ld\+json">/i.test(html)) fail(file, 'brak JSON-LD');
  if (/<meta name="robots" content="[^"]*noindex/i.test(html)) fail(file, 'strona indeksowana ma noindex');
}

const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
const lastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1].trim());
if (locs.length !== lastmods.length) fail('sitemap.xml', 'nie kazdy <url> ma <lastmod>');
for (const d of lastmods) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) fail('sitemap.xml', `zly format lastmod ${d}`);
  else if (new Date(d) > new Date(Date.now() + 86400000)) fail('sitemap.xml', `lastmod z przyszlosci ${d}`);
}
const dupes = locs.filter((l, i) => locs.indexOf(l) !== i);
for (const d of dupes) fail('sitemap.xml', `zdublowany adres ${d}`);

const expectedLocs = new Set(pages.filter((p) => !notIndexed.has(p.file)).map((p) => urlFor(p.file)));
for (const loc of locs) {
  if (!expectedLocs.has(loc)) fail('sitemap.xml', `adres bez pliku HTML: ${loc}`);
}
for (const url of expectedLocs) {
  if (!locs.includes(url)) fail('sitemap.xml', `brak adresu ${url}`);
}

const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`)) fail('robots.txt', 'brak wpisu Sitemap');

if (errors.length) {
  console.error(errors.map((e) => `x ${e}`).join('\n'));
  console.error(`\n${errors.length} problem(ow).`);
  process.exit(1);
}

console.log(`ok: ${pages.length} stron, ${locs.length} adresow w sitemap.`);
