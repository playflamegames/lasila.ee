#!/usr/bin/env node
// Ehitab kalendri lehe sündmuste osa ja avalehe „Tulemas“ kasti failist data/sundmused.json.
// Kasutus: node scripts/render-kalender.mjs [kalender/index.html] [index.html]
// Asendab sisu märgendite <!-- SUNDMUSED:START/END --> (kalender) ja <!-- TULEMAS:START/END --> (avaleht) vahel.
// Nädalapäevad arvutatakse kuupäevast, et need ei saaks valeks minna.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] ?? join(root, 'kalender/index.html');
const homeTarget = process.argv[3] ?? null;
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
    e.kell || e.koht ? `<p class="cal-meta">${esc([e.kell ? `kell ${e.kell}` : '', e.koht].filter(Boolean).join(' · '))}</p>` : '',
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

function replaceBetween(file, start, end, content) {
  const html = readFileSync(file, 'utf8');
  const s = html.indexOf(start);
  const e = html.indexOf(end);
  if (s < 0 || e < s) fail(`${file}: märgendid ${start} ja ${end} puuduvad`);
  writeFileSync(file, `${html.slice(0, s + start.length)}\n${content}\n    ${html.slice(e)}`);
}

replaceBetween(target, '<!-- SUNDMUSED:START -->', '<!-- SUNDMUSED:END -->', out.join('\n'));
console.log(`kalender: ${events.length} sündmust → ${target}`);

// ---------- Avalehe „Tulemas“: suurelt viimati lisatud sündmus, kõrval kuni 2 järgmist tulevast ----------
// Viimati lisatud = suurim "lisatud" kuupäev (AAAA-KK-PP); kui seda pole kellelgi, siis viimane tulevane loendis.
if (homeTarget) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = future.filter(([e]) => e.kuupaev.length === 7 ? e.kuupaev >= today.slice(0, 7) : (e.kuupaev_lopp ?? e.kuupaev) >= today);
  const notPast = indexed.filter(([e]) => e.jaotis === 'lahtine' || upcoming.some(([u]) => u === e));
  const stamped = notPast.filter(([e]) => /^\d{4}-\d{2}-\d{2}$/.test(e.lisatud ?? ''));
  const latest = stamped.length
    ? stamped.reduce((best, cur) => (cur[0].lisatud > best[0].lisatud || (cur[0].lisatud === best[0].lisatud && cur[1] > best[1]) ? cur : best))
    : [...upcoming].sort((a, b) => a[1] - b[1]).pop();
  const chosen = [...(latest ? [latest] : []), ...upcoming.filter((x) => x !== latest).slice(0, 3)];
  const dateText = (e, where) => {
    if (!e.kuupaev) return e.aja_markus || 'Kuupäev selgub';
    const a = parseDate(e.kuupaev, where);
    if (a.d === null) return `${KUUD[a.mo - 1]} ${a.y}${e.aja_markus ? ` · ${e.aja_markus}` : ''}`;
    if (e.kuupaev_lopp) return `${a.d}.–${parseDate(e.kuupaev_lopp, where).d}. ${KUUD[a.mo - 1]} ${a.y}`;
    return `${PAEVAD[a.wd]}, ${a.d}. ${KUUD[a.mo - 1]} ${a.y}${e.kell ? ` kell ${e.kell}` : ''}`;
  };
  const homeCard = ([e, i]) => {
    const where = `sündmus ${i + 1} (${e.pealkiri})`;
    const isLatest = latest && latest[1] === i;
    return [
      // data-end: viimane päev; leht peidab brauseris möödunud sündmused ise, ka ilma uue ehituseta.
      `        <article class="upcoming-card reveal${isLatest ? ' upcoming-card--featured' : ''}"${e.kuupaev ? ` data-end="${esc((e.kuupaev_lopp ?? e.kuupaev).length === 7 ? `${e.kuupaev_lopp ?? e.kuupaev}-31` : e.kuupaev_lopp ?? e.kuupaev)}"` : ''}>`,
      e.pilt ? `          <img class="upcoming-card__img" src="${esc(fileUrl(e.pilt.fail, where))}" alt="${esc(e.pilt.kirjeldus || e.pealkiri)}" loading="lazy">` : '',
      `          <div class="upcoming-card__body">`,
      isLatest ? `            <span class="upcoming-card__new">Viimati lisatud</span>` : '',
      `            <p class="upcoming-card__date"><i class="fa-regular fa-calendar" aria-hidden="true"></i> ${esc(dateText(e, where))}</p>`,
      `            <h3>${esc(e.pealkiri)}</h3>`,
      e.koht ? `            <p class="upcoming-card__place"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${esc(e.koht)}</p>` : '',
      e.kirjeldus ? `            <p>${esc(e.kirjeldus)}</p>` : '',
      `          </div>`,
      `        </article>`,
    ].filter(Boolean).join('\n');
  };
  const home = chosen.length
    ? [
        `  <section class="section section--upcoming" id="tulemas">`,
        `    <div class="wrap">`,
        `      <div class="upcoming__head reveal"><div><span class="eyebrow">Tulemas</span><h2 class="section__title">Järgmised sündmused</h2></div><a href="kalender/" class="tl-link">Kõik sündmused kalendris <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></div>`,
        `      <div class="upcoming-grid${latest && chosen.length > 1 ? ' upcoming-grid--featured' : ''}">`,
        ...chosen.map(homeCard),
        `      </div>`,
        `      <script>(function(){var t=new Date(),d=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'),g=document.currentScript.previousElementSibling,n=0;`,
        `        g.querySelectorAll('.upcoming-card').forEach(function(c){var e=c.getAttribute('data-end');if((e&&e<d)||n>=3){c.remove();}else{n++;}});`,
        `        if(!g.querySelector('.upcoming-card--featured')||n<2)g.classList.remove('upcoming-grid--featured');if(!n)g.closest('section').remove();})();</script>`,
        `    </div>`,
        `  </section>`,
      ].join('\n')
    : '';
  replaceBetween(homeTarget, '<!-- TULEMAS:START -->', '<!-- TULEMAS:END -->', home);
  console.log(`avaleht: viimati lisatud „${latest?.[0].pealkiri ?? '-'}“ + ${chosen.length - (latest ? 1 : 0)} järgmist → ${homeTarget}`);
}
