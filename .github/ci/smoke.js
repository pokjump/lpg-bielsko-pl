#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const origin = (process.argv[2] || 'https://lpg.bielsko.pl').replace(/\/$/, '');
const prod = 'https://lpg.bielsko.pl';

const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim().replace(prod, origin));

const redirects = [
  ['/index.html', '/'],
  ['/index', '/'],
  ['/haki-holownicze.html', '/haki-holownicze'],
  ['/instalacje-lpg.html', '/instalacje-lpg'],
  ['/kontakt.html', '/#kontakt'],
  ['/uslugi', '/#uslugi'],
  ['/oferta.html', '/instalacje-lpg'],
  ['/lovato.html', '/instalacje-lpg'],
  ['/haki.html', '/haki-holownicze'],
  ['/diagnostyka.html', '/diagnostyka-komputerowa'],
  ['/carchip.html', '/diagnostyka-komputerowa'],
  ['/alarmy.html', '/elektronika-alarmy'],
  ['/airbag.html', '/elektronika-alarmy'],
  ['/faq/', '/faq'],
];

const hostRedirects = [
  ['http://lpg.bielsko.pl/', `${prod}/`],
  ['https://www.lpg.bielsko.pl/', `${prod}/`],
  ['http://lpg.bielsko.pl/faq', `${prod}/faq`],
];

const requiredHeaders = [
  'content-security-policy',
  'strict-transport-security',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
];

const errors = [];
let checks = 0;
let connected = false;

class NetworkError extends Error {}

async function get(url, method) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        method: method || 'GET',
        redirect: 'manual',
        headers: { 'user-agent': 'site-smoke-test' },
        signal: AbortSignal.timeout(30000),
      });
      connected = true;
      return res;
    } catch (e) {
      if (attempt >= (connected ? 7 : 3)) throw new NetworkError(`${url}: ${e.cause ? e.cause.code || e.cause.message : e.message}`);
      await new Promise((r) => setTimeout(r, attempt * 10000));
    }
  }
}

async function expectPage(url) {
  checks++;
  const res = await get(url);
  if (res.status !== 200) return errors.push(`${url}: ${res.status} zamiast 200`);
  const type = res.headers.get('content-type') || '';
  if (!type.includes('text/html')) errors.push(`${url}: content-type ${type}`);
  for (const h of requiredHeaders) {
    if (!res.headers.get(h)) errors.push(`${url}: brak naglowka ${h}`);
  }
  const body = await res.text();
  const canonical = (body.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (canonical && canonical.replace(prod, origin) !== url) {
    errors.push(`${url}: canonical ${canonical}`);
  }
  const assets = [...body.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)].map((m) => m[1]);
  return assets;
}

async function expectRedirect(from, to) {
  checks++;
  const res = await get(from, 'HEAD');
  const location = res.headers.get('location');
  if (res.status !== 301) return errors.push(`${from}: ${res.status} zamiast 301`);
  if (location !== to) errors.push(`${from}: przekierowanie na ${location} zamiast ${to}`);
}

async function expectStatus(url, status) {
  checks++;
  const res = await get(url, 'HEAD');
  if (res.status !== status) errors.push(`${url}: ${res.status} zamiast ${status}`);
}

async function main() {
  const assets = new Set();
  for (const url of pages) {
    const found = await expectPage(url);
    if (Array.isArray(found)) found.forEach((a) => assets.add(a));
  }
  for (const a of assets) await expectStatus(`${origin}/${a}`, 200);
  for (const [from, to] of redirects) await expectRedirect(`${origin}${from}`, `${prod}${to}`);
  if (origin === prod) {
    for (const [from, to] of hostRedirects) await expectRedirect(from, to);
  }
  for (const p of ['/strona-ktorej-nie-ma', '/tools/cache-bust.js', '/AGENTS.md', '/_seo', '/unused', '/tools', '/.github/workflows/deploy.yml']) {
    await expectStatus(`${origin}${p}`, 404);
  }
  await expectStatus(`${origin}/robots.txt`, 200);
  await expectStatus(`${origin}/sitemap.xml`, 200);

  if (errors.length) {
    console.error(errors.map((e) => `x ${e}`).join('\n'));
    console.error(`\n${errors.length} z ${checks} sprawdzen nie przeszlo.`);
    process.exit(1);
  }
  console.log(`ok: ${checks} sprawdzen na ${origin}`);
}

main().catch((e) => {
  if (e instanceof NetworkError && !connected) {
    console.log(`::warning::Brak polaczenia z ${origin} z tej maszyny (${e.message}), smoke test pominiety.`);
    return;
  }
  console.error(e);
  process.exit(1);
});
