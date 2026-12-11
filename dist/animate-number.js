/*
  FERAX STUDIO — Cifras animadas (un solo movimiento).
  Cuando una cifra cambia, el número completo baja y sale, y el nuevo entra desde arriba
  como una sola pieza (no dígito por dígito). Respeta "reducir movimiento".

  FeraxAnim.roll(el, clave)  — lee el texto del elemento y lo anima si cambió desde la última vez.
  FeraxAnim.countText        — alias de roll (compatibilidad).
  FeraxAnim.scan(raíz, pref) — anima todo lo que tenga data-count="clave".
*/
(function (root) {
  "use strict";

  if (!document.getElementById("fx-roll-css")) {
    const st = document.createElement("style");
    st.id = "fx-roll-css";
    st.textContent =
      ".roll{position:relative;display:inline-block;overflow:hidden;vertical-align:bottom;padding-block:.08em;margin-block:-.08em;font-variant-numeric:tabular-nums}" +
      ".roll-in{display:inline-block;will-change:transform,opacity}" +
      ".roll-out{position:absolute;left:0;top:.08em;white-space:nowrap;will-change:transform,opacity}";
    document.head.appendChild(st);
  }

  const last = new Map(); // clave -> último texto mostrado
  const reduce = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUR = 720;
  const EASE = "cubic-bezier(.22,.9,.24,1)";

  function roll(el, key, opts) {
    if (!el) return;
    const o = opts || {};
    const next = String(el.textContent).trim();
    const hadKey = last.has(key);
    const prev = last.get(key);
    last.set(key, next);
    if (reduce()) { el.textContent = next; return; }
    if (hadKey && prev === next) { if (!el.querySelector(".roll-in")) el.textContent = next; return; }
    if (!hadKey && o.fromZero === false) { el.textContent = next; return; }

    el.classList.add("roll");
    el.textContent = "";
    const inn = document.createElement("span");
    inn.className = "roll-in";
    inn.textContent = next;
    el.appendChild(inn);

    const dir = o.dir === "up" ? -1 : 1; // 1: el viejo baja, el nuevo viene de arriba
    inn.animate(
      [{ transform: `translateY(${-110 * dir}%)`, opacity: 0, filter: "blur(4px)" }, { transform: "translateY(0)", opacity: 1, filter: "blur(0)" }],
      { duration: o.duration || DUR, easing: EASE, fill: "both" }
    );
    if (hadKey && prev) {
      const out = document.createElement("span");
      out.className = "roll-out";
      out.textContent = prev;
      out.setAttribute("aria-hidden", "true");
      el.appendChild(out);
      const a = out.animate(
        [{ transform: "translateY(0)", opacity: 1, filter: "blur(0)" }, { transform: `translateY(${110 * dir}%)`, opacity: 0, filter: "blur(4px)" }],
        { duration: o.duration || DUR, easing: EASE, fill: "both" }
      );
      a.onfinish = () => out.remove();
    }
  }

  function scan(rootEl, prefix) {
    (rootEl || document).querySelectorAll("[data-count]").forEach((el) => roll(el, (prefix || "") + el.dataset.count));
  }

  root.FeraxAnim = { roll, countText: roll, scan };
})(window);
