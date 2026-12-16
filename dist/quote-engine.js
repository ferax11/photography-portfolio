/*
  FERAX STUDIO — MOTOR DE COTIZACIÓN
  Lo usan el cotizador público y el panel admin. Es una función pura:
  (configuración de precios, respuestas del cliente) -> cotización.
*/
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FeraxQuote = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Campos que están expresados en horas. Al publicar se convierten a dólares.
  const HOUR_FIELDS = {
    services: ["preHours", "shootBase", "shootPerUnit", "deliveryHours", "editMin", "stylingBase", "stylingPerUnit"],
    videoTypes: ["baseHours", "perClipHours"],
    locations: ["hours"],
    extras: ["hours"],
  };

  const find = (list, id) => (list || []).find((item) => item.id === id);
  const dflt = (list) => (list || []).find((item) => item.default) || (list || [])[0];
  const pickOr = (list, id) => find(list, id) || dflt(list);
  const roundTo = (n, step) => (step > 1 ? Math.round(n / step) * step : Math.round(n));

  function money(n, cents) {
    const value = Number(n) || 0;
    const showCents = cents !== undefined ? cents : Math.abs(value - Math.round(value)) > 0.004;
    return "$" + value.toLocaleString("en-US", {
      minimumFractionDigits: showCents ? 2 : 0,
      maximumFractionDigits: showCents ? 2 : 0,
    });
  }

  function calculate(cfg, a) {
    const rate = Number(cfg.hourlyRate) || 0;
    const photoLvl = pickOr(cfg.photoLevels, a.photos);
    const editLvl = pickOr(cfg.editLevels, a.edit);
    // Uso de las imágenes: puede ser varios; el recargo es el del uso más exigente.
    const usageIds = (a.usages && a.usages.length ? a.usages : a.usage ? [a.usage] : []);
    const usageList = usageIds.map((id) => find(cfg.usages, id)).filter(Boolean);
    const usage = usageList.length
      ? usageList.reduce((m, u) => ((u.pct || 0) > (m.pct || 0) ? u : m), usageList[0])
      : pickOr(cfg.usages, "");
    const loc = pickOr(cfg.locations, a.location);
    const urg = pickOr(cfg.urgencies, a.urgency);
    const extras = (a.extras || []).map((id) => find(cfg.extras, id)).filter(Boolean);
    const isNum = (v) => typeof v === "number" && v > 0;

    const picks = [];
    (a.services || []).forEach((sel) => {
      const svc = find(cfg.services, sel.id);
      const q = quantityOf(svc, sel);
      if (!svc || !q) return;
      const ids = sel.styles && sel.styles.length ? sel.styles : (sel.style ? [sel.style] : []);
      let sts = ids.map((id) => find(svc.styles, id)).filter(Boolean);
      if (!sts.length) sts = [(svc.styles || [])[0] || { mult: 1, label: "" }];
      // Estilos con precio por unidad (fondo blanco) se cobran aparte; el resto va por tiempo.
      const unit = sts.filter((x) => Array.isArray(x.unitPrices) && x.unitPrices.length);
      const norm = sts.filter((x) => !unit.includes(x));
      // Varios estilos: promedio de tiempos + un poco más por cambiar de montaje.
      const mult = norm.length ? (norm.reduce((s, x) => s + (x.mult || 1), 0) / norm.length) * (1 + 0.12 * (norm.length - 1)) : 0;
      const st = { label: sts.map((x) => x.label).join(" + "), mult, list: sts, unit, norm };
      picks.push({ svc, q, st, styling: Boolean(sel.styling) && (svc.stylingBase > 0 || svc.stylingPerUnit > 0) });
    });
    const vids = [];
    (a.video || []).forEach((v) => {
      const vt = find(cfg.videoTypes, v.id);
      const vq = vt && videoQuantityOf(vt, v);
      if (vt && vq) vids.push({ vt, vq, cam: Boolean(v.cam) });
    });

    const empty = {
      valid: false, byService: [], videos: [], sessionHours: 0, lines: [], photos: 0, hours: 0, subtotal: 0, low: 0, high: 0, mid: 0,
      iva: { low: 0, mid: 0, high: 0 }, total: { low: 0, mid: 0, high: 0 },
      review: false, savings: 0, delivery: "", effectiveRate: 0,
    };
    if (!picks.length) return empty;

    const review = Boolean((loc && loc.review) || (urg && urg.review) || picks.some((p) => p.q.review) || vids.some((v) => v.vq.review));
    const full = picks.filter((p) => p.st.norm.length); // servicios cobrados por tiempo
    const maxOf = (fn, list) => ((list || picks).length ? Math.max(...(list || picks).map(fn)) : 0);
    const rows = [];

    rows.push({
      group: "pre",
      label: "Preproducción y coordinación",
      detail: picks.length > 1 ? "Un solo plan para todos los servicios" : "Brief, referencias y plan de luz",
      hours: maxOf((p) => p.svc.preHours, full),
    });

    let photos = 0;
    picks.forEach((p) => {
      const units = p.q.units;
      p.photos = 0; p.editHours = 0; p.shootHours = 0; p.unitSession = 0;
      if (p.st.norm.length) {
        const shoot = (p.svc.shootBase + p.svc.shootPerUnit * units) * (p.st.mult || 1);
        const n = Math.max(1, Math.round(units * p.svc.photosPerUnit * (photoLvl ? photoLvl.mult : 1)));
        p.photos = n;
        p.editHours = (n * p.svc.editMin / 60) * (editLvl ? editLvl.mult : 1);
        p.shootHours = shoot;
        rows.push({
          group: "prod",
          label: "Producción · " + p.svc.label,
          detail: [p.q.label, p.st.norm.map((x) => x.label).join(" + ")].filter(Boolean).join(" · "),
          hours: shoot,
        });
      }
      p.st.unit.forEach((x) => {
        const dollars = tieredTotal(x.unitPrices, units);
        const each = units > 0 ? dollars / units : 0;
        p.photos += Math.max(1, Math.round(units * (x.photosPerUnit || 1)));
        p.unitSession += units * (x.sessionPerUnit || 0);
        rows.push({
          group: "prod",
          label: x.label + " · " + p.svc.label,
          detail: p.q.label + " · " + money(Math.round(each * 100) / 100) + " c/u",
          dollars,
        });
      });
      photos += p.photos;
      if (p.styling) {
        p.stylingHours = (p.svc.stylingBase || 0) + (p.svc.stylingPerUnit || 0) * units;
        const row = {
          group: "prod",
          label: (p.svc.stylingLabel || "Estilismo") + " · " + p.svc.label,
          detail: "Preparación y montaje de cada pieza",
          hours: p.stylingHours,
        };
        // Mínimo en dólares (ej. food styling desde $200): si el tiempo calculado cuesta menos, se cobra el mínimo.
        const minD = Number(p.svc.stylingMin) || 0;
        if (minD > 0 && p.stylingHours * rate < minD) { delete row.hours; row.dollars = minD; row.detail += " · desde " + money(minD); }
        rows.push(row);
      }
    });

    const dollars = cfg.mode === "dollars";
    let onSetVideo = 0;
    vids.forEach((v) => {
      const cam = v.cam && isNum(v.vt.camPrice); // contenido grabado con cámara profesional
      const row = { group: "video", label: "Video · " + v.vt.label + (cam ? " (con cámara)" : ""), detail: v.vq.label + (v.vt.spec ? " · " + v.vt.spec : "") };
      if (isNum(v.vt.price)) {
        const each = cam ? v.vt.camPrice : v.vt.price;
        row.dollars = each * v.vq.n; // precio fijo por video
        row.detail += " · " + money(each) + " c/u";
      } else {
        row.hours = (v.vt.baseHours || 0) + (v.vt.perClipHours || 0) * v.vq.n;
      }
      // Tiempo en la sesión (informativo): por video si está definido; si no, ~30% del trabajo ocurre en set.
      onSetVideo += cam && typeof v.vt.camSession === "number" ? v.vt.camSession * v.vq.n
        : typeof v.vt.sessionPerClip === "number" ? v.vt.sessionPerClip * v.vq.n
        : dollars ? (v.vq.sessionH || 0) : (row.hours || 0) * 0.3;
      rows.push(row);
    });

    rows.push({
      group: "travel",
      label: "Traslado y montaje",
      detail: loc ? loc.label : "",
      hours: loc ? loc.hours : 0,
    });

    full.forEach((p) => {
      rows.push({
        group: "edit",
        label: "Edición y retoque · " + p.svc.label,
        detail: "≈ " + p.photos + " fotos finales · edición " + (editLvl ? editLvl.label.toLowerCase() : ""),
        hours: p.editHours,
      });
    });

    rows.push({
      group: "delivery",
      label: "Selección y entrega digital",
      detail: urg && urg.days ? "Entrega en " + urg.days : "",
      hours: maxOf((p) => p.svc.deliveryHours, full),
    });

    extras.forEach((x) => {
      const n = extraCount(x, a);
      rows.push(isNum(x.price)
        ? { group: "extra", label: x.label + (x.perUnit ? " · " + n + " " + (n === 1 ? String(x.unitLabel || "").replace(/s\b/, "") : x.unitLabel || "") : ""), detail: x.priceNote || x.desc || "", dollars: x.price * n }
        : { group: "extra", label: x.label, detail: x.desc || "", hours: (x.hours || 0) * n });
    });

    const lines = [];
    let hours = 0;
    rows.forEach((r) => {
      // Montos fijos en dólares (fondo blanco, video, talento) no dependen de la tarifa por hora.
      const fixed = typeof r.dollars === "number";
      const h = fixed ? (rate ? r.dollars / rate : 0) : (r.hours || 0);
      const amount = fixed ? Math.round(r.dollars) : Math.round(Math.round(h * rate * 1000) / 1000); // evita diferencias de redondeo entre horas y dólares
      if (amount <= 0 && h <= 0) return;
      hours += h;
      lines.push({ group: r.group, label: r.label, detail: r.detail, hours: h, amount, fixed });
    });

    let sub = lines.reduce((s, l) => s + l.amount, 0);

    if (urg && urg.pct > 0) {
      lines.push({
        group: "surcharge",
        label: "Recargo por entrega " + urg.label.toLowerCase(),
        detail: "+" + Math.round(urg.pct * 100) + "% · " + (urg.days || ""),
        hours: 0,
        amount: Math.round(sub * urg.pct),
      });
    }
    if (usage && usage.pct > 0) {
      lines.push({
        group: "surcharge",
        label: "Licencia de uso · " + usage.label.toLowerCase(),
        detail: "+" + Math.round(usage.pct * 100) + "%",
        hours: 0,
        amount: Math.round(sub * usage.pct),
      });
    }

    let subtotal = lines.reduce((s, l) => s + l.amount, 0);
    // Mínimo: el general, salvo que todos los servicios tengan su propio mínimo (ej. eventos cortos).
    const minimum = picks.every((p) => isNum(p.svc.minimum))
      ? Math.max(...picks.map((p) => p.svc.minimum))
      : Number(cfg.minimumProject) || 0;
    if (subtotal < minimum) {
      lines.push({
        group: "min",
        label: "Ajuste a tarifa mínima de proyecto",
        detail: "Proyectos pequeños parten desde " + money(minimum),
        hours: 0,
        amount: minimum - subtotal,
      });
      subtotal = minimum;
    }

    const step = Number(cfg.roundTo) || 1;
    const lowPct = Number(cfg.rangeLowPct) || 0;
    const highPct = (Number(cfg.rangeHighPct) || 0) + (review ? Number(cfg.reviewExtraPct) || 0 : 0);
    let low = Math.max(minimum, roundTo(subtotal * (1 - lowPct), step));
    let high = roundTo(subtotal * (1 + highPct), step);
    if (high <= low) high = low + step;
    const mid = roundTo(subtotal, step) || subtotal;

    const iva = Number(cfg.ivaRate) || 0;
    const ivaOf = (n) => Math.round(n * iva * 100) / 100;

    let savings = 0;
    if (picks.length > 1) {
      const shared = full.reduce((s, p) => s + p.svc.preHours + p.svc.deliveryHours, 0)
        - maxOf((p) => p.svc.preHours, full) - maxOf((p) => p.svc.deliveryHours, full)
        + (loc ? loc.hours : 0) * (picks.length - 1);
      savings = Math.round(shared * rate);
    }

    // La duración de la sesión es informativa. En el archivo público (modo dólares) las horas ya no existen,
    // así que se usan los tiempos redondeados que compileForPublic deja en cada cantidad.
    // Duración de la sesión por servicio (informativa).
    picks.forEach((p) => {
      p.session = (dollars
        ? (p.q.sessionH || 0) * p.st.mult + (p.styling ? p.q.stylingH || 0 : 0)
        : p.shootHours + (p.stylingHours || 0)) + p.unitSession;
    });
    const sessionHours = picks.reduce((s, p) => s + p.session, 0) + onSetVideo;
    return {
      valid: true,
      byService: picks.map((p) => ({
        id: p.svc.id, label: p.svc.label, qty: p.q.label, units: p.q.units, unitLabel: p.svc.unitLabel, photos: p.photos,
        styles: p.st.norm.map((x) => x.label), unitStyles: p.st.unit.map((x) => ({ label: x.label, photosPerUnit: x.photosPerUnit || 1 })),
        single: (p.svc.styles || []).length <= 1, deliverText: p.svc.deliverText || "",
        styling: p.styling, stylingLabel: p.svc.stylingLabel || "", session: p.session,
      })),
      videoSession: onSetVideo,
      videos: vids.map((v) => ({ id: v.vt.id, label: v.vt.label + (v.cam && isNum(v.vt.camPrice) ? " (con cámara)" : ""), qty: v.vq.label, n: v.vq.n, spec: v.vt.spec || "" })),
      sessionHours,
      lines,
      photos,
      hours,
      subtotal,
      low,
      mid,
      high,
      iva: { low: ivaOf(low), mid: ivaOf(mid), high: ivaOf(high) },
      total: {
        low: Math.round((low + ivaOf(low)) * 100) / 100,
        mid: Math.round((mid + ivaOf(mid)) * 100) / 100,
        high: Math.round((high + ivaOf(high)) * 100) / 100,
      },
      review,
      savings,
      delivery: urg && urg.days ? urg.days : "",
      effectiveRate: hours > 0 ? subtotal / hours : 0,
    };
  }

  // Cuántas unidades de un extra (ej. 2 modelos). Solo los extras "perUnit" usan la cantidad.
  function extraCount(x, a) {
    if (!x || !x.perUnit) return 1;
    const n = Math.round(Number(((a && a.extraQty) || {})[x.id]));
    return n >= 1 ? Math.min(n, 50) : 1;
  }

  // Resume las respuestas en texto legible (resultado en pantalla, WhatsApp, correo).
  // Cantidad elegida: una opción de la lista o una cantidad exacta que escribió el cliente.
  // Para la exacta, la duración de sesión se interpola entre las opciones (sirve también en el archivo público).
  function quantityOf(svc, sel) {
    if (!svc || !sel) return null;
    if (sel.qty !== "exact") return find(svc.quantities, sel.qty);
    const units = Math.round(Number(sel.units));
    if (!(units > 0) || units > 5000) return null;
    const qs = (svc.quantities || []).filter((q) => q.units > 0).slice().sort((x, y) => x.units - y.units);
    const lerp = (key) => {
      const pts = qs.filter((q) => typeof q[key] === "number");
      if (!pts.length) return undefined;
      if (pts.length === 1) return pts[0][key];
      let i = pts.findIndex((p) => p.units >= units);
      if (i <= 0) i = i === 0 ? 1 : pts.length - 1;
      const a = pts[i - 1], b = pts[i];
      const v = a[key] + ((b[key] - a[key]) * (units - a.units)) / ((b.units - a.units) || 1);
      return Math.max(0, Math.round(v * 2) / 2);
    };
    const firstReview = qs.find((q) => q.review);
    const name = units === 1 ? String(svc.unitLabel || "").replace(/s\b/, "") : svc.unitLabel;
    return {
      id: "exact", label: `${units} ${name}`, units,
      review: Boolean(firstReview && units >= firstReview.units * 0.75),
      sessionH: lerp("sessionH"), stylingH: lerp("stylingH"),
    };
  }

  // Video: una opción de la lista o una cantidad exacta.
  function videoQuantityOf(vt, sel) {
    if (!vt || !sel) return null;
    if (sel.qty !== "exact") return find(vt.quantities, sel.qty);
    const n = Math.round(Number(sel.n));
    if (!(n > 0) || n > 500) return null;
    const firstReview = (vt.quantities || []).filter((q) => q.review).sort((x, y) => x.n - y.n)[0];
    return { id: "exact", label: n === 1 ? "1 video" : n + " videos", n, review: Boolean(firstReview && n >= firstReview.n * 0.75) };
  }

  // Precio por unidad con descuento por volumen (escalonado): las primeras N a un precio, las siguientes a otro…
  function tieredTotal(tiers, units) {
    const list = (tiers || []).filter((t) => Number(t.price) > 0).slice()
      .sort((x, y) => (Number(x.upTo) > 0 ? Number(x.upTo) : Infinity) - (Number(y.upTo) > 0 ? Number(y.upTo) : Infinity));
    let left = units; let from = 0; let total = 0;
    for (const t of list) {
      if (left <= 0) break;
      const cap = Number(t.upTo) > 0 ? Number(t.upTo) : Infinity;
      const n = Math.min(left, Math.max(0, cap - from));
      total += n * Number(t.price); left -= n; from = cap;
    }
    if (left > 0 && list.length) total += left * Number(list[list.length - 1].price);
    return Math.round(total * 100) / 100;
  }

  function describe(cfg, a) {
    const services = (a.services || []).map((sel) => {
      const svc = find(cfg.services, sel.id);
      if (!svc) return null;
      const q = quantityOf(svc, sel);
      const st = find(svc.styles, sel.style);
      const ids = sel.styles && sel.styles.length ? sel.styles : (sel.style ? [sel.style] : []);
      const labels = ids.map((id) => (find(svc.styles, id) || {}).label).filter(Boolean);
      return { id: svc.id, label: svc.label, qty: q ? q.label : "", style: labels.length ? labels.join(" + ") : (st ? st.label : ""), styles: labels, styling: Boolean(sel.styling), stylingLabel: svc.stylingLabel || "", focus: sel.focus || "" };
    }).filter(Boolean);
    const videos = (a.video || []).map((v) => {
      const vt = find(cfg.videoTypes, v.id); const vq = vt && videoQuantityOf(vt, v);
      return vt && vq ? { label: vt.label + (v.cam && vt.camPrice > 0 ? " (con cámara)" : ""), qty: vq.label, spec: vt.spec || "" } : null;
    }).filter(Boolean);
    const usageIds = (a.usages && a.usages.length ? a.usages : a.usage ? [a.usage] : []);
    const pick = (list, id) => (pickOr(list, id) || {}).label || "";
    return {
      services,
      videos,
      photos: pick(cfg.photoLevels, a.photos),
      edit: pick(cfg.editLevels, a.edit),
      usage: usageIds.length ? usageIds.map((id) => (find(cfg.usages, id) || {}).label).filter(Boolean).join(", ") : pick(cfg.usages, a.usage),
      usages: usageIds.map((id) => (find(cfg.usages, id) || {}).label).filter(Boolean),
      location: pick(cfg.locations, a.location),
      urgency: pick(cfg.urgencies, a.urgency),
      extras: (a.extras || []).map((id) => {
        const x = find(cfg.extras, id);
        if (!x) return "";
        const n = extraCount(x, a);
        return x.perUnit ? `${x.label} (${n} ${n === 1 ? String(x.unitLabel || "").replace(/s\b/, "") : x.unitLabel || ""})` : x.label;
      }).filter(Boolean),
    };
  }

  // Publica sin exponer horas ni tarifa: todo se convierte a dólares y la tarifa pasa a 1.
  function compileForPublic(source) {
    const rate = Number(source.hourlyRate) || 0;
    const out = JSON.parse(JSON.stringify(source));
    // Duración de sesión (informativa, redondeada a 0.5 h): se calcula antes de convertir horas a dólares.
    const half = (h) => Math.round(h * 2) / 2;
    (out.services || []).forEach((s) => (s.quantities || []).forEach((q) => {
      q.sessionH = half((s.shootBase || 0) + (s.shootPerUnit || 0) * (q.units || 0));
      q.stylingH = half((s.stylingBase || 0) + (s.stylingPerUnit || 0) * (q.units || 0));
    }));
    (out.videoTypes || []).forEach((v) => (v.quantities || []).forEach((q) => {
      q.sessionH = half(0.3 * ((v.baseHours || 0) + (v.perClipHours || 0) * (q.n || 0)));
    }));
    const conv = (v) => Math.round((Number(v) || 0) * rate * 10000) / 10000;
    Object.keys(HOUR_FIELDS).forEach((listKey) => {
      (out[listKey] || []).forEach((item) => HOUR_FIELDS[listKey].forEach((k) => { item[k] = conv(item[k]); }));
    });
    out.mode = "dollars";
    out.hourlyRate = 1;
    return out;
  }

  // Códigos compactos para pasar la cotización por WhatsApp y recuperarla en el panel.
  function b64uEncode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64uDecode(s) {
    let t = s.replace(/-/g, "+").replace(/_/g, "/");
    while (t.length % 4) t += "=";
    const bin = atob(t);
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }
  function encodeQuote(record) {
    return "FXQ1." + b64uEncode(JSON.stringify(record));
  }
  function decodeQuote(token) {
    try {
      return JSON.parse(b64uDecode(String(token).replace(/^FXQ1\./, "")));
    } catch (e) {
      return null;
    }
  }
  function extractTokens(text) {
    return String(text || "").match(/FXQ1\.[A-Za-z0-9_-]+/g) || [];
  }

  return {
    HOUR_FIELDS, calculate, describe, compileForPublic, money, roundTo, find, tieredTotal, videoQuantityOf, extraCount,
    encodeQuote, decodeQuote, extractTokens,
  };
});
