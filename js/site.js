// Versnellingscoach: doorverwijzing, menu, contactbolletje, kopieerknoppen, teller en meldingsblok op de homepage
// en onderwerpkeuze op /contact.
// Geen externe afhankelijkheden, geen netwerkverkeer, geen opslag.
(function () {
  "use strict";

  /* Verhuisde pagina (/aanpak, /trainingen): doorsturen met behoud van #anker. Op Vercel gebeurt dit al met een 301. */
  var door = document.querySelector("[data-doorverwijzing]");
  if (door) { window.location.replace(door.href + window.location.hash); return; }

  /* Submenu Aanbod (desktop): openen met de knop, sluiten met Escape of klik erbuiten */
  var groepen = document.querySelectorAll("[data-nav-groep]");
  function sluitGroepen(behalve) {
    groepen.forEach(function (g) {
      if (g === behalve) return;
      g.classList.remove("open");
      var b = g.querySelector(".nav-sub-btn");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  groepen.forEach(function (g) {
    var b = g.querySelector(".nav-sub-btn");
    if (!b) return;
    b.addEventListener("click", function () {
      var open = !g.classList.contains("open");
      sluitGroepen(g);
      g.classList.toggle("open", open);
      b.setAttribute("aria-expanded", String(open));
    });
    g.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && g.classList.contains("open")) { sluitGroepen(); b.focus(); e.stopPropagation(); }
    });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest("[data-nav-groep]")) sluitGroepen(); });

  /* Menu op kleine schermen */
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("hoofdmenu");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
    });
  }

  /* Contactbolletje */
  var fabBtn = document.querySelector(".fab-toggle");
  var fabPanel = document.getElementById("contactpaneel");
  function closeFab(focus) {
    if (!fabPanel || fabPanel.hidden) return;
    fabPanel.hidden = true;
    fabBtn.setAttribute("aria-expanded", "false");
    if (focus) fabBtn.focus();
  }
  if (fabBtn && fabPanel) {
    fabBtn.addEventListener("click", function () {
      fabPanel.hidden = !fabPanel.hidden;
      fabBtn.setAttribute("aria-expanded", String(!fabPanel.hidden));
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeFab(true); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".fab")) closeFab(false); });
  }

  /* Kopieerknoppen */
  function toast(msg) {
    var t = document.createElement("div");
    t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (!b) return;
    var text = b.getAttribute("data-copy");
    function fallback() {
      var el = b.previousElementSibling;
      var r = document.createRange(); r.selectNodeContents(el);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      toast("Geselecteerd. Kopieer met Ctrl+C of Cmd+C.");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast("Gekopieerd"); }, fallback);
    } else { fallback(); }
  });

  var rustig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Teller op de homepage: telt bij binnenkomst op van 0 naar data-tel. In de HTML staat het eindgetal al,
     dus zonder JavaScript of met "beweging beperken" blijft dat gewoon staan. */
  document.querySelectorAll("[data-tel]").forEach(function (el) {
    var doel = parseInt(el.getAttribute("data-tel"), 10);
    if (!doel || rustig || !window.requestAnimationFrame || el.offsetParent === null) return;
    var duur = 2400, begin = null;
    el.textContent = "0";
    function stap(t) {
      if (begin === null) begin = t;
      var p = Math.min((t - begin) / duur, 1);
      el.textContent = String(Math.round(doel * (1 - Math.pow(1 - p, 3)))); // snel beginnen, rustig uitlopen
      if (p < 1) window.requestAnimationFrame(stap);
    }
    setTimeout(function () { window.requestAnimationFrame(stap); }, 700);
  });

  /* Meldingsblok rechtsonder (homepage), tot de datum in data-tot. Op grote schermen verschijnt het pas als de
     tellerkaart in de hero uit beeld is gescrold (het zou die anders afdekken) en verdwijnt het weer als die
     terugkomt; op kleine schermen (geen tellerkaart) kort na binnenkomst. Sluiten met het kruisje of Escape
     is definitief voor dit paginabezoek; er wordt niets opgeslagen. */
  var melding = document.querySelector("[data-melding]");
  if (melding) {
    var tot = melding.getAttribute("data-tot");
    var nu = new Date();
    var vandaag = nu.getFullYear() + "-" + ("0" + (nu.getMonth() + 1)).slice(-2) + "-" + ("0" + nu.getDate()).slice(-2);
    var gesloten = false;
    var toonMelding = function () {
      if (gesloten || !melding.hidden) return;
      melding.hidden = false;
      window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { melding.classList.add("zichtbaar"); }); });
    };
    var verbergMelding = function () {
      var hadFocus = melding.contains(document.activeElement);
      melding.classList.remove("zichtbaar"); melding.hidden = true;
      if (hadFocus && fabBtn) fabBtn.focus();
    };
    var sluitMelding = function () { gesloten = true; verbergMelding(); };
    if (!tot || vandaag < tot) {
      var kaart = document.querySelector(".hero-card");
      if (kaart && kaart.offsetParent !== null && "IntersectionObserver" in window) {
        new IntersectionObserver(function (items) {
          if (items[0].isIntersecting) verbergMelding(); else toonMelding();
        }).observe(kaart);
      } else {
        setTimeout(toonMelding, rustig ? 0 : 2800);
      }
      melding.querySelector(".melding-sluit").addEventListener("click", sluitMelding);
      melding.addEventListener("keydown", function (e) { if (e.key === "Escape") { sluitMelding(); e.stopPropagation(); } });
      if (fabBtn) fabBtn.addEventListener("click", sluitMelding);
    }
  }

  /* Contact: één onderwerpkeuze en één knop "Mail ons". ?onderwerp=<id> kiest vooraf. Een keuze opent nog geen mail. */
  var keuze = document.querySelector("[data-onderwerp-keuze]");
  if (!keuze) return;
  var select = keuze.querySelector("select");
  var knoppen = keuze.querySelectorAll("[data-onderwerp-mail]");
  function toonKnop() {
    var gekozen = select.value;
    var gevonden = false;
    knoppen.forEach(function (k) { if (k.getAttribute("data-onderwerp-mail") === gekozen) gevonden = true; });
    knoppen.forEach(function (k) { k.hidden = k.getAttribute("data-onderwerp-mail") !== (gevonden ? gekozen : ""); });
  }
  var gevraagd = new URLSearchParams(window.location.search).get("onderwerp");
  if (gevraagd) {
    for (var i = 0; i < select.options.length; i++) { if (select.options[i].value === gevraagd) { select.selectedIndex = i; break; } }
  }
  select.addEventListener("change", toonKnop);
  toonKnop();
})();
