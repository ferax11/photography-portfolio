/*
  FERAX STUDIO — Rebote suave al llegar arriba o abajo de la página.
  Cuando se desliza fuerte contra el borde, el contenido cede unos píxeles y vuelve con un pequeño rebote,
  en vez de frenar en seco. Si el navegador ya hace su propio rebote (Safari con trackpad, iPhone),
  no se suma nada. Respeta "reducir movimiento".
*/
(function () {
  "use strict";
  if (!window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const MAX = 46;          // px máximos que cede el contenido
  const RELEASE = 110;     // ms sin rueda para soltar
  let offset = 0;
  let timer = null;
  let nativeUntil = 0;
  let els = null;

  const targets = () => els || (els = [...document.querySelectorAll("body > main, body > footer, body > .site-footer")]);
  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

  function paint(px, spring) {
    targets().forEach((el) => {
      el.style.transition = spring ? "transform 560ms cubic-bezier(.18,1.35,.4,1)" : "none";
      el.style.transform = px ? `translate3d(0, ${px.toFixed(2)}px, 0)` : "";
    });
  }

  function release() {
    offset = 0;
    paint(0, true);
  }

  function scrollableInside(node, down) {
    for (let el = node; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
        if (down ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
    }
    return false;
  }

  window.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const now = performance.now();
    if (now < nativeUntil) return;
    const y = window.scrollY;
    const max = maxScroll();
    if (y < 0 || y > max) { nativeUntil = now + 500; return; } // el navegador ya está rebotando
    const up = e.deltaY < 0;
    const atEdge = up ? y <= 0 : y >= max - 1;
    if (!atEdge || scrollableInside(e.target, !up)) return;

    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    const push = Math.min(Math.abs(e.deltaY * unit), 140) * 0.22;
    offset += up ? push : -push;
    offset = Math.max(-MAX * 2, Math.min(MAX * 2, offset));
    // Resistencia: cuanto más cede, más cuesta.
    const shown = MAX * Math.tanh(offset / MAX);

    requestAnimationFrame(() => {
      const yy = window.scrollY;
      if (yy < 0 || yy > maxScroll()) { nativeUntil = performance.now() + 500; release(); return; }
      paint(shown, false);
    });
    clearTimeout(timer);
    timer = setTimeout(release, RELEASE);
  }, { passive: true });
})();
