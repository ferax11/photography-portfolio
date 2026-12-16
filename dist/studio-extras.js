/* FERAX STUDIO — Página Estudio: marcas con las que hemos trabajado y equipo de trabajo.
   Los datos vienen de dist/site-media.js (se editan en el panel → Fotos → Página Estudio). */
(function () {
  "use strict";
  const media = window.FERAX_MEDIA || {};
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  const src = (p) => (/^https?:/.test(p) ? p : encodeURI(p));

  const brands = (media.brands || []).filter((b) => b && (b.name || b.logo));
  const bSec = document.getElementById("studioBrands");
  const bGrid = document.getElementById("brandsGrid");
  if (bSec && bGrid && brands.length) {
    bGrid.innerHTML = brands.map((b) => `<li class="brand-cell${b.light ? " is-light" : ""}">${b.logo
      ? `<img src="${src(b.logo)}" alt="${esc(b.name)}" loading="lazy" decoding="async">`
      : `<span class="brand-word">${esc(b.name)}</span>`}</li>`).join("");
    bSec.hidden = false;
  }

  const gear = (media.gear || []).filter((g) => g && (g.name || g.img));
  const gSec = document.getElementById("studioGear");
  const gGrid = document.getElementById("gearGrid");
  if (gSec && gGrid && gear.length) {
    gGrid.innerHTML = gear.map((g) => `<figure class="gear-card">
      <div class="gear-ph">${g.img ? `<img src="${src(g.img)}" alt="${esc(g.name)}" loading="lazy" decoding="async">` : ""}</div>
      <figcaption><strong>${esc(g.name)}</strong>${g.desc ? `<span>${esc(g.desc)}</span>` : ""}</figcaption></figure>`).join("");
    gSec.hidden = false;
  }
})();
