# Lasila Kogukonnaportaal — Avaleht

Lasila küla kogukonnaportaali avaleht, mis tutvustab MTÜ Lasila Küla tegevust ja viib edasi toimunud sündmuste arhiivi ning ürituste kalendrisse. Staatiline sait (HTML/CSS/JS).

Tuleviku plaanid (sh automaatne sündmuste vahetus avalehel) on kirjas failis [ROADMAP.md](ROADMAP.md).

Ürituste kalender: `/kalender/`. **Kalendri sündmused on failis `data/sundmused.json`** (seda muudab haldusplatvorm haldus.hansaweb.ee). Build (`scripts/render-kalender.mjs`) ehitab sellest kalendri lehe osa märgendite `SUNDMUSED:START/END` vahel; nädalapäevad arvutatakse kuupäevast. Ära muuda seda osa `kalender/index.html` failis käsitsi, muuda JSON-faili. Kohalikult: `node scripts/render-kalender.mjs`. Tulevased plaanid on eespool ja möödunud kuupäevad eraldi allosas. Sügisüritus on säilitatud 17.10.2026 varasema plaanina, tegelikku toimumist kinnitamata. Sügisüritus ja talvepidu on märgitud MTÜ siseüritustena; kevadmatk on kogukonna üritus. Kalendri stiilid: `css/kalender-20260907.css`.

**Toimunud sündmused** (arhiivileht `/toimunud-sundmused/` ja avalehe „Toimunud sündmused“ nupud) ehitatakse failist `data/toimunud.json` märgendite `ARHIIV:START/END` ja `TOIMUNUD:START/END` vahele. Järjekord tuleb kuupäevast, uusim ees; avalehel 3 viimast. Kalendri sündmus, millel on pilt ja mida arhiivis pole, liigub arhiivi ja avalehele ise, kui selle päev on möödas (ka ilma uue ehituseta). Kalendri „Möödunud kuupäevad“ on samuti uusim ees. Uue alamlehega arhiivisündmuse lisamiseks lisa kirje `data/toimunud.json` faili, mitte HTML-i.

## Valmis funktsioonid (MVP)

- **Hero-bänner** — kogukonna tutvustus ja CTA-nupud kalendrisse ning arhiivi
- **Projektid** — `/projektid/`: Lasila Kuivati lauatenniselaudade projektiteade koos rahastuse ja toetajate logodega; link avalehel, menüüdes ja jalustes
- **Lasila Bürger 2026 alamleht** — kokkuvõte, meediakajastus ja galerii
- **Sushi Battle 2026 alamleht** — kokkuvõte, plakat ja galerii (`images/lasila-sushi-battle-2026/`)
- **Unustatud mõisad 2026 alamleht** — kokkuvõte ja plakat (galerii saab hiljem lisada)
- **Lasila kogukonna sektsioon** — püsiv tutvustustekst ja foto (jääb lehele ka siis, kui üritusi pole)
- **Toimunud sündmused** — eraldi arhiivileht sündmuste kaartidega; septembri Rein Siku kohtumise ja viktoriinisarja avaloengu teated koos algsete plakatitega on arhiivis, avalehelt eemaldatud 28.10.2026
- **Jaanituli 2026 alamleht** — kokkuvõte, toimunud kava, toetajate tänu ja pildigalerii koos lightbox-vaaturiga
- **Viitna matka 2026 alamleht** — kokkuvõte ja plakat (galerii saab hiljem lisada)
- **Annetuse plokk** — IBAN + kopeerimisnupp
- **Jalus** — kontaktid ja kiirlingid
- **SEO / OG** — meta tagid ja struktuurandmed sotsiaalmeedia jagamiseks
- Animatsioonid: scroll-reveal, sujuvad üleminekud
- Täielikult responsiivne (mobiil / tahvel / desktop)

## Lehe struktuur

| Sektsioon | Ankur |
|-----------|-------|
| Hero | `#hero` |
| Lasila kogukond | `#kogukond` |
| Toimunud sündmused | `#toimunud-sundmused` |
| Annetus | `#annetus` |

Toimunud sündmuste alamlehed:

| Leht | URL |
|------|-----|
| Arhiiv | `/toimunud-sundmused/` |
| Kohtumine Rein Sikuga | `/toimunud-sundmused/kohtumine-rein-sikuga-2026/` |
| Viktoriinisarja avaloeng | `/toimunud-sundmused/viktoriinisarja-avaloeng-2026/` |
| Lasila Bürger 2026 | `/toimunud-sundmused/lasila-burger-2026/` |
| Unustatud mõisad 2026 | `/toimunud-sundmused/unustatud-moisad-2026/` |
| Taimetarkuste matk Viitna 2026 | `/toimunud-sundmused/taimetarkuste-matk-viitna-2026/` |
| Lasila Jaanituli 2026 | `/toimunud-sundmused/lasila-jaanituli-2026/` |

„Unustatud mõisad 2026“ külastuspäevade allikas on algne Lasila plakat `images/unustatud-moisad-2026-poster.png`: 4.–5. ja 18.–19. juuli ning 8. august 2026. Lehel kuvatakse need plakatil märgitud päevadena, mitte kõigi päevade tegeliku toimumise uue kinnitusena. 4. juuli kontserti Lasila mõisas kirjeldab ka [korraldaja sündmuse leht](https://kammermuusikud.ee/syndmused/suvefestival-2026-merle-silmato-diana-liiv-lasila). Kuupäevad ühtlustatud 31.10.2026.

## Disain

Projektide teate stiilid: `css/projektid-20261028.css`. KOP-i algne vektorlogo: `images/kop-logo.svg` (kasutaja antud fail). Rakvere valla vapp: `images/rakvere-valla-vapp.png` (1062 × 1200 px), alla laaditud 28.10.2026 [valla ametlikult sümboolikalehelt](https://rakverevald.ee/vald-kontakt-ja-uudised/kontakt-ja-info/sumboolika/), [originaalfail](https://rakverevald.ee/wp-content/uploads/2026/03/rakverevald_vapp_1150x1300.PNG.png). Varasem `logo-rakvere-vald.png` on teiste lehtede jaoks säilitatud.

- Värvid: lõke-oranž `#E8541E`, öösinine `#0E1726`, soe kreem `#FBF6EE`, maastiku-roheline `#2E5E3A`
- Fondid: Sora (pealkirjad) + Inter (sisu), Google Fonts
- Ikoonid: Font Awesome 6
- Favicon: `favicon.svg` (lõketema)

## Kontakt ja annetus

- **Saaja:** MTÜ Lasila Küla
- **Annetuste IBAN:** EE97 1010 0119 7394 2229
- **Selgitus:** Kogukonna tegevused
- **E-post:** lasilakyla@gmail.com
- **Veeb:** www.lasila.ee
- **Facebook:** MTÜ Lasila Küla

## Failistruktuur

```
index.html
favicon.svg
ROADMAP.md
css/style-20260820.css   # aktiivne stiilifail
js/main-20260820.js      # aktiivne skript (countdown, lightbox jm)
toimunud-sundmused/
  index.html
  lasila-burger-2026/
    index.html
  unustatud-moisad-2026/
    index.html
  taimetarkuste-matk-viitna-2026/
    index.html
  lasila-jaanituli-2026/
    index.html
images/
  lasila-burger-hero.jpg         # Bürgeri päikeseloojangu taust (arhiiv)
  lasila-burger-2026-poster.png # Bürgeri plakat (arhiiv)
  lasila-burger-2026/           # Bürgeri galerii thumb/full WebP
  unustatud-moisad-2026-poster.png # Unustatud mõisad plakat (arhiiv)
  kogukond.jpg          # kogukonna sektsiooni foto
  viitna-matk-poster.png # Viitna matka plakat (arhiiv)
  jaanitule-lokke.jpg   # jaanipäeva galerii
  mois-peahoone.jpg     # mõisa sektsioon
  logo-*.png|jpg        # toetajate logod
  ...                   # varupildid
```

## Avaldamine

1. Pushi muudatused GitHubi (`main` haru).
2. Hostinger deploy'ib automaatselt GitHubist (kui webhook on seadistatud).
3. Kontrolli live leht: https://www.lasila.ee

### Cloudflare Pages (kolimine käib, detsember 2026)

Sait kolib Hostingerist Cloudflare Pages'i. Seni, kuni domeen pole üle viidud, töötab live leht Hostingeris edasi.

- Build command: `bash scripts/build-pages.sh`
- Build output directory: `dist`
- `main` = toodang, iga teine haru saab automaatse eelvaate URL-i (`<haru>.<projekt>.pages.dev`).
- `scripts/build-pages.sh` kopeerib avaliku saidi kausta `dist/` ja jätab välja `docs/`, `tests/`, `scripts/`, README, ROADMAP ja punktiga algavad failid.
- Cache-päised on failis `_headers` (Cloudflare'i vaste `.htaccess`'ile). Uus avalik ülemkaust lisandub automaatselt, arendusele mõeldud kaust tuleb lisada skripti välistuste hulka.

## Kohalik testimine

Ava `index.html` brauseris või kasuta lihtsat staatilist serverit:

```bash
python3 -m http.server 8080
```

Seejärel ava http://localhost:8080

## Muudatused ja deploy

Enne iga avaldamist vaata üle kogu saidi nähtav sisu, mitte ainult muudetud plokk: avaleht, kalender, projektid, arhiiv ja kõik sündmuste alamlehed. Kontrolli kuupäevi, nädalapäevi, sündmuste staatust, tulevikuvormis lubadusi, linke ja pilte. Hoia tulevased plaanid ja möödunud kuupäevad kalendris eraldi. Möödunud plaanitud kuupäev ei kinnita tegelikku toimumist. Eelista suhtelistele ajamäärustele konkreetset kuud ja aastat. Kontrolli muudetud lehti arvuti- ja telefonivaates ning pärast avaldamist ka avalikul veebilehel.

Live leht kasutab versioonitud asset-faile:

```html
<link rel="stylesheet" href="css/style-20260820.css" />
<script src="js/main-20260820.js"></script>
```

See murrab Hostingeri/CDN-i vana cache'i ning töötab ka lokaalselt
(topeltklõps `index.html`-il). Kui CSS-i või JS-i oluliselt muudad, tee uus
failinimi (nt `style-20260801.css`) ja uuenda viiteid kõigil HTML-lehtedel.

Seejärel tee `git add . && git commit && git push`. Kui brauser ikka näitab vana
versiooni, tee kõva värskendus: `Cmd + Shift + R`.
