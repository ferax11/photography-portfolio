/* FERAX STUDIO — Cotizador visual por "tomas". El precio solo aparece al final. */
(function () {
  "use strict";

  const CFG = window.FERAX_PRICING;
  const Q = window.FeraxQuote;
  const app = document.getElementById("quoteApp");
  if (!app) return;

  if (!CFG || !Q) {
    app.innerHTML = '<p class="q-error-box">No pudimos cargar el cotizador. Escríbenos por WhatsApp y te ayudamos.</p>';
    return;
  }

  const STORE_KEY = "ferax.quoteDraft.v4";
  const REFS_KEY = "ferax.quoteRefs.v1";
  const MAX_REFS = 8;
  const MAIL_DOMAINS = ["gmail.com", "hotmail.com", "outlook.com", "icloud.com", "yahoo.com"];
  const OUTBOX_KEY = "ferax.quoteOutbox";
  const money = Q.money;
  const reduce = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  const dflt = (list) => ((list || []).find((i) => i.default) || (list || [])[0] || {}).id || "";
  const pad2 = (n) => String(n).padStart(2, "0");
  const joinList = (arr) => (arr.length <= 1 ? arr.join("") : arr.slice(0, -1).join(", ") + " y " + arr[arr.length - 1]);
  const lc = (s) => String(s || "").toLowerCase();
  const CHECK = '<i class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>';
  const ICON_GRID = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const ICON_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ICON_LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1"/></svg>';
  const GALLERY = window.FERAX_QUOTE_GALLERY || {};
  const VIDEOS = typeof categoryVideos !== "undefined" ? categoryVideos : {};

  // Teléfono: código de país (El Salvador por defecto) y guiones automáticos.
  const COUNTRIES = [
    { cc: "503", flag: "🇸🇻", name: "El Salvador", len: 8, mask: [4, 4] },
    { cc: "502", flag: "🇬🇹", name: "Guatemala", len: 8, mask: [4, 4] },
    { cc: "504", flag: "🇭🇳", name: "Honduras", len: 8, mask: [4, 4] },
    { cc: "505", flag: "🇳🇮", name: "Nicaragua", len: 8, mask: [4, 4] },
    { cc: "506", flag: "🇨🇷", name: "Costa Rica", len: 8, mask: [4, 4] },
    { cc: "507", flag: "🇵🇦", name: "Panamá", len: 8, mask: [4, 4] },
    { cc: "52", flag: "🇲🇽", name: "México", len: 10, mask: [3, 3, 4] },
    { cc: "1", flag: "🇺🇸", name: "Estados Unidos o Canadá", len: 10, mask: [3, 3, 4] },
    { cc: "34", flag: "🇪🇸", name: "España", len: 9, mask: [3, 3, 3] },
    { cc: "", flag: "🌐", name: "Otro país", len: 0 },
  ];
  const countryOf = (cc) => COUNTRIES.find((x) => x.cc === cc) || COUNTRIES[COUNTRIES.length - 1];
  function fmtPhone(cc, v) {
    const c = countryOf(cc);
    if (!c.cc) return String(v || "").replace(/[^\d+\s-]/g, "").slice(0, 22);
    let d = String(v || "").replace(/\D/g, "");
    if (d.length > c.len && d.startsWith(c.cc)) d = d.slice(c.cc.length); // lo pegaron con el código
    d = d.slice(0, c.len);
    const parts = []; let i = 0;
    for (const n of c.mask) { if (i >= d.length) break; parts.push(d.slice(i, i + n)); i += n; }
    return parts.join("-");
  }
  const fullPhone = () => (countryOf(state.c.cc).cc ? `+${state.c.cc} ${state.c.p}` : state.c.p.trim());
  const looksLikeMail = (v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(v || "").trim());

  // Explicaciones de cada estilo: qué es y para qué sirve (con fotos reales de ejemplo).
  const STYLE_COPY = {
    ecommerce: {
      what: "El producto solo, sobre fondo blanco puro. Sin props ni ambiente: se ve exactamente lo que se vende, con la misma luz y el mismo ángulo para toda la línea.",
      use: "Tienda en línea, apps de delivery, catálogos, menús digitales y fichas de producto.",
      note: "Se cobra por producto: mientras más productos, menor el precio de cada uno.",
    },
    stilllife: {
      what: "Una escena armada a propósito y sin personas: fondos de color, superficies, props y luz pensados para tu producto. Es el estilo más “de revista”.",
      use: "Campañas, temporadas (Navidad, Día de la Madre), portadas, banners y publicaciones que deben verse premium.",
    },
    lifestyle: {
      what: "El producto en la vida real: servido en la mesa, en manos de alguien o dentro de su espacio. Transmite el momento y la experiencia.",
      use: "Redes sociales, menús, publicidad y contenido que conecta y antoja.",
    },
  };

  // Video: qué es, para qué sirve y un ejemplo en movimiento. "cat" es la pestaña del portafolio (dist/videos.js).
  const VIDEO_INFO = {
    reel: {
      what: "Videos cortos y dinámicos para redes: cortes rápidos, texto en pantalla y música en tendencia. Los grabamos con teléfono o, si buscas una imagen más cuidada, con cámara profesional.",
      use: "Reels, TikToks e historias: el día a día, detrás de cámaras, promociones y lanzamientos.",
      cat: "Contenido",
      orient: "v",
    },
    corp: {
      what: "Una producción más completa: guion, cámara, lentes, iluminación, audio y edición con color. La duración y el estilo se definen según lo que quieras comunicar.",
      use: "Temas corporativos y proyectos que piden más seriedad: videos institucionales, entrevistas, presentación de marca, anuncios y tu página web.",
      preview: "dist/assets/video/corporativo/xplori-preview.mp4",
      cat: "Video",
      orient: "h",
    },
    stopmotion: {
      what: "Animación cuadro por cuadro: movemos el producto unos milímetros, tomamos una foto y repetimos (unas 12 fotos por segundo). Al unirlas, el producto se arma o se mueve solo.",
      use: "Lanzamientos, reels y anuncios cortos que detienen el scroll.",
      preview: "dist/assets/video/stop-motion/crepa-preview.mp4",
      cat: "StopMotion",
      orient: "v",
    },
  };

  // Fotos (o videos) de ejemplo para la galería grande.
  function galleryItems(key) {
    if (key.startsWith("video/")) {
      const info = VIDEO_INFO[key.slice(6)] || {};
      return (VIDEOS[info.cat] || []).map((v) => ({ type: "video", src: v.video, poster: v.poster, sm: v.poster, cap: v.title || "" }));
    }
    return (GALLERY[key] || []).map((src) => ({ type: "img", src, sm: src.replace(/\.jpg$/, "-s.jpg") }));
  }

  const fresh = () => ({
    step: 0,
    services: [],
    svc: {},
    video: {},
    videoN: {},
    videoNone: false,
    usages: [],
    photos: dflt(CFG.photoLevels),
    edit: dflt(CFG.editLevels),
    location: dflt(CFG.locations),
    urgency: dflt(CFG.urgencies),
    place: "",
    placeNotes: "",
    maps: "",
    refLinks: "",
    date: "",
    extras: [],
    extraQty: {},
    videoCam: {},
    extraNotes: {},
    biz: "",
    found: "",
    prefer: "WhatsApp",
    editing: null,
    c: { n: "", b: "", s: "", ns: false, cc: "503", p: "", e: "", m: "" },
    result: null,
  });

  let state = load() || fresh();
  // Imágenes de referencia: se guardan aparte (pesan más) y se envían junto con la cotización.
  let refs = loadRefs();
  // Vista de solo lectura (desde el panel interno): cotizador.html#ver=FXQ1…
  let viewOnly = false;
  function loadRefs() {
    try { return JSON.parse(sessionStorage.getItem(REFS_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveRefs() {
    try { sessionStorage.setItem(REFS_KEY, JSON.stringify(refs)); } catch (e) { /* sin espacio: siguen en memoria */ }
  }
  let errorMsg = "";
  let dir = 1;
  let shellReady = false;
  const seenPack = new Set();

  function load() {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      s.services = (s.services || []).filter((id) => Q.find(CFG.services, id));
      const base = fresh();
      return Object.assign(base, s, { c: Object.assign(base.c, s.c || {}) });
    } catch (e) { return null; }
  }
  function persist() {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* modo privado */ }
  }

  /* ---------- Pasos ---------- */
  const hasStyleStep = (s) => (s.styles || []).length > 1 || Boolean(s.stylingLabel);
  const chosenSvcs = () => state.services.map((id) => Q.find(CFG.services, id)).filter(Boolean);
  // ¿Todo lo elegido está en esta lista? (ej. solo eventos)
  const onlyThese = (ids) => state.services.length > 0 && state.services.every((id) => (ids || []).includes(id));
  const allHave = (flag) => chosenSvcs().length > 0 && chosenSvcs().every((s) => s[flag]);
  const eventOnly = () => onlyThese(["eventos"]);
  const visibleVideoTypes = () => CFG.videoTypes.filter((v) => !(v.notFor && onlyThese(v.notFor)));
  const visibleExtras = () => (CFG.extras || []).filter((x) =>
    (!x.only || x.only.some((id) => state.services.includes(id))) && !(x.notFor && onlyThese(x.notFor)));
  const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);
  // ¿Algún servicio se cobra por tiempo? (si todo es fondo blanco por unidad, no hace falta elegir cantidad de fotos)
  function needsPhotoLevel() {
    return state.services.some((id) => {
      const s = Q.find(CFG.services, id);
      if (s.fixedPhotos) return false; // eventos: las fotos dependen de las horas
      const chosen = ((state.svc[id] || {}).styles || []).map((x) => Q.find(s.styles, x)).filter(Boolean);
      return !chosen.length || chosen.some((x) => !(x.unitPrices || []).length);
    });
  }
  function steps() {
    const list = [{ id: "contact", name: "Tus datos" }, { id: "services", name: "Servicio" }];
    state.services.forEach((id) => {
      const s = Q.find(CFG.services, id);
      list.push({ id: "svc", svc: id, name: s.label });
      if (hasStyleStep(s)) list.push({ id: "style", svc: id, name: "Tipo de fotos" });
    });
    // Las referencias van en el primer paso de "tipo de fotos" (o, si no hay, en el primer servicio).
    const host = list.find((s) => s.id === "style") || list.find((s) => s.id === "svc");
    if (host) host.refs = true;
    list.push({ id: "video", name: "Video" });
    if (!allHave("noUsage")) list.push({ id: "usage", name: "Uso" });
    if (needsPhotoLevel()) list.push({ id: "delivery", name: "Fotos" });
    list.push({ id: "where", name: "Lugar" }, { id: "when", name: "Tiempos" }, { id: "extras", name: "Extras" });
    return list;
  }

  function visibleLocations() {
    return CFG.locations.filter((l) => !l.only || l.only.some((id) => state.services.includes(id)));
  }

  function answers() {
    const locs = visibleLocations();
    const location = locs.some((l) => l.id === state.location) ? state.location : (locs.find((l) => l.default) || locs[0] || {}).id;
    return {
      services: state.services.map((id) => {
        const s = state.svc[id] || {};
        const exact = s.qty === "exact" ? { units: s.units } : {};
        const svc = Q.find(CFG.services, id) || {};
        const txt = String(s.focusText || "").trim();
        // Tipo elegido + lo que escribió (si no está en la lista o quiere agregar algo).
        const pick = s.focus === "Otro" ? (txt ? "Otro: " + txt : "Otro") : [s.focus, txt].filter(Boolean).join(" — ");
        const grp = (svc.focusGroups || []).find((g) => g.id === s.kind);
        const focus = svc.focusText ? txt : [grp ? grp.label.split(" ")[0] : "", pick].filter(Boolean).join(" · ");
        return Object.assign({ id, qty: s.qty, styles: s.styles || [], styling: s.styling === "yes", focus }, exact);
      }),
      video: Object.entries(state.video).filter(([id, q]) => q && visibleVideoTypes().some((v) => v.id === id))
        .map(([id, qty]) => Object.assign(qty === "exact" ? { id, qty, n: state.videoN[id] } : { id, qty }, state.videoCam && state.videoCam[id] ? { cam: true } : {})),
      usages: allHave("noUsage") ? [] : state.usages,
      photos: state.photos, edit: state.edit, location, urgency: state.urgency,
      extras: state.extras.filter((id) => visibleExtras().some((x) => x.id === id)),
      extraQty: state.extraQty,
    };
  }

  /* ---------- Piezas de interfaz ---------- */
  const sub = (o) => o.desc || o.short || "";
  // Botón sobre la foto que abre la galería grande. "pick" = qué casilla marca el botón "Elegir" de la galería.
  const moreBtn = (key, title, text, pick, icon) =>
    `<button type="button" class="ph-more" data-act="gallery" data-g="${esc(key)}" data-t="${esc(title)}"${pick ? ` data-pick="${esc(pick)}"` : ""}>${icon || ICON_GRID}<span>${esc(text)}</span></button>`;

  // Control segmentado (WhatsApp / Correo / Ambos): una píldora se desliza hasta la opción elegida.
  function seg(name, opts, cur, k, label) {
    const i = Math.max(0, opts.findIndex((o) => o === cur));
    return `<div class="seg" role="radiogroup"${label ? ` aria-label="${esc(label)}"` : ""} style="--n:${opts.length};--x:${i}">
      <i class="seg-pill" aria-hidden="true"></i>${opts.map((o) =>
        `<label class="seg-opt"><input type="radio" name="${esc(name)}" value="${esc(o)}" ${o === cur ? "checked" : ""} data-k="${esc(k)}"><span>${esc(o)}</span></label>`).join("")}</div>`;
  }
  function moveSeg(input) {
    const box = input.closest(".seg");
    if (box) box.style.setProperty("--x", [...box.querySelectorAll("input")].indexOf(input));
  }

  // Tarjeta de servicio: varias fotos que se van turnando + botón para ver más.
  function svcCard(s, i) {
    const g = galleryItems("svc/" + s.id);
    const pics = (g.length ? g.slice(0, 4).map((x) => x.sm) : [s.img]).filter(Boolean);
    const on = state.services.includes(s.id);
    return `<div class="svc-item" style="--i:${i}">
      <label class="opt"><input type="checkbox" name="service" value="${esc(s.id)}" ${on ? "checked" : ""} data-k="service">
        <span class="card"><span class="ph ph-slides">${pics.map((src, j) =>
          `<img src="${esc(src)}" alt="" decoding="async"${j ? ' loading="lazy"' : ' class="on"'}>`).join("")}${CHECK}</span>
        <span class="tx"><strong>${esc(s.label)}</strong><small>${esc(s.short)}</small></span></span></label>
      ${g.length ? moreBtn("svc/" + s.id, s.label, `${g.length} fotos`, "service:" + s.id) : ""}
    </div>`;
  }

  // Tarjeta grande de estilo (e-commerce, still life, lifestyle…): fotos de ejemplo + qué es y para qué sirve.
  function styleCard(svc, s, cur, many, i) {
    const key = `style/${svc.id}-${s.id}`;
    const g = galleryItems(key);
    const pics = (g.length ? g.slice(0, 3).map((x) => x.sm) : [s.img]).filter(Boolean);
    const copy = STYLE_COPY[s.id] || {};
    const on = (cur.styles || []).includes(s.id);
    const rows = copy.what
      ? `<span class="st-row"><b>Qué es</b><span>${esc(copy.what)}</span></span><span class="st-row"><b>Sirve para</b><span>${esc(copy.use)}</span></span>`
      : `<span class="st-row st-row--one"><span>${esc(s.desc || "")}</span></span>`;
    return `<div class="style-item" style="--i:${i}">
      <label class="opt"><input type="${many ? "checkbox" : "radio"}" name="style-${esc(svc.id)}" value="${esc(s.id)}" ${on ? "checked" : ""} data-k="style" data-svc="${esc(svc.id)}">
        <span class="card card--style"><span class="st-media n${pics.length}">${pics.map((src) => `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">`).join("")}${CHECK}</span>
          <span class="st-tx"><span class="st-head"><strong>${esc(s.label)}</strong>${s.tag ? `<em>${esc(s.tag)}</em>` : ""}</span>${rows}
            ${copy.note ? `<span class="st-note">${esc(copy.note)}</span>` : ""}</span></span></label>
      ${g.length ? moreBtn(key, s.label, `Ver ${g.length} ejemplos`, `style:${svc.id}:${s.id}`) : ""}
    </div>`;
  }
  function tile(type, name, value, o, checked, attrs, i) {
    return `<label class="opt" style="--i:${i}"><input type="${type}" name="${esc(name)}" value="${esc(value)}" ${checked ? "checked" : ""} ${attrs || ""}>
      <span class="tile"><span class="mark" aria-hidden="true"></span><span class="tx"><strong>${esc(o.label)}</strong>${sub(o) ? `<small>${esc(sub(o))}</small>` : ""}</span></span></label>`;
  }
  function chip(name, value, label, checked, attrs, i) {
    return `<label class="opt" style="--i:${i}"><input type="radio" name="${esc(name)}" value="${esc(value)}" ${checked ? "checked" : ""} ${attrs || ""}><span class="chip">${esc(label)}</span></label>`;
  }
  const grp = (title, hint, cls, body, f) =>
    `<fieldset class="qgroup"${f ? ` data-f="${esc(f)}"` : ""}><legend>${esc(title)}</legend>${hint ? `<p class="qhint">${esc(hint)}</p>` : ""}<div class="${cls}">${body}</div></fieldset>`;

  // Referencias: imágenes que sube el cliente + enlaces (Pinterest, Instagram, Drive…).
  function refsBlock() {
    const thumbs = refs.map((r, i) => `<figure class="ref-thumb"><img src="${r.data}" alt="Referencia ${i + 1}">
      <button type="button" data-act="ref-del" data-i="${i}" aria-label="Quitar referencia ${i + 1}">×</button></figure>`).join("");
    const add = refs.length < MAX_REFS
      ? `<label class="ref-add"><input type="file" accept="image/*" multiple data-k="refs" hidden><span aria-hidden="true">+</span><small>Subir imágenes</small></label>`
      : "";
    return `<fieldset class="qgroup refs" data-f="refs"><legend>¿Tienes referencias? (opcional)</legend>
      <p class="qhint">Sube fotos de ideas que te gusten o pega enlaces de Pinterest, Instagram, Drive… Nos ayuda a entender el estilo que buscas.</p>
      <div class="refs-grid" id="refsGrid">${thumbs}${add}</div>
      <p class="ref-status" id="refStatus" aria-live="polite"></p>
      <label class="qfield"><span>Enlaces de referencia</span>
        <textarea data-k="refLinks" rows="2" placeholder="Pega uno o varios enlaces, uno por línea">${esc(state.refLinks)}</textarea></label></fieldset>`;
  }

  // Sugerencias para completar el correo (@gmail.com, @outlook.com…).
  function mailSuggestions(value) {
    const v = String(value || "").trim();
    const at = v.indexOf("@");
    const local = at < 0 ? v : v.slice(0, at);
    const dom = at < 0 ? "" : v.slice(at + 1).toLowerCase();
    if (!local || /\s/.test(local) || MAIL_DOMAINS.includes(dom)) return "";
    const list = MAIL_DOMAINS.filter((d) => d.startsWith(dom));
    if (!list.length) return "";
    return list.map((d) => `<button type="button" class="mail-chip" data-act="mail" data-d="${d}"><span>${esc(local)}</span>@${d}</button>`).join("");
  }
  function updateMailSug() {
    const box = document.getElementById("mailSug");
    if (box) box.innerHTML = mailSuggestions(state.c.e);
  }

  function stepBody(step) {
    switch (step.id) {
      case "services":
        return {
          title: "¿En qué tipo de fotografía estás interesado?",
          help: "Elige uno o varios. Si combinas servicios no pagas dos veces la preproducción, el traslado ni la entrega.",
          html: `<div class="cards cards--svc" data-f="services">${CFG.services.map((s, i) => svcCard(s, i)).join("")}</div>`,
        };
      case "svc": {
        const svc = Q.find(CFG.services, step.svc);
        const cur = state.svc[svc.id] || {};
        let n = 0;
        const freeText = (other) => `<label class="qfield" data-f="focusText"><span>${other ? "¿Cuál? Escríbelo *" : "¿No aparece en la lista o quieres agregar algo? Escríbelo (opcional)"}</span>
            <input type="text" data-k="focusText" data-svc="${svc.id}" value="${esc(cur.focusText || "")}" placeholder="${svc.id === "gastronomia" ? "Ej. comida mexicana, sushi, menú vegano…" : "Escribe aquí"}" autocomplete="off"></label>`;
        let focus = "";
        if (svc.focusGroups) {
          // Eventos: primero corporativo o social, después el tipo.
          const g = svc.focusGroups.find((x) => x.id === cur.kind);
          focus = `<fieldset class="qgroup" data-f="kind"><legend>${esc(svc.focusLabel)}</legend>
              <p class="qhint">Elige primero si es corporativo o social.</p>
              <div class="tiles tiles--2">${svc.focusGroups.map((x) => tile("radio", "kind-" + svc.id, x.id, x, cur.kind === x.id, `data-k="kind" data-svc="${svc.id}"`, n++)).join("")}</div>
              ${g ? `<div class="chips chips--sub">${g.items.map((f) => chip("focus-" + svc.id, f, f, cur.focus === f, `data-k="focus" data-svc="${svc.id}"`, n++)).join("")}</div>` : ""}
            </fieldset>${g ? freeText(cur.focus === "Otro") : ""}`;
        } else if ((svc.focus || []).length) {
          focus = grp(svc.focusLabel, "Opcional, nos ayuda a preparar mejor la sesión.", "chips",
            svc.focus.map((f) => chip("focus-" + svc.id, f, f, cur.focus === f, `data-k="focus" data-svc="${svc.id}"`, n++)).join("")) + freeText(cur.focus === "Otro");
        } else if (svc.focusText) {
          focus = `<label class="qfield wide" data-f="focusText"><span>${esc(svc.focusLabel)} *</span>
              <textarea data-k="focusText" data-svc="${svc.id}" rows="3" placeholder="Describe el proyecto: qué es, para qué lo necesitas, ideas…">${esc(cur.focusText || "")}</textarea></label>`;
        }
        const exact = `<label class="qfield qexact" style="--i:${n++}"><span>${svc.fixedPhotos ? "¿Otra cantidad de horas? Escríbela" : "¿Ya sabes la cantidad exacta? Escríbela"}</span>
            <input type="number" inputmode="numeric" min="1" max="999" step="1" data-k="exact" data-svc="${svc.id}" value="${cur.qty === "exact" ? esc(cur.units) : ""}" placeholder="Ej. ${svc.fixedPhotos ? 3 : 12}"></label>`;
        // Eventos: cada opción de horas dice cuántas fotos editadas incluye (no son ilimitadas).
        const qty = svc.fixedPhotos
          ? grp(svc.qtyLabel, svc.photoNote, "tiles tiles--2", svc.quantities.map((q) => tile("radio", "qty-" + svc.id, q.id,
            { label: q.label, desc: q.review ? "Lo confirmamos contigo" : `≈ ${round5(q.units * svc.photosPerUnit)} fotos editadas` }, cur.qty === q.id, `data-k="qty" data-svc="${svc.id}"`, n++)).join(""), "qty") + exact
          : grp(svc.qtyLabel || `¿Cuántos ${svc.unitLabel}?`, "", "chips",
            svc.quantities.map((q) => chip("qty-" + svc.id, q.id, q.label, cur.qty === q.id, `data-k="qty" data-svc="${svc.id}"`, n++)).join(""), "qty") + exact;
        const html = svc.focusGroups ? focus + qty : qty + focus;
        return { eyebrow: svc.label, title: `Hablemos de ${lc(svc.label)}`, help: svc.short + ".", html: html + (step.refs ? refsBlock() : "") };
      }
      case "style": {
        const svc = Q.find(CFG.services, step.svc);
        const cur = state.svc[svc.id] || {};
        const many = svc.multiStyle;
        const styles = (svc.styles || []).length > 1
          ? grp(many ? "Elige uno o varios estilos" : "Elige un estilo",
            "Toca “Ver ejemplos” para ver más fotos de cada uno. Los ángulos y las vistas (cenital, de lado, detalle) los definimos nosotros según el proyecto.", "style-list",
            svc.styles.map((s, i) => styleCard(svc, s, cur, many, i)).join(""), "styles")
          : "";
        const styling = svc.stylingLabel
          ? `<fieldset class="qgroup" data-f="styling"><legend>¿Necesitas ${esc(lc(svc.stylingLabel))}?</legend>
              <p class="qhint">${esc(svc.stylingDesc || "")}</p>
              <div class="tiles">${tile("radio", "styling-" + svc.id, "yes", { label: "Sí, inclúyelo", desc: svc.stylingNote || "Nos encargamos de preparar y montar todo" }, cur.styling === "yes", `data-k="styling" data-svc="${svc.id}"`, 0) +
              tile("radio", "styling-" + svc.id, "no", { label: "No, ya viene listo", desc: "Ustedes dejan todo listo para la cámara" }, cur.styling === "no", `data-k="styling" data-svc="${svc.id}"`, 1)}</div></fieldset>`
          : "";
        return { eyebrow: svc.label, title: "¿Qué tipo de fotos buscas?", help: "Cada estilo sirve para algo distinto. Mira los ejemplos y elige el que más se parece a lo que necesitas.", html: styles + styling + (step.refs ? refsBlock() : "") };
      }
      case "video": {
        const solo = `<label class="opt opt--solo"><input type="checkbox" value="none" ${state.videoNone ? "checked" : ""} data-k="videonone">
          <span class="tile solo-btn"><span class="mark" aria-hidden="true"></span><span class="tx"><strong>Solo fotografía</strong><small>Por ahora no necesito video</small></span></span></label>`;
        const cards = visibleVideoTypes().map((v, i) => {
          const info = VIDEO_INFO[v.id] || {};
          const on = Boolean(state.video[v.id]);
          const ex = state.video[v.id] === "exact";
          // Contenido: elegir si se graba con teléfono o con cámara profesional.
          const camOn = Boolean(state.videoCam && state.videoCam[v.id]);
          const gear = on && v.camPrice > 0
            ? `<div class="vq"><p>¿Con qué lo grabamos?</p><div class="tiles tiles--2">${
              tile("radio", "vcam-" + v.id, "phone", { label: "Con teléfono", desc: "Ágil y natural, ideal para el día a día" }, !camOn, `data-k="vcam" data-vid="${v.id}"`, 0) +
              tile("radio", "vcam-" + v.id, "cam", { label: "Con cámara profesional", desc: "Imagen más cinematográfica · suma un poco al precio" }, camOn, `data-k="vcam" data-vid="${v.id}"`, 1)}</div></div>`
            : "";
          const qtys = on
            ? gear + `<div class="vq"><p>¿Cuántos videos?</p><div class="chips">${v.quantities.map((q, j) =>
              chip("vq-" + v.id, q.id, q.label, state.video[v.id] === q.id, `data-k="vqty" data-vid="${v.id}"`, j)).join("")}</div>
              <label class="qfield qexact" data-f="vexact-${v.id}"><span>¿Otra cantidad? Escríbela</span>
              <input type="number" inputmode="numeric" min="1" max="99" step="1" data-k="vexact" data-vid="${v.id}" value="${ex ? esc(state.videoN[v.id] || "") : ""}" placeholder="Ej. 4"></label></div>`
            : "";
          const examples = galleryItems("video/" + v.id);
          return `<div class="vitem vitem--${info.orient === "h" ? "h" : "v"}" style="--i:${i + 1}">
            <label class="opt"><input type="checkbox" name="video" value="${esc(v.id)}" ${on ? "checked" : ""} data-k="video">
              <span class="card card--video"><span class="v-media">${v.img ? `<img src="${esc(v.img)}" alt="" loading="lazy" decoding="async">` : ""}${info.preview
                ? `<video src="${esc(info.preview)}" poster="${esc(v.img || "")}" muted loop playsinline autoplay preload="metadata" aria-hidden="true"></video>` : ""}${CHECK}</span>
                <span class="st-tx"><span class="st-head"><strong>${esc(v.label)}</strong></span>
                  <span class="st-rows"><span class="st-row st-row--stack"><b>Qué es</b><span>${esc(info.what || v.desc || "")}</span></span>
                  ${info.use ? `<span class="st-row st-row--stack"><b>Ideal para</b><span>${esc(info.use)}</span></span>` : ""}</span>
                  ${v.spec ? `<span class="st-note">${esc(v.spec.charAt(0).toUpperCase() + v.spec.slice(1))}</span>` : ""}</span></span></label>
            ${examples.length ? moreBtn("video/" + v.id, v.label, examples.length === 1 ? "Ver ejemplo" : `Ver ${examples.length} ejemplos`, "video:" + v.id, ICON_PLAY) : ""}
            ${qtys}</div>`;
        }).join("");
        return {
          title: "¿Necesitas video también?",
          help: eventOnly() ? "Se graba durante el evento, junto con las fotos." : "Se graba en la misma sesión de fotos. Mira qué incluye cada tipo y sus ejemplos.",
          html: `<div class="vwrap" data-f="video">${solo}<p class="vsep"><span>o suma video</span></p><div class="vlist">${cards}</div></div>`,
        };
      }
      case "usage":
        return {
          title: "¿Dónde vas a usar las fotos?",
          help: "Elige todos los que apliquen. Cambia el formato de entrega y la licencia de uso.",
          html: `<div class="tiles" data-f="usage">${CFG.usages.map((o, i) =>
            tile("checkbox", "usage", o.id, o, state.usages.includes(o.id), 'data-k="usage"', i)).join("")}</div>`,
        };
      case "delivery":
        return {
          title: "¿Cuántas fotos finales quieres?",
          help: "Todas las fotos llevan nuestra edición profesional: color, limpieza y retoque. Si dudas, deja lo marcado.",
          html: `<div class="tiles">${CFG.photoLevels.map((o, i) =>
            tile("radio", "photos", o.id, o, state.photos === o.id, 'data-k="photos"', i)).join("")}</div>`,
        };
      case "where": {
        const locs = visibleLocations();
        const ev = eventOnly();
        const cur = locs.some((l) => l.id === state.location) ? state.location : (locs.find((l) => l.default) || locs[0] || {}).id;
        const many = cur === "lejos";
        const fields = cur === "estudio" ? "" : `
            <label class="qfield" data-f="place"><span>${ev ? "Dirección del evento *" : "Dirección (opcional)"}</span>
              <input type="text" data-k="place" value="${esc(state.place)}" placeholder="${ev ? "Ej. Hotel Sheraton, salón principal" : "Ej. Colonia Escalón, calle principal #123"}" autocomplete="street-address"></label>
            ${many ? `<label class="qfield" data-f="placeNotes"><span>${ev ? "Otras direcciones y comentarios" : "Otras locaciones y comentarios"} (opcional)</span>
              <textarea data-k="placeNotes" rows="3" placeholder="Ej. Ceremonia en la iglesia El Rosario a las 3 p. m. y recepción en Hacienda Los Nogales">${esc(state.placeNotes)}</textarea></label>` : ""}
            <label class="qfield" data-f="maps"><span>Ubicación en Google Maps (opcional)</span>
              <input type="url" inputmode="url" data-k="maps" value="${esc(state.maps)}" placeholder="Pega aquí el enlace de Google Maps" autocomplete="off"></label>
            <p class="maps-tools">
              <button type="button" class="q-btn ghost sm" data-act="geo">Usar mi ubicación actual</button>
              <a class="maps-link" href="https://www.google.com/maps" target="_blank" rel="noreferrer">Abrir Google Maps</a>
              <small>Busca el lugar, toca “Compartir” y copia el enlace.</small></p>
            <p class="ref-status" id="geoStatus" aria-live="polite"></p>`;
        return {
          title: ev ? "¿Dónde será tu evento?" : "¿Dónde sería la sesión?",
          help: ev ? "Vamos nosotros al lugar del evento. Con la dirección calculamos el traslado." : "Llevamos nuestro equipo de iluminación, así que no importa si el espacio es pequeño o con poca luz.",
          html: `<div class="tiles">${locs.map((o, i) => tile("radio", "location", o.id,
            ev && o.eventLabel ? Object.assign({}, o, { label: o.eventLabel, desc: o.eventDesc || o.desc }) : o, cur === o.id, 'data-k="location"', i)).join("")}</div>${fields}`,
        };
      }
      case "when":
        return {
          title: eventOnly() ? "¿Cuándo es tu evento?" : "¿Para cuándo lo necesitas?",
          help: "Los tiempos de entrega son aproximados y pueden variar según el volumen del proyecto. Las entregas rápidas llevan recargo porque movemos la agenda.",
          html: `<label class="qfield qfield--first"><span>${eventOnly() ? "Fecha del evento" : "Fecha deseada para la sesión"} (opcional)</span>
            <input type="date" data-k="date" value="${esc(state.date)}" min="${new Date().toISOString().slice(0, 10)}"></label>
            ${grp("¿Qué tan rápido necesitas las fotos?", "", "tiles", CFG.urgencies.map((o, i) =>
            tile("radio", "urgency", o.id, Object.assign({}, o, { desc: o.desc + (o.pct > 0 ? ` · +${Math.round(o.pct * 100)}%` : "") }), state.urgency === o.id, 'data-k="urgency"', i)).join(""))}`,
        };
      case "extras": {
        const list = visibleExtras();
        return {
          title: "¿Quieres sumar algo más?",
          help: "Opcional. Puedes seguir sin elegir nada.",
          html: `<div class="tiles">${list.map((o, i) => {
            const on = state.extras.includes(o.id);
            const more = on && o.perUnit ? `<div class="x-more" data-f="xq-${o.id}">
                <label class="qfield qexact"><span>¿Cuántos ${esc(o.unitLabel || "")}?</span>
                  <input type="number" inputmode="numeric" min="1" max="50" step="1" data-k="xqty" data-x="${o.id}" value="${esc(state.extraQty[o.id] || 1)}"></label>
                <label class="qfield"><span>${o.id === "modelos" ? "¿Qué tipo de modelos buscas?" : "Cuéntanos más"} (opcional)</span>
                  <textarea data-k="xnote" data-x="${o.id}" rows="2" placeholder="${o.id === "modelos" ? "Ej. mujer de 25 a 35 años, estilo casual; un niño de 8 años…" : ""}">${esc(state.extraNotes[o.id] || "")}</textarea></label></div>` : "";
            return tile("checkbox", "extra", o.id, o, on, 'data-k="extra"', i) + more;
          }).join("")}</div>
            <label class="qfield wide" style="--i:${list.length}"><span>¿Algo más que debamos saber?</span><textarea data-k="c.m" rows="3" placeholder="Referencias, fecha de lanzamiento, ideas...">${esc(state.c.m)}</textarea></label>`,
        };
      }
      case "contact": {
        const ns = Boolean(state.c.ns);
        const sv = state.c.s;
        const socialHint = looksLikeMail(sv)
          ? `<span class="f-warn">Eso parece un correo. Aquí va el Instagram o la web de tu marca. <button type="button" class="linkish" data-act="mv-mail">Usarlo como mi correo</button></span>`
          : "No es tu correo: es el usuario de Instagram, Facebook o TikTok, o tu página web.";
        return {
          title: "Antes de empezar, cuéntanos de ti",
          help: "Así sabemos a quién enviarle el presupuesto. Solo usamos tus datos para responderte sobre este proyecto.",
          html: `<div class="qform">
            <label class="qfield" data-f="c.n"><span>Tu nombre *</span><input type="text" data-k="c.n" value="${esc(state.c.n)}" autocomplete="name" required></label>
            <label class="qfield" data-f="c.b"><span>Nombre de tu marca o negocio</span><input type="text" data-k="c.b" value="${esc(state.c.b)}" autocomplete="organization" placeholder="Si aplica"></label>
            <div class="qfield" data-f="c.p"><label for="qTel"><span>WhatsApp *</span></label>
              <div class="tel-group">
                <span class="tel-cc"><select data-k="c.cc" aria-label="Código de país">${COUNTRIES.map((c) =>
                  `<option value="${c.cc}" ${c.cc === state.c.cc ? "selected" : ""}>${c.flag} ${c.cc ? "+" + c.cc : "Otro"}</option>`).join("")}</select></span>
                <input id="qTel" type="tel" data-k="c.p" value="${esc(fmtPhone(state.c.cc, state.c.p))}" autocomplete="tel-national" inputmode="tel" placeholder="${state.c.cc === "503" ? "7000-0000" : countryOf(state.c.cc).cc ? "Número" : "+ código y número"}" required>
              </div></div>
            <div class="qfield" data-f="c.e"><label for="qMail"><span>Correo<b class="req"${state.prefer === "WhatsApp" ? " hidden" : ""}> *</b></span></label>
              <input id="qMail" type="email" data-k="c.e" value="${esc(state.c.e)}" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="tu@correo.com">
              <div class="mail-sug" id="mailSug" aria-label="Completar correo">${mailSuggestions(state.c.e)}</div></div>
            <div class="qfield wide social-field${ns ? " is-off" : ""}" data-f="c.s">
              <label for="qSocial"><span>Redes sociales o página web de tu marca</span></label>
              <div class="pre-input">${ICON_LINK}<input id="qSocial" type="text" data-k="c.s" value="${ns ? "" : esc(sv)}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="instagram.com/tumarca"${ns ? " disabled" : ""}></div>
              <small class="f-hint" id="socialHint">${ns ? "Sin problema: muchas marcas empiezan justo con las fotos." : socialHint}</small>
              <label class="check-line"><input type="checkbox" data-k="c.ns" ${ns ? "checked" : ""}><span class="box" aria-hidden="true"></span><span>Mi marca aún no tiene redes sociales ni página web</span></label>
            </div>
          </div>
          <fieldset class="qgroup"><legend>¿Por dónde prefieres recibir la cotización?</legend>${seg("prefer", ["WhatsApp", "Correo", "Ambos"], state.prefer, "prefer", "Por dónde recibir la cotización")}</fieldset>` +
            grp("¿Qué tipo de negocio tienes?", "", "chips", CFG.businessTypes.map((b, i) => chip("biz", b, b, state.biz === b, 'data-k="biz"', i + 3)).join("")) +
            grp("¿Cómo te enteraste de nosotros?", "", "chips", CFG.howFound.map((b, i) => chip("found", b, b, state.found === b, 'data-k="found"', i + 8)).join("")),
        };
      }
    }
    return { title: "", help: "", html: "" };
  }

  /* ---------- Validación ---------- */
  // Devuelve cada campo que falta, con la clave del recuadro (data-f) que se marca en rojo.
  function problems(step) {
    const P = [];
    const add = (f, msg) => P.push({ f, msg });
    if (step.id === "services" && !state.services.length) add("services", "Elige al menos un tipo de fotografía.");
    if (step.id === "svc") {
      const svc = Q.find(CFG.services, step.svc);
      const cur = state.svc[svc.id] || {};
      if (!cur.qty) add("qty", `Elige una opción o escribe la cantidad exacta.`);
      else if (cur.qty === "exact" && !(Number(cur.units) >= 1)) add("qty", "Escribe una cantidad válida.");
      if (svc.focusGroups && !cur.kind) add("kind", "Elige si el evento es corporativo o social.");
      if ((cur.focus === "Otro" || svc.focusText) && !String(cur.focusText || "").trim()) add("focusText", svc.focusText ? "Cuéntanos brevemente qué tienes en mente." : "Escribe cuál es.");
    }
    if (step.id === "style") {
      const svc = Q.find(CFG.services, step.svc);
      const cur = state.svc[svc.id] || {};
      if ((svc.styles || []).length > 1 && !(cur.styles || []).length) add("styles", "Elige al menos un tipo de fotos.");
      if (svc.stylingLabel && !cur.styling) add("styling", `Cuéntanos si necesitas ${lc(svc.stylingLabel)}.`);
    }
    if (step.id === "video") {
      if (!state.videoNone && !Object.values(state.video).some(Boolean)) add("video", "Elige si necesitas video o solo fotografía.");
      Object.entries(state.video).forEach(([id, q]) => {
        if (q === "exact" && !(Number(state.videoN[id]) >= 1)) add("vexact-" + id, "Escribe una cantidad válida.");
      });
    }
    if (step.id === "usage" && !state.usages.length) add("usage", "Elige al menos un uso para las fotos.");
    if (step.id === "where" && eventOnly() && !state.place.trim()) add("place", "Escribe la dirección del evento.");
    if (step.id === "extras") state.extras.forEach((id) => {
      const x = Q.find(CFG.extras, id);
      if (x && x.perUnit && !(Number(state.extraQty[id] || 1) >= 1)) add("xq-" + id, "Escribe una cantidad válida.");
    });
    if (step.id === "where" && state.maps.trim() && !/^https?:\/\/\S+\.\S+$/i.test(state.maps.trim())) add("maps", "Pega el enlace completo (empieza con https://).");
    if (step.id === "contact") {
      if (!state.c.n.trim()) add("c.n", "Escribe tu nombre.");
      const cty = countryOf(state.c.cc);
      const digits = state.c.p.replace(/\D/g, "").length;
      if (cty.cc ? digits !== cty.len : digits < 7 || digits > 15) add("c.p", cty.cc ? `Escribe tu número de WhatsApp (${cty.len} dígitos).` : "Escribe tu número con el código de país.");
      if (!state.c.ns && looksLikeMail(state.c.s)) add("c.s", "Eso parece un correo: aquí va el Instagram o la web de tu marca.");
      const mail = state.c.e.trim();
      if (state.prefer !== "WhatsApp" && !mail) add("c.e", "Escribe tu correo para enviarte la cotización.");
      else if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) add("c.e", "Revisa tu correo, parece incompleto.");
    }
    return P;
  }
  function validate(step) {
    const P = problems(step);
    return P.length ? P[0].msg : "";
  }

  // Marca en rojo los recuadros que faltan (y quita la marca a los que ya están bien).
  function markFields(step, mode, only) {
    const body = document.getElementById("stepBody");
    if (!body) return [];
    const P = problems(step);
    const bad = new Map(P.map((p) => [p.f, p.msg]));
    body.querySelectorAll("[data-f]").forEach((el) => {
      const f = el.dataset.f;
      const isBad = bad.has(f);
      const show = mode === "all" ? isBad : isBad && (el.classList.contains("is-invalid") || f === only);
      el.classList.toggle("is-invalid", show);
      let m = el.querySelector(":scope > .f-msg");
      if (show) {
        if (!m) { m = document.createElement("small"); m.className = "f-msg"; el.appendChild(m); }
        m.textContent = bad.get(f);
        const inp = el.querySelector("input:not([type=checkbox]):not([type=radio]), textarea");
        if (inp) inp.setAttribute("aria-invalid", "true");
      } else {
        if (m) m.remove();
        el.querySelectorAll("[aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid"));
      }
    });
    return P;
  }
  function clearStepErrorIfFixed() {
    const err = document.getElementById("stepError");
    if (!err || !err.textContent) return;
    const step = steps()[state.step];
    if (step && !problems(step).length) err.textContent = "";
  }

  /* ---------- Escenario ---------- */
  function buildShell() {
    app.innerHTML = `
      <div class="stage" id="stage">
        <div class="progress">
          <div class="progress-meta"><strong id="takeName"></strong><span><span id="takeNum">1</span> de <span id="takeTotal">1</span></span></div>
          <div class="progress-track" id="frames" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Progreso del cotizador"><span class="progress-fill" id="progressFill"></span></div>
        </div>
        <div class="stage-grid">
          <div class="stage-left">
            <p class="eyebrow" id="stepEyebrow"></p>
            <h2 id="stepTitle" tabindex="-1"></h2>
            <p class="quote-help" id="stepHelp"></p>
            <aside class="pack" id="pack" aria-label="Lo que vas armando"></aside>
          </div>
          <div class="stage-right">
            <div class="quote-body" id="stepBody"></div>
            <p id="stepError" class="q-error" role="alert"></p>
          </div>
        </div>
        <div class="q-nav" id="qNav"></div>
      </div>`;
    shellReady = true;
  }

  // Barra de progreso: una línea que avanza con cada paso.
  function renderFrames(list) {
    const el = document.getElementById("frames");
    const fill = document.getElementById("progressFill");
    if (!el || !fill) return;
    const pct = Math.round(((state.step + 1) / list.length) * 100);
    fill.style.width = pct + "%";
    el.setAttribute("aria-valuenow", pct);
    const num = document.getElementById("takeNum");
    const tot = document.getElementById("takeTotal");
    if (num) num.textContent = state.step + 1;
    if (tot) tot.textContent = list.length;
  }

  function render() {
    if (state.result) { renderResult(); return; }
    if (!shellReady || !document.getElementById("stage")) buildShell();
    const list = steps();
    state.step = Math.min(state.step, list.length - 1);
    const step = list[state.step];
    const body = stepBody(step);
    const last = state.step === list.length - 1;

    const stage = document.getElementById("stage");
    stage.dataset.dir = dir > 0 ? "fwd" : "back";
    stage.dataset.step = step.id;

    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    set("stepTitle", body.title);
    set("stepHelp", body.help || "");
    set("stepEyebrow", body.eyebrow || "");
    set("takeName", step.name);
    document.getElementById("stepEyebrow").hidden = !body.eyebrow;
    document.getElementById("stepHelp").hidden = !body.help;

    renderFrames(list);

    const bodyEl = document.getElementById("stepBody");
    bodyEl.classList.remove("no-anim");
    bodyEl.innerHTML = body.html;
    stage.classList.remove("enter");
    void stage.offsetWidth; // reinicia la animación de entrada
    stage.classList.add("enter");

    const back = state.step > 0 ? '<button type="button" class="q-btn ghost" data-act="back">Atrás</button>' : "<span></span>";
    document.getElementById("qNav").innerHTML = state.editing
      ? back + `<span class="q-nav-end">${last ? "" : '<button type="button" class="q-btn ghost" data-act="next">Siguiente</button>'}
          <button type="button" class="q-btn primary" data-act="update">Actualizar presupuesto</button></span>`
      : back + `<button type="button" class="q-btn primary" data-act="next">${last ? "Ver mi presupuesto" : "Continuar"}</button>`;

    document.getElementById("stepError").textContent = errorMsg;
    errorMsg = "";
    updatePack();
  }

  function rerenderBody() {
    const list = steps();
    const step = list[Math.min(state.step, list.length - 1)];
    const bodyEl = document.getElementById("stepBody");
    if (!bodyEl) return;
    bodyEl.classList.add("no-anim");
    bodyEl.innerHTML = stepBody(step).html;
  }

  /* ---------- Paquete: lo que vas armando (sin precios) ---------- */
  function packLines() {
    const a = answers();
    const calc = Q.calculate(CFG, a);
    const d = Q.describe(CFG, a);
    const list = steps();
    const idx = (id) => list.findIndex((s) => s.id === id);
    const L = [];
    d.services.forEach((s) => {
      if (!s.qty) return;
      const detail = [s.styles.join(" · "), s.styling ? s.stylingLabel : ""].filter(Boolean).join(" · ");
      L.push({ k: "s-" + s.id + "-" + s.qty + "-" + detail, html: `<strong>${esc(s.label)}</strong><span>${esc(s.qty)}${detail ? " · " + esc(detail) : ""}</span>` });
    });
    d.videos.forEach((v) => L.push({ k: "v-" + v.label + v.qty, html: `<strong>${esc(v.label)}</strong><span>${esc(v.qty)} · ${esc(v.spec)}</span>` }));
    if (calc.valid && state.services.length) {
      L.push({ k: "photos", html: `<strong>Fotos finales editadas</strong><span>≈ <b data-count="pack-photos">${calc.photos}</b></span>` });
    }
    if (state.usages.length) L.push({ k: "u-" + state.usages.join(), html: `<strong>Listas para</strong><span>${esc(d.usages.map(lc).join(", "))}</span>` });
    const nRefs = refs.length + linkList().length;
    if (nRefs) L.push({ k: "r-" + nRefs, html: `<strong>Referencias</strong><span>${nRefs} ${nRefs === 1 ? "idea" : "ideas"}</span>` });
    if (state.step > idx("when") && calc.delivery) L.push({ k: "d-" + calc.delivery, html: `<strong>Entrega</strong><span>${esc(calc.delivery)}</span>` });
    return L;
  }

  function updatePack() {
    const el = document.getElementById("pack");
    if (!el) return;
    const L = packLines();
    if (!L.length) {
      el.innerHTML = '<p class="pack-title">Tu paquete</p><p class="pack-empty">Aquí irá todo lo que vas armando, toma por toma.</p>';
      return;
    }
    el.innerHTML = `<p class="pack-title">Tu paquete</p><ul>${L.map((l) =>
      `<li class="${seenPack.has(l.k) ? "" : "new"}"><i aria-hidden="true"></i><div>${l.html}</div></li>`).join("")}</ul>`;
    L.forEach((l) => seenPack.add(l.k));
    if (window.FeraxAnim) window.FeraxAnim.scan(el, "p-");
  }

  /* ---------- Resultado ---------- */
  function newId() {
    const d = new Date();
    const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let r = "";
    for (let i = 0; i < 4; i++) r += abc[Math.floor(Math.random() * abc.length)];
    return `FX-${ymd}-${r}`;
  }
  const fmtDate = (t) => new Date(t).toLocaleDateString("es-SV", { day: "numeric", month: "long", year: "numeric" });
  const linkList = () => String(state.refLinks || "").split(/[\n\s]+/).map((x) => x.trim()).filter(Boolean).slice(0, 20);
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "");
  const singular = (s) => String(s || "").replace(/s\b/, "");
  // Instagram o web → enlace.
  function socialUrl(s) {
    const v = String(s || "").trim();
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    if (/^@?[A-Za-z0-9._]{2,30}$/.test(v) && !/\.[a-z]{2,}$/i.test(v)) return "https://instagram.com/" + v.replace(/^@/, "");
    if (/^[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) return "https://" + v.replace(/^\/+/, "");
    return "";
  }

  function submit() {
    const a = answers();
    const calc = Q.calculate(CFG, a);
    const prev = state.editing;
    const rec = {
      i: prev ? prev.i : newId(),
      t: Date.now(),
      c: { n: state.c.n.trim(), b: state.c.b.trim(), s: state.c.ns ? "" : state.c.s.trim(), ns: state.c.ns ? 1 : 0, p: fullPhone(), e: state.c.e.trim(), m: state.c.m.trim() },
      a,
      w: {
        place: state.place.trim(), placeNotes: state.location === "lejos" ? state.placeNotes.trim() : "", maps: safeUrl(state.maps), date: state.date, biz: state.biz, found: state.found, prefer: state.prefer,
        xnotes: Object.fromEntries(Object.entries(state.extraNotes || {}).filter(([id, t]) => String(t || "").trim() && state.extras.includes(id)).map(([id, t]) => [id, String(t).trim()])),
        refs: linkList(), refImgs: refs.length,
      },
      s: { low: calc.low, mid: calc.subtotal, high: calc.high },
      v: CFG.version || 1,
    };
    if (prev && prev.cont) rec.cont = prev.cont; // ya había tocado "Quiero continuar"
    state.result = rec;
    state.editing = null;
    persist();
    try {
      const box = JSON.parse(localStorage.getItem(OUTBOX_KEY) || "[]").filter((r) => r.i !== rec.i);
      box.push(rec);
      localStorage.setItem(OUTBOX_KEY, JSON.stringify(box.slice(-50)));
    } catch (e) { /* sin almacenamiento */ }
    if (CFG.quoteWebhook) {
      // Las imágenes de referencia viajan con la cotización (solo las que no se han enviado antes).
      const files = refs.filter((r) => !r.sent).map((r) => ({ name: r.name, type: "image/jpeg", data: r.data.split(",")[1] }));
      try {
        fetch(CFG.quoteWebhook, {
          method: "POST", mode: "no-cors", keepalive: !files.length,
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ token: Q.encodeQuote(rec), text: plainText(rec), summary: summaryLine(rec), files }),
        }).then(() => { refs.forEach((r) => { r.sent = true; }); saveRefs(); }, () => {});
      } catch (e) { /* el envío por WhatsApp sigue funcionando */ }
    }
    reveal();
  }

  function summaryLine(rec) {
    const d = Q.describe(CFG, rec.a);
    return [...d.services.map((s) => `${s.label}: ${s.qty}${s.style ? " (" + s.style + ")" : ""}`), ...d.videos.map((v) => `${v.label}: ${v.qty}`)].join(" · ");
  }

  // Pantalla de "revelado": el diafragma se abre y aparece el presupuesto.
  function reveal() {
    if (reduce()) { renderResult(); return; }
    shellReady = false;
    app.innerHTML = `<div class="stage stage--reveal" role="status">
      <p class="reveal-text">Preparando tu presupuesto…</p>
      <div class="reveal-line" aria-hidden="true"><i></i></div></div>`;
    scrollToApp();
    setTimeout(renderResult, 1200);
  }

  function plainText(rec) {
    const calc = Q.calculate(CFG, rec.a);
    const desc = Q.describe(CFG, rec.a);
    const L = [];
    L.push(`Hola ${CFG.brand.name}, hice una cotización en su sitio web.`, "");
    L.push(`*Cotización ${rec.i}*`);
    const w = rec.w || {};
    L.push(`Cliente: ${rec.c.n}${rec.c.b ? " (" + rec.c.b + ")" : ""}`);
    if (rec.c.s) L.push(`Instagram / web: ${rec.c.s}`);
    else if (rec.c.ns) L.push("Instagram / web: aún no tiene redes ni página web");
    L.push(`Servicios: ${desc.services.map((s) => `${s.label} - ${s.qty}${s.style ? ", " + s.style : ""}${s.styling ? ", con " + lc(s.stylingLabel) : ""}${s.focus ? " [" + s.focus + "]" : ""}`).join("; ")}`);
    if (desc.videos.length) L.push(`Video: ${desc.videos.map((v) => `${v.qty} (${lc(v.label)})`).join("; ")}`);
    L.push(`Fotos finales: ≈ ${calc.photos} · Entrega: ${calc.delivery}`);
    L.push(`${(rec.a.usages || []).length ? `Uso: ${desc.usage} · ` : ""}Lugar: ${desc.location}${w.place ? " (" + w.place + ")" : ""}`);
    if (w.placeNotes) L.push(`Otras direcciones / comentarios: ${w.placeNotes}`);
    if (w.maps) L.push(`Ubicación: ${w.maps}`);
    if (desc.extras.length) L.push(`Extras: ${desc.extras.join(", ")}`);
    Object.entries(w.xnotes || {}).forEach(([id, t]) => L.push(`${(Q.find(CFG.extras, id) || {}).label || id}: ${t}`));
    if ((w.refs || []).length) L.push(`Referencias: ${w.refs.join(" ")}`);
    if (w.refImgs) L.push(`Imágenes de referencia: ${w.refImgs} (${CFG.quoteWebhook ? "enviadas con la cotización" : "te las comparto por aquí"})`);
    if (rec.w && rec.w.date) L.push(`Fecha deseada: ${rec.w.date}`);
    if (rec.w && rec.w.biz) L.push(`Negocio: ${rec.w.biz}`);
    if (rec.w && rec.w.prefer) L.push(`Prefiere recibir la cotización por: ${rec.w.prefer}`);
    if (rec.w && rec.w.contact) L.push(`Quiere que lo contacten por: ${rec.w.contact}`);
    L.push(`Inversión total: ${money(calc.subtotal)} USD + IVA`);
    if (rec.c.m) L.push(`Notas: ${rec.c.m}`);
    L.push("", `Ref: ${Q.encodeQuote(rec)}`);
    return L.join("\n");
  }

  function deliverables(rec, calc, d) {
    const L = [];
    const hasVideo = d.videos.length > 0;
    L.push(`Producción fotográfica${hasVideo ? " y audiovisual" : ""} de ${joinList(d.services.map((s) => lc(s.label)))}`);
    // Duración de la sesión de fotos/video (los eventos se cuentan aparte: su cobertura ya dice las horas).
    const studio = calc.byService.filter((b) => !b.deliverText);
    if (studio.length) {
      const hrs = Math.max(1, Math.round((studio.reduce((s, b) => s + (b.session || 0), 0) + (calc.videoSession || 0)) * 2) / 2);
      L.push(`Sesión de aproximadamente ${hrs} ${hrs === 1 ? "hora" : "horas"}${rec.a.location === "estudio" ? " en estudio" : " en tu ubicación"}${hrs > 8 ? " (puede dividirse en varios días)" : ""}`);
    }
    calc.byService.forEach((b) => {
      if (b.deliverText) L.push(b.deliverText.replace("{qty}", lc(b.qty)));
      else if (b.styles.length || !b.unitStyles.length) {
        const st = b.styles.length && !b.single ? ` en estilo ${joinList(b.styles.map(lc))}` : "";
        L.push(`Fotografía de ${lc(b.qty)}${st}, con ángulos y vistas a criterio del fotógrafo`);
      }
      b.unitStyles.forEach((u) => L.push(`Fotografía e-commerce de ${lc(b.qty)} en fondo blanco puro (#FFFFFF): ${u.photosPerUnit === 1 ? "1 foto" : u.photosPerUnit + " fotos"} por ${singular(b.unitLabel)}`));
      if (b.styling) L.push(`${b.stylingLabel}: preparación y montaje de cada pieza para la cámara`);
    });
    calc.videos.forEach((v) => L.push(`${v.label}: ${lc(v.qty)} (${v.spec})`));
    (rec.a.extras || []).map((id) => Q.find(CFG.extras, id)).filter(Boolean).forEach((x) => {
      const n = Q.extraCount ? Q.extraCount(x, rec.a) : 1;
      const name = x.perUnit ? `${x.label}: ${n} ${n === 1 ? singular(x.unitLabel) : x.unitLabel}` : x.label;
      L.push(x.priceNote ? `${name} (${x.priceNote})` : name);
    });
    const fixed = rec.a.services.length && rec.a.services.every((s) => (Q.find(CFG.services, s.id) || {}).fixedPhotos);
    // En eventos la "selección" ya va abajo con la cantidad de fotos.
    (CFG.includes || []).filter((x) => !(fixed && /^Selecci[oó]n/i.test(x))).forEach((x) => L.push(x));
    L.push(fixed
      ? `Selección editada de ≈ ${calc.photos} fotografías en alta resolución (la cantidad final queda establecida en el contrato)`
      : `Entrega de ≈ ${calc.photos} fotografías finales en alta resolución${d.usages.length ? ", listas para " + joinList(d.usages.map(lc)) : ""}`);
    L.push(`Plazo de entrega estimado: ${calc.delivery} (puede variar según el volumen del proyecto)`);
    return L;
  }

  function renderResult() {
    const rec = state.result;
    const calc = Q.calculate(CFG, rec.a);
    const desc = Q.describe(CFG, rec.a);
    const ivaRate = CFG.ivaRate || 0;
    const iva = Math.round(calc.subtotal * ivaRate * 100) / 100;
    const valid = new Date(rec.t + (CFG.validityDays || 15) * 86400000);
    const wa = `https://wa.me/${CFG.brand.whatsapp}?text=${encodeURIComponent(plainText(rec))}`;
    const mail = `mailto:${CFG.brand.email}?subject=${encodeURIComponent("Cotización " + rec.i)}&body=${encodeURIComponent(plainText(rec))}`;
    const hasVideo = desc.videos.length > 0;
    const client = rec.c.b || rec.c.n;
    const social = rec.c.s ? (socialUrl(rec.c.s) ? `<a href="${esc(socialUrl(rec.c.s))}" target="_blank" rel="noreferrer">${esc(rec.c.s)}</a>` : esc(rec.c.s)) : "";
    const forLine = [rec.c.b && rec.c.n ? esc(rec.c.n) : "", social].filter(Boolean).join(" · ");
    const shareRefs = refs.length && !CFG.quoteWebhook && navigator.canShare;
    const svcPhrase = joinList(desc.services.map((s) => `${lc(s.label)} (${lc(s.qty)})`));
    const items = deliverables(rec, calc, desc);

    shellReady = false;
    app.innerHTML = `
      <div class="stage stage--result">
        ${viewOnly ? `<div class="quote-actions no-print"><button type="button" class="q-btn primary" data-act="print">Descargar PDF</button></div>` : `<div class="quote-actions no-print">
          <span class="cont-top">${contTop(rec)}</span>
          <a class="q-btn ghost" href="${wa}" target="_blank" rel="noreferrer">Enviar por WhatsApp</a>
          <a class="q-btn ghost" href="${mail}">Enviar por correo</a>
          <button type="button" class="q-btn ghost" data-act="print">Descargar PDF</button>
          ${shareRefs ? '<button type="button" class="q-btn ghost" data-act="share-refs">Enviar mis referencias</button>' : ""}
        </div>`}
        ${refs.length && !CFG.quoteWebhook ? `<p class="refs-note no-print">Subiste ${refs.length} ${refs.length === 1 ? "imagen" : "imágenes"} de referencia: ${shareRefs ? "usa “Enviar mis referencias” o adjúntalas" : "adjúntalas"} en el chat de WhatsApp después de enviar la cotización.</p>` : ""}

        <article class="paper" id="quoteDoc">
          <header class="paper-head">
            <picture><source media="(prefers-color-scheme: dark)" srcset="dist/assets/brand/ferax-wordmark-light.svg"><img src="dist/assets/brand/ferax-wordmark-blue.svg" alt="Ferax Studio" width="92" height="54"></picture>
            <dl class="paper-meta">
              <div><dt>Presupuesto</dt><dd>${esc(rec.i)}</dd></div>
              <div><dt>Emitido</dt><dd>${fmtDate(rec.t)}</dd></div>
              <div><dt>Válido hasta</dt><dd>${fmtDate(valid)}</dd></div>
            </dl>
          </header>
          <p class="paper-for"><span>Propuesta para</span><strong>${esc(client)}</strong>${forLine ? `<em>${forLine}</em>` : ""}</p>

          <h3 class="paper-title">Presupuesto</h3>
          <p class="paper-sub">Términos del servicio</p>
          <p class="paper-text">Producción fotográfica${hasVideo ? " y audiovisual" : ""} para ${esc(client)}: ${esc(svcPhrase)}. Cualquier requerimiento adicional podrá cotizarse por separado.</p>
          <p class="paper-text">El presupuesto incluye preproducción, sesión${hasVideo ? " fotográfica y de video" : " fotográfica"}, edición y entrega final del material. Este presupuesto es válido hasta el ${fmtDate(valid)}.</p>

          <ul class="paper-list">${items.map((t, i) => `<li style="--i:${i}"><i aria-hidden="true"></i><span>${esc(t)}</span></li>`).join("")}</ul>

          <div class="paper-total">
            <p class="paper-total-label">Inversión total</p>
            <p class="paper-total-num"><span class="amount" data-count="doc-total">${money(calc.subtotal)}</span><span class="plus"> USD + IVA</span></p>
            <p class="paper-total-note">IVA (${Math.round(ivaRate * 100)}%): ${money(iva, true)} · Total con IVA: ${money(calc.subtotal + iva, true)} USD</p>
            <p class="paper-total-note">Precios en dólares estadounidenses (USD).</p>
            ${calc.review ? '<p class="paper-flag">Este proyecto necesita una revisión más detallada, así que lo confirmamos contigo antes de cerrar el precio.</p>' : ""}
          </div>
          ${confirmNote()}
        </article>

        ${viewOnly ? "" : `<section class="go-on no-print" id="goOn" aria-live="polite">${contBox(rec, wa)}</section>`}

        ${viewOnly ? "" : `<section class="review no-print" aria-label="Tus respuestas">
          <div class="review-head"><h3>Revisa tus respuestas</h3><p>¿Te equivocaste en algo? Cámbialo y el presupuesto se actualiza.</p></div>
          <ul>${steps().map((s, i) => `<li><div><strong>${esc(stepLabel(s))}</strong><span>${esc(summaryFor(s, rec))}</span></div>
            <button type="button" class="q-btn ghost sm" data-act="goto" data-step="${i}">Cambiar</button></li>`).join("")}</ul>
        </section>

        <section class="process no-print" aria-label="Así de fácil es el proceso">
          <p class="eyebrow">Así de fácil es el proceso</p>
          <ol>${(CFG.process || []).map((p, i) => `<li style="--i:${i}"><span class="dot">${i + 1}</span><strong>${esc(p.label)}</strong><small>${esc(p.text)}</small></li>`).join("")}</ol>
          <div class="quote-actions">
            <button type="button" class="q-btn ghost" data-act="restart">Hacer otra cotización</button>
          </div>
        </section>`}
      </div>`;
    app.firstElementChild.classList.add("enter");
    if (window.FeraxAnim) window.FeraxAnim.scan(app, "r-");
    scrollToApp();
  }

  // Nota amarilla: confirmación por un administrador + a quién escribir. Se edita en el panel.
  /* ---------- "Quiero continuar" ----------
     Ver el precio ya deja la cotización en el panel de Ferax (como "curioso").
     Este botón avisa que la persona quiere avanzar: pasa a "Quiere continuar" y le llega un correo a Ferax. */
  let contOpen = false;
  let contPref = "WhatsApp";
  function contTop(rec) {
    return rec.cont
      ? '<span class="q-btn primary is-done" aria-disabled="true">' + CHECK + 'Solicitud enviada</span>'
      : '<button type="button" class="q-btn primary" data-act="continue">Quiero continuar</button>';
  }
  // A dónde le vamos a escribir, en palabras.
  function contactLine(rec, how) {
    const tel = rec.c.p ? `al WhatsApp ${rec.c.p}` : "por WhatsApp";
    const mail = rec.c.e ? `al correo ${rec.c.e}` : "por correo";
    return how === "Correo" ? mail : how === "Ambos" ? `${tel} y ${mail}` : tel;
  }
  function contBox(rec, wa) {
    const name = (rec.c.n || "").split(" ")[0];
    if (rec.cont) {
      const how = (rec.w && (rec.w.contact || rec.w.prefer)) || "WhatsApp";
      return `<p class="go-on-eyebrow">Solicitud enviada</p>
        <h3>¡Listo${name ? ", " + esc(name) : ""}! Tu presupuesto pasó a revisión.</h3>
        <p>Lo revisamos y te contactamos lo antes posible ${esc(contactLine(rec, how))}. Si quieres adelantarte, escríbenos.</p>
        <a class="q-btn ghost" href="${wa}" target="_blank" rel="noreferrer">Escribir por WhatsApp</a>`;
    }
    if (contOpen) {
      const needMail = contPref !== "WhatsApp" && !rec.c.e;
      return `<p class="go-on-eyebrow">Último paso</p>
        <h3>¿Por dónde te contactamos?</h3>
        <p>Revisamos tu presupuesto y te escribimos lo antes posible para afinar los detalles.</p>
        ${seg("cpref", ["WhatsApp", "Correo", "Ambos"], contPref, "cpref", "Por dónde te contactamos")}
        <p class="cont-dest" id="contDest">Te escribiremos ${esc(contactLine(rec, contPref))}.</p>
        <label class="qfield cont-mail" id="contMailBox"${needMail ? "" : " hidden"}><span>Tu correo *</span>
          <input type="email" id="contMail" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="tu@correo.com"></label>
        <p class="q-error" id="contErr" role="alert"></p>
        <div class="go-on-btns"><button type="button" class="q-btn primary lg" data-act="cont-send">Enviar solicitud</button>
          <button type="button" class="q-btn ghost" data-act="cont-cancel">Cancelar</button></div>`;
    }
    return `<p class="go-on-eyebrow">Siguiente paso</p>
      <h3>¿Te gusta la propuesta?</h3>
      <p>Toca <strong>Quiero continuar</strong> y tu presupuesto pasa a revisión. Te contactamos lo antes posible para afinar los detalles. No pagas nada todavía.</p>
      <button type="button" class="q-btn primary lg" data-act="continue">Quiero continuar</button>`;
  }
  function redrawCont(focusFirst) {
    const rec = state.result; if (!rec) return;
    const wa = `https://wa.me/${CFG.brand.whatsapp}?text=${encodeURIComponent(plainText(rec))}`;
    const box = app.querySelector("#goOn");
    if (!box) return;
    box.innerHTML = contBox(rec, wa);
    box.classList.remove("is-done"); void box.offsetWidth; box.classList.add("is-done");
    box.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "center" });
    if (focusFirst) { const r = box.querySelector("input:checked"); if (r) r.focus({ preventScroll: true }); }
  }
  function openContinue() {
    const rec = state.result; if (!rec || rec.cont || viewOnly) return;
    contOpen = true;
    contPref = (rec.w && rec.w.prefer) || "WhatsApp";
    redrawCont(true);
  }
  function sendContinueChecked() {
    const rec = state.result; if (!rec || rec.cont) return;
    const err = app.querySelector("#contErr");
    if (contPref !== "WhatsApp" && !rec.c.e) {
      const v = String((app.querySelector("#contMail") || {}).value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { if (err) { err.textContent = "Escribe tu correo para poder contactarte."; shakeEl(err); } return; }
      rec.c.e = v; state.c.e = v;
    }
    rec.w = Object.assign({}, rec.w, { contact: contPref });
    contOpen = false;
    sendContinue();
  }
  function sendContinue() {
    const rec = state.result; if (!rec || rec.cont || viewOnly) return;
    rec.cont = Date.now();
    persist();
    const wa = `https://wa.me/${CFG.brand.whatsapp}?text=${encodeURIComponent(plainText(rec))}`;
    if (CFG.quoteWebhook) {
      const plain = Object.assign({}, rec); delete plain.cont;
      try {
        fetch(CFG.quoteWebhook, {
          method: "POST", mode: "no-cors", keepalive: true,
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ token: Q.encodeQuote(plain), text: plainText(rec), summary: summaryLine(rec), files: [], intent: "continuar" }),
        }).catch(() => {});
      } catch (e) { /* sin conexión: queda el WhatsApp */ }
    } else {
      window.open(wa, "_blank", "noopener");
    }
    const top = app.querySelector(".cont-top"); if (top) top.innerHTML = contTop(rec);
    redrawCont(false);
  }

  function confirmNote() {
    const c = CFG.confirm || {};
    if (!c.note && !c.phone && !c.email) return "";
    const d = String(c.phone || "").replace(/\D/g, "");
    const shown = d.length === 11 && d.startsWith("503") ? `+503 ${d.slice(3, 7)} ${d.slice(7)}` : (d ? "+" + d : "");
    const links = [
      d ? `<a href="https://wa.me/${d}" target="_blank" rel="noreferrer">WhatsApp ${esc(shown)}</a>` : "",
      c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : "",
    ].filter(Boolean).join('<span aria-hidden="true"> · </span>');
    return `<div class="paper-confirm">${c.note ? `<p>${esc(c.note)}</p>` : ""}
      ${c.name || links ? `<p class="who">${c.name ? `<strong>${esc(c.name)}</strong>` : ""}${links ? `<span>${links}</span>` : ""}</p>` : ""}</div>`;
  }

  // Resumen de cada paso para "Revisa tus respuestas".
  function stepLabel(s) {
    if (s.id === "svc") return s.name + " · cantidad";
    if (s.id === "style") return (Q.find(CFG.services, s.svc) || {}).label + " · tipo de foto";
    return s.name;
  }
  function summaryFor(s, rec) {
    const a = rec.a;
    const d = Q.describe(CFG, a);
    const labels = (list, ids) => ids.map((id) => (Q.find(list, id) || {}).label).filter(Boolean);
    switch (s.id) {
      case "contact": return [rec.c.n, rec.c.b, rec.c.s || (rec.c.ns ? "sin redes aún" : ""), rec.c.p, rec.c.e, rec.w && rec.w.prefer ? "por " + rec.w.prefer : ""].filter(Boolean).join(" · ");
      case "services": return d.services.map((x) => x.label).join(", ");
      case "svc": {
        const x = d.services.find((y) => y.id === s.svc) || {};
        return [x.qty, x.focus, s.refs ? refsSummary(rec) : ""].filter(Boolean).join(" · ");
      }
      case "style": {
        const x = d.services.find((y) => y.id === s.svc) || {};
        return [x.styles && x.styles.join(", "), x.stylingLabel ? (x.styling ? "con " : "sin ") + lc(x.stylingLabel) : "", s.refs ? refsSummary(rec) : ""].filter(Boolean).join(" · ");
      }
      case "video": return d.videos.length ? d.videos.map((v) => `${v.label}: ${lc(v.qty)}`).join(" · ") : "Solo fotografía";
      case "usage": return d.usages.join(", ");
      case "delivery": return `${(Q.find(CFG.photoLevels, a.photos) || {}).label || ""} · edición profesional`;
      case "where": return [(Q.find(CFG.locations, a.location) || {}).label, rec.w && rec.w.place, rec.w && rec.w.placeNotes, rec.w && rec.w.maps ? "ubicación en Google Maps" : ""].filter(Boolean).join(" · ");
      case "when": return [(Q.find(CFG.urgencies, a.urgency) || {}).label, rec.w && rec.w.date].filter(Boolean).join(" · ");
      case "extras": return d.extras.join(", ") || "Ninguno";
    }
    return "";
  }
  function refsSummary(rec) {
    const w = rec.w || {};
    const parts = [w.refImgs ? `${w.refImgs} ${w.refImgs === 1 ? "imagen" : "imágenes"}` : "", (w.refs || []).length ? `${w.refs.length} ${w.refs.length === 1 ? "enlace" : "enlaces"}` : ""].filter(Boolean);
    return parts.length ? "referencias: " + parts.join(" y ") : "sin referencias";
  }

  /* ---------- Imágenes de referencia: se reducen en el navegador antes de guardarlas ---------- */
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = 1600;
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * k));
        c.height = Math.max(1, Math.round(img.naturalHeight * k));
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("formato")); };
      img.src = url;
    });
  }
  async function addRefs(fileList) {
    const status = document.getElementById("refStatus");
    const files = [...fileList].filter((f) => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
    const room = MAX_REFS - refs.length;
    if (!files.length) { if (status) status.textContent = "Elige imágenes (JPG, PNG, WebP o HEIC)."; return; }
    if (status) status.textContent = "Preparando imágenes…";
    let failed = 0;
    for (const f of files.slice(0, room)) {
      try { refs.push({ name: f.name.replace(/\.[^.]+$/, "") + ".jpg", data: await shrink(f) }); } catch (e) { failed++; }
    }
    saveRefs();
    redrawRefs();
    const st = document.getElementById("refStatus");
    if (st) st.textContent = [files.length > room ? `Máximo ${MAX_REFS} imágenes.` : "", failed ? `${failed} no se pudo leer.` : ""].filter(Boolean).join(" ");
    updatePack();
  }
  function redrawRefs() {
    const box = document.querySelector('[data-f="refs"]');
    if (!box) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = refsBlock();
    box.querySelector("#refsGrid").replaceWith(tmp.querySelector("#refsGrid"));
  }
  async function shareRefs() {
    const files = await Promise.all(refs.map(async (r, i) => {
      const blob = await (await fetch(r.data)).blob();
      return new File([blob], r.name || `referencia-${i + 1}.jpg`, { type: "image/jpeg" });
    }));
    const data = { files, text: `Referencias para la cotización ${state.result ? state.result.i : ""}` };
    if (navigator.canShare && navigator.canShare(data)) {
      try { await navigator.share(data); } catch (e) { /* cancelado */ }
    }
  }

  function scrollToApp() {
    const top = Math.max(0, app.getBoundingClientRect().top + window.scrollY - 80);
    window.scrollTo({ top, behavior: reduce() ? "auto" : "smooth" });
  }

  /* ---------- Eventos ---------- */
  function svcState(id) { return (state.svc[id] = state.svc[id] || {}); }

  app.addEventListener("change", (e) => {
    const t = e.target;
    const k = t.dataset && t.dataset.k;
    if (!k) return;
    if (k === "cpref") { contPref = t.value; moveSeg(t); updateContDest(); return; }
    if (k === "service") {
      state.services = t.checked ? [...state.services, t.value] : state.services.filter((id) => id !== t.value);
      state.services.sort((a, b) => CFG.services.findIndex((s) => s.id === a) - CFG.services.findIndex((s) => s.id === b));
      renderFrames(steps());
    } else if (k === "kind") {
      const s = svcState(t.dataset.svc);
      s.kind = t.value;
      const svc = Q.find(CFG.services, t.dataset.svc);
      const g = (svc.focusGroups || []).find((x) => x.id === t.value);
      if (s.focus && !(g && g.items.includes(s.focus))) delete s.focus;
      rerenderBody();
    } else if (k === "c.cc") {
      state.c.cc = t.value;
      state.c.p = fmtPhone(state.c.cc, state.c.p);
      const tel = app.querySelector("#qTel");
      if (tel) { tel.value = state.c.p; tel.placeholder = state.c.cc === "503" ? "7000-0000" : t.value ? "Número" : "+ código y número"; tel.focus(); }
    } else if (k === "c.ns") {
      state.c.ns = t.checked;
      const box = t.closest(".social-field");
      const inp = app.querySelector("#qSocial");
      const hint = app.querySelector("#socialHint");
      if (box) box.classList.toggle("is-off", t.checked);
      if (inp) { inp.disabled = t.checked; if (t.checked) inp.value = ""; else { inp.value = state.c.s; inp.focus(); } }
      if (hint) hint.innerHTML = t.checked ? "Sin problema: muchas marcas empiezan justo con las fotos." : socialHintHtml();
    } else if (k === "focus" || k === "qty" || k === "styling") {
      const before = svcState(t.dataset.svc).focus;
      svcState(t.dataset.svc)[k] = t.value;
      if (k === "qty") {
        delete svcState(t.dataset.svc).units;
        const ex = app.querySelector(`input[data-k="exact"][data-svc="${t.dataset.svc}"]`);
        if (ex) ex.value = "";
      }
      if (k === "focus" && (t.value === "Otro" || before === "Otro")) {
        rerenderBody();
        const box = app.querySelector('input[data-k="focusText"]');
        if (box) box.focus();
      }
    } else if (k === "style") {
      const s = svcState(t.dataset.svc);
      if (t.type === "radio") s.styles = [t.value];
      else s.styles = t.checked ? [...(s.styles || []), t.value] : (s.styles || []).filter((x) => x !== t.value);
      renderFrames(steps());
    } else if (k === "refs") {
      addRefs(t.files).then(() => { t.value = ""; });
    } else if (k === "videonone") {
      state.videoNone = t.checked;
      if (t.checked) state.video = {};
      rerenderBody();
    } else if (k === "video") {
      if (t.checked) {
        const vt = Q.find(CFG.videoTypes, t.value);
        state.video[t.value] = (vt.quantities[1] || vt.quantities[0]).id;
        state.videoNone = false;
      } else delete state.video[t.value];
      rerenderBody();
    } else if (k === "vcam") {
      if (!state.videoCam) state.videoCam = {};
      state.videoCam[t.dataset.vid] = t.value === "cam";
    } else if (k === "vqty") {
      state.video[t.dataset.vid] = t.value;
      delete state.videoN[t.dataset.vid];
      const ex = app.querySelector(`input[data-k="vexact"][data-vid="${t.dataset.vid}"]`);
      if (ex) ex.value = "";
    } else if (k === "usage") {
      state.usages = t.checked ? [...state.usages, t.value] : state.usages.filter((x) => x !== t.value);
    } else if (k === "extra") {
      state.extras = t.checked ? [...state.extras, t.value] : state.extras.filter((id) => id !== t.value);
      const x = Q.find(CFG.extras, t.value);
      if (x && x.perUnit) {
        if (t.checked && !state.extraQty[x.id]) state.extraQty[x.id] = 1;
        rerenderBody();
        if (t.checked) { const q = app.querySelector(`input[data-k="xqty"][data-x="${x.id}"]`); if (q) q.focus(); }
      }
    } else if (["photos", "edit", "location", "urgency", "biz", "found", "prefer"].includes(k)) {
      state[k] = t.value;
      if (k === "location") rerenderBody();
      if (k === "prefer") {
        // Sin redibujar: la píldora se desliza y el correo pasa a ser obligatorio u opcional.
        moveSeg(t);
        const req = app.querySelector('[data-f="c.e"] .req');
        if (req) req.hidden = t.value === "WhatsApp";
      }
    } else if (k === "date") {
      state.date = t.value;
    }
    liveCheck();
    persist();
    updatePack();
  });

  // Mientras se corrige, el recuadro rojo desaparece en cuanto el dato está bien.
  function liveCheck(only) {
    const step = steps()[state.step];
    if (!step) return;
    markFields(step, "live", only);
    clearStepErrorIfFixed();
  }

  // Al salir de un campo con un dato incompleto (correo, WhatsApp, enlace), se marca en rojo.
  app.addEventListener("focusout", (e) => {
    const t = e.target;
    if (!t.dataset || !t.dataset.k || !String(t.value || "").trim()) return;
    const holder = t.closest("[data-f]");
    if (holder && ["c.p", "c.e", "c.s", "maps", "place"].includes(holder.dataset.f)) liveCheck(holder.dataset.f);
  });

  app.addEventListener("input", (e) => {
    const k = e.target.dataset && e.target.dataset.k;
    if (!k) return;
    if (k === "c.p") {
      // Guiones automáticos sin perder la posición del cursor.
      const el = e.target;
      const pos = el.selectionStart || 0;
      const before = el.value.slice(0, pos).replace(/\D/g, "").length;
      const f = fmtPhone(state.c.cc, el.value);
      state.c.p = f;
      if (f !== el.value && countryOf(state.c.cc).cc) {
        el.value = f;
        let at = 0, seen = 0;
        for (let j = 0; j < f.length && seen < before; j++) { if (/\d/.test(f[j])) seen++; at = j + 1; }
        try { el.setSelectionRange(at, at); } catch (err) { /* algunos teclados no lo permiten */ }
      }
    } else if (k.startsWith("c.") && k !== "c.ns" && k !== "c.cc") {
      state.c[k.slice(2)] = e.target.value;
      if (k === "c.e") updateMailSug();
      if (k === "c.s") { const h = app.querySelector("#socialHint"); if (h) h.innerHTML = socialHintHtml(); }
    } else if (k === "place") state.place = e.target.value;
    else if (k === "placeNotes") state.placeNotes = e.target.value;
    else if (k === "xqty") {
      const n = Math.round(Number(e.target.value));
      state.extraQty[e.target.dataset.x] = n >= 1 ? Math.min(n, 50) : "";
      updatePack();
    } else if (k === "xnote") state.extraNotes[e.target.dataset.x] = e.target.value;
    else if (k === "maps") state.maps = e.target.value;
    else if (k === "refLinks") { state.refLinks = e.target.value; updatePack(); }
    else if (k === "focusText") svcState(e.target.dataset.svc).focusText = e.target.value;
    else if (k === "vexact") {
      const id = e.target.dataset.vid;
      const n = Math.round(Number(e.target.value));
      if (n >= 1) {
        state.video[id] = "exact"; state.videoN[id] = Math.min(n, 99);
        app.querySelectorAll(`input[data-k="vqty"][data-vid="${id}"]`).forEach((r) => { r.checked = false; });
      } else if (state.video[id] === "exact") { state.video[id] = (Q.find(CFG.videoTypes, id).quantities[0] || {}).id; delete state.videoN[id]; }
      updatePack();
    } else if (k === "exact") {
      const s = svcState(e.target.dataset.svc);
      const n = Math.round(Number(e.target.value));
      if (n >= 1) {
        s.qty = "exact"; s.units = Math.min(n, 999);
        app.querySelectorAll(`input[data-k="qty"][data-svc="${e.target.dataset.svc}"]`).forEach((r) => { r.checked = false; });
      } else if (s.qty === "exact") { delete s.qty; delete s.units; }
      updatePack();
    } else return;
    liveCheck();
    persist();
  });

  app.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox" && e.target.type !== "radio") {
      e.preventDefault();
      go("next");
    }
  });

  app.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (btn) go(btn.dataset.act, btn);
  });

  function shake() {
    const err = document.getElementById("stepError");
    if (!err) return;
    err.classList.remove("shake");
    void err.offsetWidth;
    err.classList.add("shake");
  }

  // Marca todo lo que falta en el paso, muestra un aviso y lleva la vista al primer recuadro en rojo.
  function flagStep(step) {
    const P = markFields(step, "all");
    const err = document.getElementById("stepError");
    if (err) err.textContent = P.length > 1 ? "Revisa lo marcado en rojo." : (P[0] ? P[0].msg : "");
    shake();
    const first = document.querySelector("#stepBody .is-invalid");
    if (first) {
      first.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "center" });
      const inp = first.querySelector("input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea");
      if (inp) setTimeout(() => inp.focus({ preventScroll: true }), reduce() ? 0 : 350);
    }
  }

  function useMyLocation() {
    const st = document.getElementById("geoStatus");
    if (!navigator.geolocation) { if (st) st.textContent = "Tu navegador no permite compartir la ubicación. Pega el enlace de Google Maps."; return; }
    if (st) st.textContent = "Buscando tu ubicación…";
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: la, longitude: lo } = pos.coords;
      state.maps = `https://www.google.com/maps?q=${la.toFixed(6)},${lo.toFixed(6)}`;
      const inp = app.querySelector('input[data-k="maps"]');
      if (inp) inp.value = state.maps;
      if (st) st.textContent = "Listo: agregamos tu ubicación actual.";
      persist(); liveCheck();
    }, () => {
      if (st) st.textContent = "No pudimos obtener tu ubicación. Puedes pegar el enlace de Google Maps.";
    }, { enableHighAccuracy: true, timeout: 12000 });
  }

  function go(act, btn) {
    if (act === "print") { window.print(); return; }
    if (act === "continue") { openContinue(); return; }
    if (act === "cont-send") { sendContinueChecked(); return; }
    if (act === "cont-cancel") { contOpen = false; redrawCont(false); return; }
    if (act === "gallery") { openGallery(btn.dataset.g, btn.dataset.t, btn.dataset.pick); return; }
    if (act === "mv-mail") {
      // Escribió su correo en el campo de redes: lo pasamos al campo de correo.
      if (!state.c.e.trim()) state.c.e = state.c.s.trim();
      state.c.s = "";
      const mi = app.querySelector("#qMail"); if (mi) mi.value = state.c.e;
      const si = app.querySelector("#qSocial"); if (si) { si.value = ""; si.focus(); }
      const h = app.querySelector("#socialHint"); if (h) h.innerHTML = socialHintHtml();
      updateMailSug(); persist(); liveCheck();
      return;
    }
    if (act === "mail") {
      const local = state.c.e.split("@")[0].trim();
      state.c.e = local + "@" + btn.dataset.d;
      const inp = document.getElementById("qMail");
      if (inp) { inp.value = state.c.e; inp.focus(); }
      updateMailSug(); persist(); liveCheck();
      return;
    }
    if (act === "geo") { useMyLocation(); return; }
    if (act === "ref-del") { refs.splice(Number(btn.dataset.i), 1); saveRefs(); redrawRefs(); updatePack(); return; }
    if (act === "share-refs") { shareRefs(); return; }
    if (act === "restart") { contOpen = false; state = fresh(); refs = []; saveRefs(); seenPack.clear(); persist(); shellReady = false; dir = 1; render(); focusTitle(); return; }
    if (act === "goto") {
      // Corregir una respuesta desde el presupuesto: se vuelve a ese paso y luego se actualiza el mismo presupuesto.
      state.editing = state.result || state.editing;
      state.result = null;
      state.step = Math.max(0, Math.min(Number(btn && btn.dataset.step) || 0, steps().length - 1));
      dir = -1; persist(); shellReady = false; render(); focusTitle(); scrollToApp(); return;
    }
    const list = steps();
    if (act === "update") {
      for (let i = 0; i < list.length; i++) {
        const msg = validate(list[i]);
        if (msg) {
          dir = i < state.step ? -1 : 1;
          state.step = i; persist(); render(); focusTitle(); flagStep(list[i]);
          return;
        }
      }
      submit();
      return;
    }
    if (act === "back") {
      dir = -1;
      state.step = Math.max(0, state.step - 1);
    } else if (act === "next") {
      if (validate(list[state.step])) { flagStep(list[state.step]); return; }
      if (state.step === list.length - 1) { submit(); return; }
      dir = 1;
      state.step += 1;
    }
    persist();
    render();
    focusTitle();
  }

  function socialHintHtml() {
    return looksLikeMail(state.c.s)
      ? `<span class="f-warn">Eso parece un correo. Aquí va el Instagram o la web de tu marca. <button type="button" class="linkish" data-act="mv-mail">Usarlo como mi correo</button></span>`
      : "No es tu correo: es el usuario de Instagram, Facebook o TikTok, o tu página web.";
  }
  function updateContDest() {
    const rec = state.result; if (!rec) return;
    const d = app.querySelector("#contDest"); if (d) d.textContent = `Te escribiremos ${contactLine(rec, contPref)}.`;
    const m = app.querySelector("#contMailBox"); if (m) m.hidden = !(contPref !== "WhatsApp" && !rec.c.e);
    const err = app.querySelector("#contErr"); if (err) err.textContent = "";
  }
  function shakeEl(el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }

  /* ---------- Galería grande (fotos o videos de ejemplo) ---------- */
  let lb = null;
  function pickInput(pick) {
    if (!pick) return null;
    const [kind, a, b] = pick.split(":");
    if (kind === "service") return app.querySelector(`input[data-k="service"][value="${a}"]`);
    if (kind === "style") return app.querySelector(`input[data-k="style"][data-svc="${a}"][value="${b}"]`);
    if (kind === "video") return app.querySelector(`input[data-k="video"][value="${a}"]`);
    return null;
  }
  function openGallery(key, title, pick) {
    const items = galleryItems(key || "");
    if (!items.length) return;
    closeGallery(true);
    const el = document.createElement("div");
    el.className = "qlb";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Ejemplos de " + (title || ""));
    el.innerHTML = `<div class="qlb-box">
        <div class="qlb-top"><strong>${esc(title || "")}</strong><span class="qlb-count" aria-live="polite"></span>
          <button type="button" class="qlb-x" data-lb="close" aria-label="Cerrar">${ICON_X}</button></div>
        <div class="qlb-stage"><div class="qlb-media"></div>
          ${items.length > 1 ? '<button type="button" class="qlb-nav prev" data-lb="prev" aria-label="Anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="qlb-nav next" data-lb="next" aria-label="Siguiente"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' : ""}</div>
        ${items.length > 1 ? `<div class="qlb-thumbs">${items.map((it, i) => `<button type="button" data-lb="go" data-i="${i}" aria-label="${it.type === "video" ? "Video" : "Foto"} ${i + 1}"><img src="${esc(it.sm)}" alt="" loading="lazy">${it.type === "video" ? `<i>${ICON_PLAY}</i>` : ""}</button>`).join("")}</div>` : ""}
        ${pick && pickInput(pick) ? '<div class="qlb-foot"><button type="button" class="q-btn primary" data-lb="pick"></button></div>' : ""}
      </div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add("qlb-open");
    lb = { el, items, i: 0, pick, title: title || "", back: document.activeElement };
    showLb(0);
    updatePickBtn();
    el.addEventListener("click", onLbClick);
    let x0 = null;
    el.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 45 && e.target.closest(".qlb-stage")) showLb(lb.i + (dx < 0 ? 1 : -1));
    });
    requestAnimationFrame(() => el.classList.add("in"));
    const x = el.querySelector(".qlb-x"); if (x) x.focus({ preventScroll: true });
  }
  function showLb(i) {
    if (!lb) return;
    const n = lb.items.length;
    lb.i = (i + n) % n;
    const it = lb.items[lb.i];
    const media = lb.el.querySelector(".qlb-media");
    media.innerHTML = it.type === "video"
      ? `<video src="${esc(it.src)}" poster="${esc(it.poster || "")}" controls autoplay playsinline></video>`
      : `<img src="${esc(it.src)}" alt="Ejemplo ${lb.i + 1} de ${esc(lb.title)}">`;
    const m = media.firstElementChild;
    m.classList.add("is-loading");
    const done = () => m.classList.remove("is-loading");
    if (m.tagName === "IMG") { if (m.complete) done(); else { m.onload = done; m.onerror = done; } } else { m.onloadeddata = done; setTimeout(done, 600); }
    lb.el.querySelector(".qlb-count").textContent = n > 1 ? `${lb.i + 1} de ${n}` : "";
    lb.el.querySelectorAll(".qlb-thumbs button").forEach((b, j) => {
      b.classList.toggle("on", j === lb.i);
      if (j === lb.i) b.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce() ? "auto" : "smooth" });
    });
    // Precarga la siguiente para que pase sin espera.
    const nx = lb.items[(lb.i + 1) % n];
    if (nx && nx.type === "img") { const im = new Image(); im.src = nx.src; }
  }
  function updatePickBtn() {
    if (!lb) return;
    const b = lb.el.querySelector('[data-lb="pick"]');
    const inp = pickInput(lb.pick);
    if (!b || !inp) return;
    b.innerHTML = inp.checked ? CHECK + "Ya está elegido · Cerrar" : "Elegir " + esc(lb.title);
    b.classList.toggle("is-done", inp.checked);
  }
  function onLbClick(e) {
    const b = e.target.closest("[data-lb]");
    if (!b) { if (e.target === lb.el) closeGallery(); return; }
    const a = b.dataset.lb;
    if (a === "close") closeGallery();
    else if (a === "prev") showLb(lb.i - 1);
    else if (a === "next") showLb(lb.i + 1);
    else if (a === "go") showLb(Number(b.dataset.i));
    else if (a === "pick") {
      const inp = pickInput(lb.pick);
      if (inp && !inp.checked) inp.click();
      closeGallery();
    }
  }
  function closeGallery(now) {
    if (!lb) return;
    const { el, back } = lb;
    lb = null;
    document.documentElement.classList.remove("qlb-open");
    const v = el.querySelector("video"); if (v) v.pause();
    if (now || reduce()) el.remove();
    else { el.classList.remove("in"); setTimeout(() => el.remove(), 260); }
    if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (e) => {
    if (!lb) return;
    if (e.key === "Escape") { e.preventDefault(); closeGallery(); }
    else if (e.key === "ArrowRight") showLb(lb.i + 1);
    else if (e.key === "ArrowLeft") showLb(lb.i - 1);
    else if (e.key === "Tab") {
      // El foco se queda dentro de la galería.
      const f = [...lb.el.querySelectorAll("button, video[controls]")].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Las fotos de cada servicio se van turnando (escalonadas, no todas a la vez).
  if (!reduce()) {
    let tick = 0;
    setInterval(() => {
      if (document.hidden || lb) return;
      tick++;
      document.querySelectorAll("#quoteApp .ph-slides").forEach((ph, k) => {
        if ((tick + k) % 3) return;
        const imgs = ph.querySelectorAll("img");
        if (imgs.length < 2) return;
        const cur = Math.max(0, [...imgs].findIndex((x) => x.classList.contains("on")));
        const nxt = imgs[(cur + 1) % imgs.length];
        if (!nxt.complete || !nxt.naturalWidth) return;
        imgs[cur].classList.remove("on");
        nxt.classList.add("on");
      });
    }, 1100);
  }

  function focusTitle() {
    const t = document.getElementById("stepTitle");
    if (t) {
      t.focus({ preventScroll: true });
      const stage = document.getElementById("stage");
      if (stage && stage.getBoundingClientRect().top < 0) scrollToApp();
    }
  }

  const verTok = (location.hash.match(/^#ver=(FXQ1\.[A-Za-z0-9_-]+)/) || [])[1];
  const verRec = verTok ? Q.decodeQuote(verTok) : null;
  if (verRec && verRec.a && verRec.c) {
    viewOnly = true;
    refs = [];
    state.result = verRec;
    document.title = "Cotización " + verRec.i + " · Ferax Studio";
    renderResult();
  } else render();
})();
