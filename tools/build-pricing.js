// Genera dist/pricing.js (público, en dólares) desde dist/pricing-source.js (interno, en horas).
// Uso: node tools/build-pricing.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..");
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "dist/pricing-source.js"), "utf8"), ctx);
const Q = require(path.join(root, "dist/quote-engine.js"));
const pub = Q.compileForPublic(ctx.window.FERAX_SOURCE_DEFAULT);
const out = `/* Generado desde el panel admin (Publicar precios). No editar a mano. */\nwindow.FERAX_PRICING = ${JSON.stringify(pub, null, 2)};\n`;
fs.writeFileSync(path.join(root, "dist/pricing.js"), out);
console.log("dist/pricing.js listo,", out.length, "bytes");
