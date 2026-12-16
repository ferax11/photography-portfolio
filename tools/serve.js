// Servidor local de Ferax Studio: sirve el sitio y la API del gestor de fotos del panel.
// Uso: node tools/serve.js [puerto]        (por defecto http://localhost:4173)
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const { execFile } = require("child_process");
const media = require("./media-store.js");

const root = path.join(__dirname, "..");
const port = Number(process.argv[2]) || 4173;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".JPG": "image/jpeg", ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".webp": "image/webp", ".md": "text/plain; charset=utf-8" };
const thumbDir = path.join(os.tmpdir(), "ferax-thumbs");
fs.mkdirSync(thumbDir, { recursive: true });

/* ---------- Seguridad de la API de fotos ----------
   Solo responde a este mismo equipo (127.0.0.1) y a páginas servidas por este servidor.
   >>> Cuando agregues contraseña al panel, este es el único lugar que hay que tocar:
   >>> verifica la sesión/contraseña dentro de authorize(). */
function authorize(req, write) {
  const ip = req.socket.remoteAddress || "";
  if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip)) return "Solo desde este equipo";
  const host = (req.headers.host || "").split(":")[0];
  if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) return "Host no permitido"; // evita DNS rebinding
  if (write) {
    if (req.headers["x-ferax-admin"] !== "1") return "Falta la cabecera del panel"; // evita peticiones desde otros sitios
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return "Origen no permitido";
  }
  return null;
}

const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", (c) => { size += c.length; if (size > limit) { reject(new media.UserError("El archivo es demasiado grande")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function thumb(res, rel, w) {
  let abs;
  try { abs = media.resolvePhoto(rel); } catch (e) { res.writeHead(404); return res.end(); }
  const st = fs.statSync(abs);
  const key = crypto.createHash("sha1").update(`${rel}|${st.mtimeMs}|${w}`).digest("hex") + ".jpg";
  const out = path.join(thumbDir, key);
  const send = (file, type) => { res.writeHead(200, { "Content-Type": type, "Cache-Control": "max-age=3600" }); fs.createReadStream(file).pipe(res); };
  if (fs.existsSync(out)) return send(out, "image/jpeg");
  execFile("sips", ["-Z", String(w), "-s", "format", "jpeg", "-s", "formatOptions", "70", abs, "--out", out], (err) => {
    if (err || !fs.existsSync(out)) return send(abs, types[path.extname(abs)] || "image/jpeg"); // sin sips: original
    send(out, "image/jpeg");
  });
}

async function api(req, res, url) {
  const write = req.method === "POST";
  const denied = authorize(req, write);
  if (denied) return json(res, 403, { ok: false, error: denied });
  try {
    if (req.method === "GET" && url.pathname === "/__api/state") return json(res, 200, { ok: true, state: media.getState() });
    if (req.method === "GET" && url.pathname === "/__api/thumb") return thumb(res, url.searchParams.get("p") || "", Math.min(1200, Number(url.searchParams.get("w")) || 480));
    if (write && url.pathname === "/__api/upload") {
      const buffer = await readBody(req, media.MAX_UPLOAD + 1024);
      const result = media.upload({ category: url.searchParams.get("category"), project: url.searchParams.get("project") || "", name: url.searchParams.get("name") || "foto.jpg", buffer });
      return json(res, 200, { ok: true, ...result });
    }
    if (write && url.pathname === "/__api/action") {
      const body = JSON.parse((await readBody(req, 1024 * 1024)).toString("utf8") || "{}");
      // Acceso al panel desde la web (panel.html cifrado): solo desde esta computadora.
      if (body.type === "panelPrepare") { try { return json(res, 200, { ok: true, ...require("./build-panel.js").prepare(body) }); } catch (e) { return json(res, 400, { ok: false, error: e.message }); } }
      if (body.type === "panelBuild") { try { delete require.cache[require.resolve("./build-panel.js")]; return json(res, 200, { ok: true, ...require("./build-panel.js").buildNow() }); } catch (e) { return json(res, 400, { ok: false, error: e.message }); } }
      return json(res, 200, { ok: true, state: media.act(body.type, body) });
    }
    return json(res, 404, { ok: false, error: "No existe" });
  } catch (e) {
    if (e instanceof media.UserError) return json(res, 400, { ok: false, error: e.message });
    console.error(e);
    return json(res, 500, { ok: false, error: "Error interno: " + e.message });
  }
}

http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname.startsWith("/__api/")) return api(req, res, url);
  let p = decodeURIComponent(url.pathname);
  if (p.split("/").some((seg) => seg.startsWith("."))) { res.writeHead(404); return res.end("No encontrado"); } // nunca sirve archivos ocultos (.panel-key.json)
  if (p.endsWith("/")) p += "index.html";
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("No encontrado"); }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(port, "127.0.0.1", () => console.log("Ferax Studio en http://localhost:" + port));
