/*
  FERAX STUDIO — Formato de dist/data.js y dist/site-media.js (las listas de fotos del sitio).
  Lo usan el servidor local (tools/media-store.js) y el panel publicado, para escribir siempre igual.
  Cada archivo lleva un número de versión (rev). Al guardar desde el panel, el navegador del dueño
  guarda un "borrador" con la misma versión y lo usa mientras GitHub publica el cambio (1–2 min).
*/
(function (root) {
  const DRAFT_KEY = "ferax.siteDraft";
  const list = (arr, indent) => arr.map((p) => `${indent}${JSON.stringify(p)}`).join(",\n");

  function dataText(data, rev) {
    const body = Object.entries(data.categoryFolders)
      .map(([cat, arr]) => `  ${JSON.stringify(cat)}: [\n${list(arr, "    ")}\n  ]`).join(",\n");
    return `const categoryFolders = {\n${body}\n};\n\nconst aboutImages = [\n${list(data.aboutImages, "  ")}\n];\n
/* Borrador del panel (solo en el navegador del dueño, mientras se publica el cambio). */
(function () {
  try {
    var d = JSON.parse(localStorage.getItem(${JSON.stringify(DRAFT_KEY)}) || "null");
    if (!d || !d.data || !(d.rev > ${Number(rev) || 0})) return;
    Object.keys(categoryFolders).forEach(function (k) { delete categoryFolders[k]; });
    Object.assign(categoryFolders, d.data.categoryFolders);
    aboutImages.length = 0;
    Array.prototype.push.apply(aboutImages, d.data.aboutImages || []);
  } catch (e) { /* sin borrador */ }
})();
`;
  }

  function mediaText(media, rev) {
    return `/* Generado por el panel interno (Fotos). Puedes editarlo a mano, pero el panel lo reescribe. */
window.FERAX_MEDIA = ${JSON.stringify(media, null, 2)};
(function () {
  try {
    var d = JSON.parse(localStorage.getItem(${JSON.stringify(DRAFT_KEY)}) || "null");
    if (d && d.media && d.rev > ${Number(rev) || 0}) window.FERAX_MEDIA = d.media;
  } catch (e) { /* sin borrador */ }
})();
if (window.FERAX_MEDIA.radius != null) {
  document.documentElement.style.setProperty("--photo-radius", window.FERAX_MEDIA.radius + "px");
}
`;
  }

  const revOf = (text) => { const m = /d\.rev > (\d+)/.exec(text || ""); return m ? Number(m[1]) : 0; };
  const noStore = { getItem: () => null };

  function parseData(text) {
    return new Function("localStorage", `${text}\n;return { categoryFolders: categoryFolders, aboutImages: aboutImages };`)(noStore);
  }
  function parseMedia(text) {
    const w = {};
    new Function("window", "document", "localStorage", text)(w, { documentElement: { style: { setProperty() {} } } }, noStore);
    return w.FERAX_MEDIA || {};
  }

  const api = { DRAFT_KEY, dataText, mediaText, parseData, parseMedia, revOf };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FeraxSiteData = api;
})(typeof window !== "undefined" ? window : this);
