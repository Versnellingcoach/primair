// Maakt schermafbeeldingen voor visuele review (alleen in CI).
// De afbeeldingen komen als artifact beschikbaar en worden ook als base64 gelogd.
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const pages = (process.env.PAGES || "index,aanbod,aanbod/projecten-versnellen,aanbod/organisaties-versterken,aanbod/opleiden-en-trainen,subsidie,contact,cases,cases/rucphen-noordwest,cases/blossem,team,team/paul,team/nora").split(",");
const viewports = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobiel", width: 390, height: 844 },
];
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch();
for (const vp of viewports) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  for (const p of pages) {
    await page.goto(`http://localhost:4321/${p}.html`, { waitUntil: "networkidle" });
    // Lazy-loaded afbeeldingen laden: scroll de hele pagina door.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle");
    // Elementen die buiten het scherm uitsteken (horizontale scroll) melden.
    const breed = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth <= w) return [];
      return [...document.querySelectorAll("body *")]
        .filter((el) => el.getBoundingClientRect().right > w + 1 && getComputedStyle(el).position !== "fixed" && !el.closest(".marquee"))
        .slice(0, 8)
        .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")} (${Math.round(el.getBoundingClientRect().right)}px)`);
    });
    if (breed.length) console.log(`OVERFLOW ${p} ${vp.name}: ${breed.join(" | ")}`);
    const file = `screenshots/${p.replace(/\//g, "_")}-${vp.name}.jpg`;
    await page.screenshot({ path: file, fullPage: true, type: "jpeg", quality: 55 });
    if (process.env.LOG_BASE64 !== "0") {
      console.log(`=====BEGIN ${file}=====`);
      console.log(readFileSync(file).toString("base64"));
      console.log(`=====END ${file}=====`);
    }
  }
  await ctx.close();
}

// Interactietests: menu, submenu, uitklapblokken, praktijkvoorbeeld, onderwerpkeuze op /contact, bel- en mailknoppen en doorverwijzingen.
const fouten = [];
const check = (ok, wat) => { console.log(`${ok ? "CHECK OK  " : "CHECK FOUT"} ${wat}`); if (!ok) fouten.push(wat); };
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:4321/index.html", { waitUntil: "networkidle" });
  const btn = page.locator(".nav-sub-btn");
  await btn.click();
  check(await page.locator(".nav-sub").isVisible() && (await btn.getAttribute("aria-expanded")) === "true", "desktop: submenu Aanbod opent met de knop");
  await page.keyboard.press("Escape");
  check((await btn.getAttribute("aria-expanded")) === "false", "desktop: submenu sluit met Escape");
  await page.locator(".nav-groep > a").hover();
  check(await page.locator(".nav-sub").isVisible(), "desktop: submenu opent bij hover");
  check((await page.locator(".aanbod-kaart").count()) === 3, "homepage: drie aanbodkaarten");
  // Wat levert versnellen op? (vervangt de rekentool; anker #rekentool blijft)
  check(await page.locator("#rekentool").count() === 1, "homepage: anker #rekentool bestaat nog");
  check((await page.locator("#rekentool a.btn").getAttribute("href")) === "/contact?onderwerp=project", "praktijkvoorbeeld: knop Bespreek uw project naar Contact");
  check(await page.locator("[data-calc], [data-placeholder], .ph-inline").count() === 0, "homepage: geen rekentool of invulblokken meer");
  // Teller telt op naar het eindgetal; meldingsblok workshop verschijnt, linkt naar de trainingspagina en sluit met het kruisje
  const tel = page.locator("[data-tel]");
  await page.waitForFunction(() => { const el = document.querySelector("[data-tel]"); return el && el.textContent === el.dataset.tel; }, null, { timeout: 6000 }).catch(() => {});
  check((await tel.textContent()) === (await tel.getAttribute("data-tel")), `homepage: teller eindigt op ${await tel.getAttribute("data-tel")}`);
  const melding = page.locator("[data-melding]");
  const meldingTot = await melding.getAttribute("data-tot");
  if (new Date().toISOString().slice(0, 10) < meldingTot) {
    check(await melding.isHidden(), "meldingsblok: niet over de tellerkaart zolang die in beeld is");
    await page.evaluate(() => window.scrollTo(0, 1200));
    await melding.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
    check(await melding.isVisible(), "homepage: meldingsblok workshop verschijnt");
    check((await melding.locator("a.btn").getAttribute("href")) === "/aanbod/opleiden-en-trainen#workshop", "meldingsblok: link naar de workshop");
    await melding.locator(".melding-sluit").click();
    check(await melding.isHidden(), "meldingsblok: sluit met het kruisje");
  }
  // Contact: één onderwerpkeuze, voorkeuze via ?onderwerp=, een keuze opent geen mail
  await page.goto("http://localhost:4321/contact.html?onderwerp=training", { waitUntil: "networkidle" });
  const sel = page.locator("#onderwerp");
  const mailKnop = page.locator("[data-onderwerp-mail]:visible");
  check((await sel.inputValue()) === "training", "contact: ?onderwerp=training kiest het onderwerp vooraf");
  check(decodeURIComponent(await mailKnop.getAttribute("href")).includes("opleiden en trainen"), "contact: Mail ons krijgt het onderwerp training");
  const urlVoor = page.url();
  await sel.selectOption("subsidie");
  check(page.url() === urlVoor && decodeURIComponent(await mailKnop.getAttribute("href")).includes("Subsidievraag"), "contact: keuze wijzigt alleen de mailknop");
  check((await page.locator('main a[href^="mailto:"].btn:visible').count()) === 1, "contact: één zichtbare mailknop in plaats van zes");
  await page.goto("http://localhost:4321/contact.html?onderwerp=workshop", { waitUntil: "networkidle" });
  check((await sel.inputValue()) === "workshop" && decodeURIComponent(await mailKnop.getAttribute("href")).includes("Workshop versnellingsaanpak"), "contact: ?onderwerp=workshop kiest de workshop vooraf");
  // Uitklapblokken met toetsenbord
  await page.goto("http://localhost:4321/aanbod/projecten-versnellen.html", { waitUntil: "networkidle" });
  const sum = page.locator("details.uitklap summary").first();
  await sum.focus();
  await page.keyboard.press("Enter");
  check(await page.locator("details.uitklap").first().evaluate((d) => d.open), "uitklapblok opent met Enter");
  await page.locator("details.uitklap summary").nth(1).click();
  check(await page.locator("details.uitklap").nth(1).evaluate((d) => d.open), "uitklapblok opent met klik");
  check((await page.locator("details.uitklap").count()) === 2, "meer dan woningbouw: alleen uitgewerkte terreinen als uitklapblok");
  // Doorverwijzing met anker
  await page.goto("http://localhost:4321/aanpak.html#breder");
  await page.waitForURL(/projecten-versnellen/);
  check(page.url().endsWith("#breder"), `/aanpak#breder → ${page.url()}`);
  await page.goto("http://localhost:4321/trainingen.html#inhousetraining");
  await page.waitForURL(/opleiden-en-trainen/);
  check(page.url().endsWith("#inhousetraining"), `/trainingen#inhousetraining → ${page.url()}`);
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto("http://localhost:4321/index.html", { waitUntil: "networkidle" });
  await page.locator(".menu-btn").tap();
  check(await page.locator("#hoofdmenu").isVisible(), "mobiel: menu opent");
  check(await page.locator(".nav-sub a").first().isVisible(), "mobiel: onderdelen van Aanbod zichtbaar in het menu");
  await page.screenshot({ path: "screenshots/menu-mobiel.jpg", type: "jpeg", quality: 55 });
  if (process.env.LOG_BASE64 !== "0") {
    console.log("=====BEGIN screenshots/menu-mobiel.jpg=====");
    console.log(readFileSync("screenshots/menu-mobiel.jpg").toString("base64"));
    console.log("=====END screenshots/menu-mobiel.jpg=====");
  }
  await page.locator(".menu-btn").tap();
  await page.goto("http://localhost:4321/aanbod/projecten-versnellen.html#breder", { waitUntil: "networkidle" });
  await page.locator("details.uitklap summary").nth(1).tap();
  check(await page.locator("details.uitklap").nth(1).evaluate((d) => d.open), "mobiel: uitklapblok opent met tikken");
  await page.goto("http://localhost:4321/contact.html", { waitUntil: "networkidle" });
  await page.locator("#onderwerp").selectOption("project");
  check(decodeURIComponent(await page.locator("[data-onderwerp-mail]:visible").getAttribute("href")).includes("Project versnellen"), "mobiel: onderwerp kiezen op /contact");
  await page.locator(".fab-toggle").tap();
  check(await page.locator("#contactpaneel").isVisible(), "mobiel: contactbolletje opent");
  check(/^mailto:/.test(await page.locator('#contactpaneel a[href^="mailto:"]').getAttribute("href")), "mobiel: mailknop in contactpaneel");
  await ctx.close();
}
await browser.close();
if (fouten.length) { console.log(`\n${fouten.length} interactietest(s) mislukt.`); process.exitCode = 1; }
