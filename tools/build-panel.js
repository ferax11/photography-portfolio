#!/usr/bin/env node
/*
  Crea panel.html: el panel interno cifrado, para abrirlo desde el sitio publicado con "Iniciar sesión con Google".

  - La llave del panel se crea una vez y se guarda en .panel-key.json, en tu computadora (no se sube a GitHub).
  - Esa misma llave se guarda en tu Google Apps Script junto con los correos autorizados (desde Ajustes del panel).
  - Al entrar, Google confirma tu correo; tu Apps Script revisa que esté autorizado y solo entonces entrega la llave.
  - Después de cambiar el panel, vuelve a crearlo con:  node tools/build-panel.js

  panel.html solo tiene el panel cifrado (AES-256-GCM). Sin la llave nadie puede leer tus precios, clientes ni el código.
*/
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const zlib = require("zlib");

const ROOT = path.join(__dirname, "..");
const KEY_FILE = path.join(ROOT, ".panel-key.json");
const OUT = path.join(ROOT, "panel.html");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Junta el panel en un solo HTML: mete dentro los scripts locales (los privados no están en GitHub).
function bundle() {
  let html = fs.readFileSync(path.join(ROOT, "ferax-admin.html"), "utf8");
  html = html.replace(/<script src="([^"?]+)(\?[^"]*)?"><\/script>/g, (m, src) => {
    if (/^(https?:)?\/\//.test(src)) return m;
    const f = path.join(ROOT, src);
    if (!fs.existsSync(f)) return m;
    return "<script>\n" + fs.readFileSync(f, "utf8").replace(/<\/script/gi, "<\\/script") + "\n</script>";
  });
  const out = `<button type="button" class="side-link" data-panel-logout title="Cerrar sesión"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg><span>Cerrar sesión</span></button>`;
  const anchor = '<p class="side-sync" id="syncState"></p>';
  if (html.includes(anchor)) html = html.replace(anchor, out + anchor);
  const logout = `<script>document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-panel-logout]");if(!b)return;try{var f=JSON.parse(localStorage.getItem("ferax.finanzas.v1")||"{}"),p=Number(JSON.parse(localStorage.getItem("ferax.finanzas.pushed")||"0"));if(f.updated&&f.updated>p&&!confirm("Hay cambios de finanzas que todavía no se guardan en Drive. ¿Cerrar sesión de todos modos?"))return;if(/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)){localStorage.removeItem("ferax.panelKey.v1");}else{Object.keys(localStorage).forEach(function(k){if(k.indexOf("ferax.")===0)localStorage.removeItem(k);});}sessionStorage.clear();localStorage.setItem("ferax.loggedOut","1");}catch(x){}location.reload();});</script>`;
  return html.replace(/<\/body>/i, logout + "\n</body>");
}

function encrypt(payload, key) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([c.update(zlib.gzipSync(Buffer.from(JSON.stringify(payload), "utf8"), { level: 9 })), c.final(), c.getAuthTag()]);
  return { i: iv.toString("base64"), d: data.toString("base64") };
}

function logoSvg() {
  const f = path.join(ROOT, "dist/assets/brand/ferax-wordmark-black.svg");
  if (!fs.existsSync(f)) return '<strong class="lg-word">FERAX</strong>';
  return fs.readFileSync(f, "utf8").replace(/fill="#111111"/g, 'fill="currentColor"').replace("<svg ", '<svg class="lg-logo" aria-hidden="true" ').replace(/\s*role="img"/, "").replace(/\s*aria-label="[^"]*"/, "");
}

function page(blob) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#ffffff" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <title>Panel · Ferax Studio</title>
  <link rel="icon" type="image/svg+xml" href="dist/assets/brand/favicon.svg?v=20261212a" />
  <link rel="icon" type="image/png" sizes="32x32" href="dist/assets/brand/favicon-32.png?v=20261212a" />
  <link rel="apple-touch-icon" href="dist/assets/brand/apple-touch-icon.png?v=20261212a" />
  <style>
    :root { --ink: #1d1d1f; --muted: #6e6e73; --bg: #fff; --err: #b4470a; --line: #e5e5ea; }
    @media (prefers-color-scheme: dark) { :root { --ink: #f5f5f7; --muted: #a1a1a6; --bg: #000; --err: #ff9f5a; --line: #2c2c2e; } }
    * { box-sizing: border-box; }
    html, body { height: 100%; }
    body { margin: 0; background: var(--bg); color: var(--ink); font: 400 16px/1.45 -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    .lg { min-height: 100%; display: grid; place-items: center; padding: 2rem 1.25rem; }
    .lg-box { width: min(21rem, 100%); display: flex; flex-direction: column; align-items: center; text-align: center; animation: lgIn .7s cubic-bezier(.22, 1, .36, 1) both; }
    @keyframes lgIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    .lg-logo { width: 7.5rem; height: auto; display: block; color: var(--ink); }
    .lg-word { font-size: 2rem; letter-spacing: .05em; }
    .lg-tag { margin: .9rem 0 2.8rem; color: var(--muted); font-size: .72rem; font-weight: 600; letter-spacing: .32em; text-transform: uppercase; }
    .lg-g { min-height: 44px; display: flex; justify-content: center; width: 100%; transition: opacity .25s; }
    .lg-g.is-busy { opacity: .35; pointer-events: none; }
    .lg-keep { display: flex; align-items: center; gap: .55rem; margin: 1.3rem 0 0; color: var(--muted); font-size: .86rem; cursor: pointer; user-select: none; }
    .lg-keep input { width: 1.05rem; height: 1.05rem; margin: 0; accent-color: var(--ink); }
    .lg-msg { min-height: 2.6rem; margin: 1.2rem 0 0; color: var(--muted); font-size: .88rem; line-height: 1.45; opacity: 0; transform: translateY(-4px); transition: opacity .25s, transform .25s; }
    .lg-msg.on { opacity: 1; transform: none; }
    .lg-msg.is-err { color: var(--err); }
    .lg-msg .sp { display: inline-block; width: .95rem; height: .95rem; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: lgSpin .7s linear infinite; vertical-align: -.15rem; margin-right: .5rem; }
    @keyframes lgSpin { to { transform: rotate(360deg); } }
    .lg-box.shake { animation: lgShake .42s cubic-bezier(.36, .07, .19, .97); }
    @keyframes lgShake { 20%, 60% { transform: translateX(-7px); } 40%, 80% { transform: translateX(7px); } }
    .lg-foot { margin-top: 1.6rem; padding-top: 1.4rem; border-top: 1px solid var(--line); width: 100%; color: var(--muted); font-size: .78rem; }
    .lg-back { color: var(--muted); text-decoration: none; transition: color .2s; }
    .lg-back:hover { color: var(--ink); }
    .lg.is-auto .lg-box { visibility: hidden; }
    @media (prefers-reduced-motion: reduce) { .lg-box, .lg-box.shake { animation: none; } }
  </style>
</head>
<body>
  <main class="lg" id="lg">
    <div class="lg-box" id="lgBox">
      ${logoSvg()}
      <p class="lg-tag">Panel interno</p>
      <div class="lg-g" id="lgG" aria-label="Iniciar sesión con Google"></div>
      <label class="lg-keep"><input type="checkbox" id="lgKeep" /> Mantener la sesión en este equipo</label>
      <p class="lg-msg" id="lgMsg" role="status" aria-live="polite"></p>
      <p class="lg-foot">Solo para cuentas autorizadas · <a class="lg-back" href="./">Volver al sitio</a></p>
    </div>
  </main>
  <script id="fxData" type="application/json">${JSON.stringify(blob)}</script>
  <script>
  (function () {
    "use strict";
    var D = JSON.parse(document.getElementById("fxData").textContent);
    var KEY = "ferax.panelKey.v1";
    var $ = function (id) { return document.getElementById(id); };
    var bytes = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
    var b64 = function (buf) { var a = new Uint8Array(buf), s = ""; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
    function unlock(key) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(D.i) }, key, bytes(D.d))
        .then(function (plain) { return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream("gzip"))).text(); })
        .then(function (t) { return JSON.parse(t); });
    }
    function launch(p) { document.open(); document.write(p.html); document.close(); }
    function say(msg, kind) {
      var m = $("lgMsg");
      m.className = "lg-msg on" + (kind === "err" ? " is-err" : "");
      m.innerHTML = kind === "busy" ? '<span class="sp" aria-hidden="true"></span>' + msg : msg;
      $("lgG").classList.toggle("is-busy", kind === "busy");
      if (kind === "err") { var b = $("lgBox"); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); }
    }
    var stored = null;
    try { stored = localStorage.getItem(KEY) || sessionStorage.getItem(KEY); } catch (e) { /* nada */ }
    if (stored) {
      $("lg").classList.add("is-auto");
      crypto.subtle.importKey("raw", bytes(stored), { name: "AES-GCM" }, true, ["decrypt"]).then(unlock).then(launch).catch(function () {
        try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch (e) { /* nada */ }
        $("lg").classList.remove("is-auto");
      });
    }
    function onCred(r) {
      if (!window.crypto || !crypto.subtle || !window.DecompressionStream) return say("Este navegador es muy antiguo para abrir el panel.", "err");
      say("Comprobando tu acceso…", "busy");
      fetch(D.w, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "panel-open", idToken: r.credential }) })
        .then(function (res) { return res.json(); })
        .then(function (j) {
          if (!j || !j.ok) throw j || {};
          return crypto.subtle.importKey("raw", bytes(j.panelKey), { name: "AES-GCM" }, true, ["decrypt"]).then(function (k) {
            return unlock(k).catch(function () { throw { error: "llave" }; }).then(function (p) {
              try {
                ($("lgKeep").checked ? localStorage : sessionStorage).setItem(KEY, j.panelKey);
                if (j.syncKey) localStorage.setItem("ferax.syncKey.v1", j.syncKey);
                localStorage.removeItem("ferax.loggedOut");
              } catch (e) { /* nada */ }
              launch(p);
            });
          });
        })
        .catch(function (e) {
          var err = e && e.error;
          if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
          say(err === "correo" ? "La cuenta " + String(e.email || "").replace(/[<>&]/g, "") + " no tiene acceso al panel."
            : err === "llave" ? "El panel cambió. Vuelve a activar el acceso en Ajustes, desde tu computadora."
            : err === "sin-configurar" ? "El acceso con Google todavía no está activado."
            : "No pude comprobar tu acceso. Revisa tu conexión e inténtalo de nuevo.", "err");
        });
    }
    window.fxGsi = function () {
      try {
        google.accounts.id.initialize({ client_id: D.c, callback: onCred, ux_mode: "popup", auto_select: !localStorage.getItem("ferax.loggedOut"), cancel_on_tap_outside: true });
        google.accounts.id.renderButton($("lgG"), { type: "standard", theme: "filled_black", size: "large", shape: "pill", text: "signin_with", logo_alignment: "left", width: 300, locale: "es" });
      } catch (e) { say("No se pudo cargar el inicio de sesión de Google.", "err"); }
    };
    setTimeout(function () { if (!window.google || !window.google.accounts) say("No se pudo cargar el inicio de sesión de Google. Revisa tu conexión.", "err"); }, 8000);
  })();
  </script>
  <script src="https://accounts.google.com/gsi/client?hl=es" async defer onload="fxGsi()"></script>
</body>
</html>
`;
}

function loadCfg() { try { return JSON.parse(fs.readFileSync(KEY_FILE, "utf8")); } catch (e) { return {}; } }
function saveCfg(c) { fs.writeFileSync(KEY_FILE, JSON.stringify(c, null, 2) + "\n", { mode: 0o600 }); }

// Desde Ajustes del panel (servidor local): crea la llave si no existe y guarda el ID de cliente de Google.
function prepare({ clientId, webhook }) {
  clientId = String(clientId || "").trim(); webhook = String(webhook || "").trim();
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) throw new Error("El ID de cliente de Google no se ve bien (termina en .apps.googleusercontent.com).");
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(webhook)) throw new Error("Falta la dirección de tu Apps Script (en Precios → conexión).");
  const c = loadCfg();
  if (!c.key) c.key = crypto.randomBytes(32).toString("base64");
  c.clientId = clientId; c.webhook = webhook; c.updated = new Date().toISOString();
  saveCfg(c);
  return { panelKey: c.key };
}

function buildNow(outFile) {
  const c = loadCfg();
  if (!c.key || !c.clientId || !c.webhook) throw new Error("Primero activa el acceso con Google en Ajustes del panel.");
  const blob = encrypt({ html: bundle(), built: new Date().toISOString() }, Buffer.from(c.key, "base64"));
  blob.w = c.webhook; blob.c = c.clientId;
  const file = outFile || OUT;
  fs.writeFileSync(file, page(blob));
  return { file: path.basename(file), kb: Math.round(fs.statSync(file).size / 1024) };
}

module.exports = { prepare, buildNow };
if (require.main === module) {
  try {
    const r = buildNow();
    console.log(`\nListo: ${r.file} (${r.kb} KB). Súbelo con GitHub Desktop.\n`);
  } catch (e) { console.error("\n" + (e.message || e) + "\n"); process.exit(1); }
}
