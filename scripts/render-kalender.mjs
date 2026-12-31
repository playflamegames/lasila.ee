#!/usr/bin/env node
// Ehitab kalendri lehe sündmuste osa ja avalehe „Tulemas“ kasti failist data/sundmused.json.
// Kasutus: node scripts/render-kalender.mjs [kalender/index.html] [index.html] [toimunud-sundmused/index.html]
// Toimunud sündmuste arhiiv ja avalehe „Toimunud“ nupud tulevad failist data/toimunud.json (+ kalendri möödunud sündmused pildiga).
// Asendab sisu märgendite <!-- SUNDMUSED:START/END --> (kalender) ja <!-- TULEMAS:START/END --> (avaleht) vahel.
// Nädalapäevad arvutatakse kuupäevast, et need ei saaks valeks minna.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] ?? join(root, 'kalender/index.html');
const homeTarget = process.argv[3] ?? null;
const archiveTarget = process.argv[4] ?? null;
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
  return `      <article class="cal-card"${e.kuupaev ? ` data-end="${esc(endOf(e))}"` : ''}><div class="cal-date">${dateBlock(e, where)}</div><div class="cal-body">${body}</div></article>`;
}

const sortKey = (e) => e.kuupaev ?? '';
// Sündmuse viimane päev (AAAA-KK-PP); ainult kuuga sündmus kestab kuu lõpuni.
const endOf = (e) => {
  const d = e.kuupaev_lopp ?? e.kuupaev;
  return d.length === 7 ? `${d}-31` : d;
};
// Tänane kuupäev Eesti aja järgi. Läbi saanud "tulevane" sündmus läheb automaatselt möödunute alla.
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Tallinn' }).format(new Date());
const isOver = (e) => e.jaotis === 'tulevane' && !!e.kuupaev && endOf(e) < today;
// Sama kontroll brauseris: leht liigutab vahepeal läbi saanud sündmused ise, ka ilma uue ehituseta.
const AUTO_ARCHIVE = `<script>(function(){var t=new Date(),d=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');var f=document.getElementById('cal-future'),p=document.getElementById('cal-past');if(!f||!p)return;var g=p.querySelector('.cal-grid'),moved=[];f.querySelectorAll('.cal-card[data-end]').forEach(function(c){if(c.getAttribute('data-end')<d)moved.push(c);});moved.forEach(function(c){g.appendChild(c);});[].slice.call(g.querySelectorAll('.cal-card[data-end]')).sort(function(a,b){return a.getAttribute('data-end')<b.getAttribute('data-end')?1:-1;}).forEach(function(c){g.appendChild(c);});if(moved.length)p.hidden=false;if(!f.querySelector('.cal-card'))f.hidden=true;})();</script>`;
const events = Array.isArray(data.sundmused) ? data.sundmused : fail('"sundmused" peab olema loend');
events.forEach((e, i) => {
  if (!['tulevane', 'lahtine', 'moodunud'].includes(e.jaotis)) fail(`sündmus ${i + 1}: jaotis peab olema tulevane, lahtine või moodunud`);
});
const indexed = events.map((e, i) => [e, i]);
const section = (e) => (isOver(e) ? 'moodunud' : e.jaotis);
// Tulevased: varaseim ees. Möödunud: uusim ees (viimase päeva järgi).
const pick = (j) =>
  indexed
    .filter(([e]) => section(e) === j)
    .sort(([a], [b]) => (j === 'moodunud' ? endOf(b).localeCompare(endOf(a)) : sortKey(a).localeCompare(sortKey(b))));
const years = (list) => [...new Set(list.map(([e]) => e.kuupaev.slice(0, 4)))].join('–');

const out = [];
const future = pick('tulevane');
if (future.length) out.push(`    <section class="cal-season" id="cal-future"><h2>Tulevased plaanid · ${years(future)}</h2><div class="cal-grid">`, ...future.map(([e, i]) => card(e, i)), '    </div></section>');
const undated = pick('lahtine');
if (undated.length) {
  out.push(
    `    <section class="cal-undated"><h2>Kuupäev veel lahtine</h2>${undated
      .map(([e]) => `<div><h3>${esc(e.pealkiri)}</h3>${e.kirjeldus ? `<p>${esc(e.kirjeldus)}</p>` : ''}</div>`)
      .join('')}</section>`,
  );
}
const past = pick('moodunud');
// Möödunute jaotis on alati olemas (vajadusel peidetud), et brauser saaks läbi saanud sündmused sinna tõsta.
out.push(`    <section class="cal-season" id="cal-past"${past.length ? '' : ' hidden'}><h2>Möödunud kuupäevad${past.length ? ` · ${years(past)}` : ''}</h2><div class="cal-grid">`, ...past.map(([e, i]) => card(e, i)), '    </div></section>');
out.push(`    ${AUTO_ARCHIVE}`);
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
// Viimati lisatud = suurim "lisatud" kuupäev (AAAA-KK-PP); kui seda pole kellelgi, siis esiletõstu pole.
if (homeTarget) {
  const upcoming = future.filter(([e]) => e.kuupaev.length === 7 ? e.kuupaev >= today.slice(0, 7) : (e.kuupaev_lopp ?? e.kuupaev) >= today);
  const notPast = indexed.filter(([e]) => e.jaotis === 'lahtine' || upcoming.some(([u]) => u === e));
  const stamped = notPast.filter(([e]) => /^\d{4}-\d{2}-\d{2}$/.test(e.lisatud ?? ''));
  const latest = stamped.length
    ? stamped.reduce((best, cur) => (cur[0].lisatud > best[0].lisatud || (cur[0].lisatud === best[0].lisatud && cur[1] > best[1]) ? cur : best))
    : null; // Ilma lisamise kuupäevata ei tõsta midagi esile: kõik on lihtsalt kuupäeva järjekorras.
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
      e.silt ? `            <p class="upcoming-card__place">${esc(e.silt)}</p>` : '',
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

// ---------- Toimunud sündmused: arhiivi leht + avalehe nupud, uusim ees ----------
// Allikas: data/toimunud.json + kalendri sündmused, millel on pilt ja mida arhiivis veel pole.
// Veel toimumata kalendri sündmus pannakse lehele peidetult (data-end); brauser näitab seda ise, kui päev on möödas.
const arch = JSON.parse(readFileSync(join(root, 'data/toimunud.json'), 'utf8'));
const archEvents = Array.isArray(arch.sundmused) ? arch.sundmused : fail('toimunud.json: "sundmused" peab olema loend');
const slug = (u) => String(u ?? '').replace(/^(\.\.\/|\/)?toimunud-sundmused\//, '').replace(/^\.\//, '');
const archived = archEvents.map((a, i) => {
  const where = `toimunud.json sündmus ${i + 1} (${a.pealkiri ?? '?'})`;
  if (!a.pealkiri || !a.url || !a.kuupaev) fail(`${where}: pealkiri, url ja kuupaev on kohustuslikud`);
  parseDate(a.kuupaev, where);
  return { ...a, kuupaev: a.kuupaev.length === 7 ? `${a.kuupaev}-31` : a.kuupaev, archUrl: a.url, homeUrl: `toimunud-sundmused/${a.url}` };
});
const knownSlugs = new Set(archived.map((a) => slug(a.url)));
const fromCalendar = indexed
  .filter(([e]) => e.kuupaev && e.pilt && ['moodunud', 'tulevane'].includes(e.jaotis) && !(e.link?.url && knownSlugs.has(slug(e.link.url))))
  .map(([e, i]) => {
    const where = `sündmus ${i + 1} (${e.pealkiri})`;
    const a = parseDate(e.kuupaev, where);
    const abs = e.link?.url?.startsWith('../') ? `/${e.link.url.slice(3)}` : e.link?.url || '/kalender/';
    return {
      pealkiri: e.pealkiri,
      lyhinimi: e.pealkiri,
      ikoon: 'fa-calendar-check',
      kuupaev: endOf(e),
      kuupaev_tekst: a.d === null ? `${KUUD[a.mo - 1]} ${a.y}` : `${a.d}. ${KUUD[a.mo - 1]} ${a.y}`,
      pilt: fileUrl(e.pilt.fail, where),
      pilt_alt: e.pilt.kirjeldus || e.pealkiri,
      kirjeldus: e.kirjeldus,
      lingi_tekst: e.link?.tekst?.replace(/\s*→\s*$/, '') || 'Vaata kalendris',
      archUrl: abs,
      homeUrl: abs,
      pending: section(e) !== 'moodunud',
    };
  });
const pastAll = [...archived, ...fromCalendar].sort((a, b) => b.kuupaev.localeCompare(a.kuupaev));
const pendAttr = (a) => (a.pending ? ` data-end="${esc(a.kuupaev)}" style="display:none"` : '');
// Näitab läbi saanud peidetud kirjed, sorteerib uusima ette ja jätab alles kuni max kirjet.
const pastScript = (sel, max) =>
  `<script>(function(){var t=new Date(),d=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'),g=document.currentScript.parentNode,n=0;` +
  `[].slice.call(g.querySelectorAll('${sel}')).sort(function(a,b){return a.getAttribute('data-date')<b.getAttribute('data-date')?1:-1;}).forEach(function(c){var e=c.getAttribute('data-end');if(e&&e<d)c.style.display='';if(c.style.display!=='none'){n++;if(${max}&&n>${max})c.style.display='none';}g.insertBefore(c,document.currentScript);});})();</script>`;

if (archiveTarget) {
  const cards = pastAll.map((a) =>
    [
      `          <a href="${esc(a.archUrl)}" class="archive-card reveal" data-date="${esc(a.kuupaev)}"${pendAttr(a)}>`,
      a.pilt ? `            <img src="${esc(a.pilt)}" alt="${esc(a.pilt_alt || a.pealkiri)}" loading="lazy">` : '',
      `            <div class="archive-card__body">`,
      `              <span class="eyebrow">${esc(a.kuupaev_tekst || a.kuupaev)}</span>`,
      `              <h2>${esc(a.pealkiri)}</h2>`,
      a.kirjeldus ? `              <p>${esc(a.kirjeldus)}</p>` : '',
      `              <span class="tl-link">${esc(a.lingi_tekst || 'Vaata lähemalt')} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>`,
      `            </div>`,
      `          </a>`,
    ].filter(Boolean).join('\n'),
  );
  replaceBetween(archiveTarget, '<!-- ARHIIV:START -->', '<!-- ARHIIV:END -->', [...cards, `          ${pastScript('.archive-card', 0)}`].join('\n'));
  console.log(`arhiiv: ${pastAll.length} sündmust (uusim „${pastAll.find((a) => !a.pending)?.pealkiri ?? '-'}“) → ${archiveTarget}`);
}

if (homeTarget) {
  // Avalehel 3 viimati toimunud sündmust (peidetud tulevased tulevad juurde, kui päev möödub).
  const shown = [...pastAll.filter((a) => !a.pending).slice(0, 3), ...pastAll.filter((a) => a.pending)];
  const btns = shown.map(
    (a) => `          <a href="${esc(a.homeUrl)}" class="btn btn--primary" data-date="${esc(a.kuupaev)}"${pendAttr(a)}><i class="fa-solid ${esc(a.ikoon || 'fa-calendar-check')}" aria-hidden="true"></i> ${esc(a.lyhinimi || a.pealkiri)}</a>`,
  );
  replaceBetween(
    homeTarget,
    '<!-- TOIMUNUD:START -->',
    '<!-- TOIMUNUD:END -->',
    [...btns, `          ${pastScript('.btn--primary', 3)}`, `          <a href="toimunud-sundmused/" class="btn btn--ghost"><i class="fa-solid fa-folder-open"></i> Kõik toimunud sündmused</a>`].join('\n'),
  );
  console.log(`avaleht: toimunud ${shown.filter((a) => !a.pending).map((a) => a.lyhinimi).join(', ')} → ${homeTarget}`);
}
