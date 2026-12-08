#!/usr/bin/env node
// Ehitab kalendri lehe sündmuste osa failist data/sundmused.json.
// Kasutus: node scripts/render-kalender.mjs [kalender/index.html]
// Asendab sisu märgendite <!-- SUNDMUSED:START --> ja <!-- SUNDMUSED:END --> vahel.
// Nädalapäevad arvutatakse kuupäevast, et need ei saaks valeks minna.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] ?? join(root, 'kalender/index.html');
const data = JSON.parse(readFileSync(join(root, 'data/sundmused.json'), 'utf8'));

const KUUD = ['jaanuar', 'veebruar', 'märts', 'aprill', 'mai', 'juuni', 'juuli', 'august', 'september', 'oktoober', 'november', 'detsember'];
const KUUD_LUHI = ['JAAN', 'VEEBR', 'MÄRTS', 'APR', 'MAI', 'JUUNI', 'JUULI', 'AUG', 'SEPT', 'OKT', 'NOV', 'DETS'];
const PAEVAD = ['Pühapäev', 'Esmaspäev', 'Teisipäev', 'Kolmapäev', 'Neljapäev', 'Reede', 'Laupäev'];

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function fail(msg) {
  console.error(`data/sundmused.json: ${msg}`);
  process.exit(1);
}

function parseDate(s, where) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s);
  if (!m) fail(`${where}: kuupäev peab olema kujul AAAA-KK-PP või AAAA-KK, saadi "${s}"`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : null];
  if (mo < 1 || mo > 12) fail(`${where}: vigane kuu`);
  if (d !== null) {
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCDate() !== d) fail(`${where}: vigane päev`);
    return { y, mo, d, wd: dt.getUTCDay() };
  }
  return { y, mo, d: null, wd: null };
}

// Pildid ja failid lisab haldusplatvorm kausta failid/. Lubame ainult neid ja https-aadresse.
function fileUrl(url, where) {
  if (typeof url !== 'string' || !(/^\/failid\/[\w./-]+$/.test(url) && !url.includes('..')) && !/^https:\/\//.test(url)) {
    fail(`${where}: faili aadress peab algama /failid/ või https://, saadi "${url}"`);
  }
  return url;
}

function dateBlock(e, where) {
  const a = parseDate(e.kuupaev, where);
  if (a.d === null) {
    return `<strong>${KUUD_LUHI[a.mo - 1]}</strong><span>${a.y}</span><small>${esc(e.aja_markus || 'Kuupäev lahtine')}</small>`;
  }
  if (e.kuupaev_lopp) {
    const b = parseDate(e.kuupaev_lopp, where);
    if (b.d === null || b.y !== a.y || b.mo !== a.mo) fail(`${where}: kuupaev_lopp peab olema sama kuu päev`);
    const dd = (n) => String(n).padStart(2, '0');
    const note = e.aja_markus || `${PAEVAD[a.wd]}–${PAEVAD[b.wd].toLowerCase()}`;
    return `<strong class="cal-range">${dd(a.d)}–${dd(b.d)}</strong><span>${KUUD[a.mo - 1]}</span><small>${esc(note)} · ${a.y}</small>`;
  }
  const note = e.aja_markus || PAEVAD[a.wd];
  return `<strong>${a.d}</strong><span>${KUUD[a.mo - 1]}</span><small>${esc(note)} · ${a.y}</small>`;
}

function card(e, i) {
  const where = `sündmus ${i + 1} (${e.pealkiri ?? '?'})`;
  if (!e.pealkiri) fail(`${where}: pealkiri puudub`);
  if (!e.kuupaev) fail(`${where}: kuupaev puudub (kuupäevata sündmusel peab jaotis olema "lahtine")`);
  const body = [
    e.pilt ? `<img class="cal-img" src="${esc(fileUrl(e.pilt.fail, where))}" alt="${esc(e.pilt.kirjeldus || e.pealkiri)}" loading="lazy">` : '',
    e.silt ? `<span class="cal-badge">${esc(e.silt)}</span>` : '',
    `<h3>${esc(e.pealkiri)}</h3>`,
    e.kirjeldus ? `<p>${esc(e.kirjeldus)}</p>` : '',
    e.olek ? `<p class="cal-status">${esc(e.olek)}</p>` : '',
    e.link?.url ? `<a class="cal-link" href="${esc(e.link.url)}">${esc(e.link.tekst || 'Loe lähemalt →')}</a>` : '',
    ...(Array.isArray(e.manused) ? e.manused : []).map(
      (m) => `<a class="cal-link cal-file" href="${esc(fileUrl(m.fail, where))}" target="_blank" rel="noopener">${esc(m.tekst || 'Ava fail')}</a>`,
    ),
  ].join('');
  return `      <article class="cal-card"><div class="cal-date">${dateBlock(e, where)}</div><div class="cal-body">${body}</div></article>`;
}

const sortKey = (e) => e.kuupaev ?? '';
const events = Array.isArray(data.sundmused) ? data.sundmused : fail('"sundmused" peab olema loend');
events.forEach((e, i) => {
  if (!['tulevane', 'lahtine', 'moodunud'].includes(e.jaotis)) fail(`sündmus ${i + 1}: jaotis peab olema tulevane, lahtine või moodunud`);
});
const indexed = events.map((e, i) => [e, i]);
const pick = (j) => indexed.filter(([e]) => e.jaotis === j).sort(([a], [b]) => sortKey(a).localeCompare(sortKey(b)));
const years = (list) => [...new Set(list.map(([e]) => e.kuupaev.slice(0, 4)))].join('–');

const out = [];
const future = pick('tulevane');
if (future.length) out.push(`    <section class="cal-season"><h2>Tulevased plaanid · ${years(future)}</h2><div class="cal-grid">`, ...future.map(([e, i]) => card(e, i)), '    </div></section>');
const undated = pick('lahtine');
if (undated.length) {
  out.push(
    `    <section class="cal-undated"><h2>Kuupäev veel lahtine</h2>${undated
      .map(([e]) => `<div><h3>${esc(e.pealkiri)}</h3>${e.kirjeldus ? `<p>${esc(e.kirjeldus)}</p>` : ''}</div>`)
      .join('')}</section>`,
  );
}
const past = pick('moodunud');
if (past.length) out.push(`    <section class="cal-season"><h2>Möödunud kuupäevad · ${years(past)}</h2><div class="cal-grid">`, ...past.map(([e, i]) => card(e, i)), '    </div></section>');
out.push(`    <p><a class="cal-link" href="../toimunud-sundmused/">Möödunud sündmuste teated ja galeriid →</a></p>`);
out.push(`    <p class="cal-source">${esc(data.allikas ?? '')} Küsimused: <a href="mailto:lasilakyla@gmail.com">lasilakyla@gmail.com</a>.</p>`);

const html = readFileSync(target, 'utf8');
const START = '<!-- SUNDMUSED:START -->';
const END = '<!-- SUNDMUSED:END -->';
const s = html.indexOf(START);
const e = html.indexOf(END);
if (s < 0 || e < s) fail(`${target}: märgendid ${START} ja ${END} puuduvad`);
const next = `${html.slice(0, s + START.length)}\n${out.join('\n')}\n    ${html.slice(e)}`;
writeFileSync(target, next);
console.log(`kalender: ${events.length} sündmust → ${target}`);
