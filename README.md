# versnellingscoach.nl

Website van Versnellingscoach, een merk van Silver Power. Gebouwd met [Astro](https://astro.build) als volledig statische site, gehost op Vercel.

## Hoe het werkt

- **GitHub is de enige bron.** Elke wijziging op `main` wordt door Vercel automatisch gebouwd en gepubliceerd.
- **Wijzigen kan in de browser.** Er is geen software op je pc nodig. Open de repo op github.com en druk op `.` (punt) voor een editor in de browser, of bewerk één bestand via het potloodicoon.
- **Werk via een branch.** Elke branch en pull request krijgt van Vercel een eigen preview-link om te controleren. Pas na een groene controle gaat het naar `main`.

## Waar staat wat

| Wat je wilt wijzigen | Bestand |
|---|---|
| Telefoon, e-mail, adres, KvK, links, video's (`videos`) | `src/data/site.json` |
| Team (voornaam, rol, ervaring) | `src/data/coaches.json` + portret in `src/assets/coaches/<slug>.jpg` |
| Logo's in de schuivende banner | `src/data/klanten.json` + bestand in `public/logos/` |
| Cases (met `"detail": true` krijgt een case een eigen pagina) | `src/data/cases.json` |
| Profieltekst coaches (intro, achtergrond, expertise, projecten, quote, LinkedIn) | `src/data/coaches.json` |
| Drie onderdelen van het aanbod (kaarten, menu, footer) | `src/data/aanbod.json` |
| Blok "Wat levert versnellen op?" op home: praktijkcase en rekenvoorbeeld (enige tijdwinstclaim) | `src/data/tijdwinst.json` |
| Bronlinks op /subsidie (subsidieadvies: landelijk, provinciaal, kennis; geen bedragen of termijnen) | `src/data/regelingen.json` |
| Toepassingsgebieden "Meer dan woningbouw" (uitklapbaar zodra opgave én bijdrage zijn ingevuld) | `src/data/toepassingen.json` |
| Credits onderaan (Silver Power, Van Gestel Digitaal) | `src/data/site.json` → `credits` |
| Workshop versnellingsaanpak (tekst, data, prijs) op /aanbod/opleiden-en-trainen; het meldingsblok op home verdwijnt vanzelf vanaf `meldingTot` | `src/data/workshop.json` |
| Teller "woningen in een hogere versnelling" op home (telt op van 0) | `src/pages/index.astro` → `woningen` |
| Concepten overige trainingsvormen (nu niet gepubliceerd) | `src/data/trainingen.json` |
| Onderwerpen van de keuzelijst op /contact (`?onderwerp=` kiest vooraf) | `src/data/site.ts` → `onderwerpen` |
| Teksten per pagina | `src/pages/*.astro` |
| Kleuren, lettertype, opmaak | `src/styles/global.css` |
| Security headers | `vercel.json` |

Oude adressen: `/aanpak` en `/trainingen` sturen op Vercel met een 301 door naar `/aanbod/projecten-versnellen` en `/aanbod/opleiden-en-trainen` (`vercel.json`). De pagina's zelf verwijzen in de demo door met behoud van het #anker.

Een coach toevoegen: zet een portret als `src/assets/coaches/<slug>.jpg` en voeg een regel toe aan `coaches.json` met dezelfde `slug`. Astro maakt er automatisch AVIF- en WebP-versies in de juiste maten van.

## Invulblokken

Lege velden worden niet getoond: een profiel- of caseonderdeel verschijnt pas als het bijbehorende veld in de data-bestanden is ingevuld. `npm run check` faalt als er toch nog een invulblok ("Plaatsen tekst" / "Plaatsen foto") op de site staat. Een coach zonder profieltekst, projecten of video krijgt op /team een kaart met een link naar Contact.

## Beeld zonder bevestigde toestemming

Klantlogo's en de video verschijnen alleen op Vercel-previews (die zijn afgeschermd) zolang in de data `"toestemming": false` staat. Bij een productiebuild worden ze niet getoond en ook niet meegepubliceerd. Zet de vlag op `true` zodra de toestemming binnen is.

De sfeerbeelden in `src/assets/sfeer/` zijn illustratief en tonen geen specifieke projecten.

## Zoekmachines

De site staat standaard op **noindex**: Google indexeert niets, ook de productieomgeving niet. Indexeren gaat pas aan als in Vercel de omgevingsvariabele `ALLOW_INDEXING=true` is gezet voor Production. Previews blijven altijd op noindex.

Na livegang:

1. Zet `ALLOW_INDEXING=true` in Vercel (Settings → Environment Variables → Production) en deploy opnieuw.
2. Koppel Google Search Console en Bing Webmaster Tools en dien `https://versnellingscoach.nl/sitemap-index.xml` in.

## Controles

Bij elke push en pull request draait GitHub Actions:

- **Build en controle:** bouwt de site en controleert met `scripts/check.mjs` per pagina title, description, één H1, canonical, alt-teksten, interne links en het ontbreken van inline scripts en styles (nodig voor de strikte CSP). Openstaande inhoud verschijnt als waarschuwing.
- **npm audit:** stopt bij bekende ernstige kwetsbaarheden.
- **Lighthouse:** toegankelijkheid moet minimaal 95 scoren; SEO, best practices en performance worden gemeld.
- **CodeQL:** wekelijkse en per-wijziging codescan.
- **Dependabot:** wekelijkse updates voor npm-pakketten en GitHub Actions.

Na een wijziging in `package.json`: start onder Actions de workflow **Lockfile bijwerken** en open een pull request van de branch `lockfile-bijwerken`.

## Lokaal ontwikkelen (optioneel)

Alleen nodig voor ontwikkelaars: Node 22, dan `npm ci`, `npm run dev` en `npm run build && npm run check`.

## Checklist vóór livegang

- [x] Toestemming logo's opdrachtgevers: getekend bij het afnemen van de opdracht
- [x] Toestemming video: afgestemd met de Provincie Noord-Brabant
- [ ] Privacyverklaring juridisch laten toetsen
- [x] Domein in Vercel: `versnellingscoach.nl` als hoofddomein, `www` met 301 daarnaartoe
- [ ] DNS: DNSSEC aan; SPF `v=spf1 -all` en DMARC `p=reject` als het domein zelf geen mail verstuurt
- [x] `ALLOW_INDEXING=true` in Vercel Production
- [ ] Headers testen op securityheaders.com en developer.mozilla.org/observatory
- [ ] HSTS preload overwegen (hstspreload.org) als alle subdomeinen HTTPS gebruiken

> Lighthouse in CI test de gebouwde bestanden op `localhost`. De SEO-categorie scoort daar lager omdat de pagina's (bewust) op noindex staan en de canonical naar het echte domein wijst. CI controleert daarom de afzonderlijke SEO-onderdelen in plaats van de totaalscore.
