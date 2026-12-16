/*
  FERAX STUDIO — Gestor de fotos (lado servidor local).
  Lo usa tools/serve.js para el panel interno. Lee y reescribe:
    - dist/data.js         → qué fotos tiene cada categoría del portafolio
    - dist/site-media.js   → portada, carátulas, sliders del inicio y radio de esquinas
  Antes de cada cambio guarda una copia en ../respaldo-imagenes-no-publicadas/respaldos-del-panel/
  Nada se borra de verdad: las fotos "eliminadas" se mueven a ../respaldo-imagenes-no-publicadas/eliminadas-desde-el-panel/
*/
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DATA_FILE = path.join(ROOT, "dist/data.js");
const MEDIA_FILE = path.join(ROOT, "dist/site-media.js");
const PORTFOLIO_DIR = path.join(ROOT, "dist/assets/portfolio");
const OUT_DIR = path.join(ROOT, "..", "respaldo-imagenes-no-publicadas");
const BACKUP_DIR = path.join(OUT_DIR, "respaldos-del-panel");
const TRASH_DIR = path.join(OUT_DIR, "eliminadas-desde-el-panel");
const PREFIX = "dist/assets/portfolio/";
const IMG_EXT = [".jpg", ".jpeg", ".png", ".webp"];
const MAX_UPLOAD = 60 * 1024 * 1024;
const MAX_SIDE = 2600; // px: lo más grande se reduce al subir

class UserError extends Error {}
const fail = (msg) => { throw new UserError(msg); };

/* ---------- Lectura / escritura de archivos de configuración ---------- */
function readData() {
  const code = fs.readFileSync(DATA_FILE, "utf8") + "\n;({ categoryFolders, aboutImages })";
  return vm.runInNewContext(code, {});
}

function readMedia() {
  const ctx = { window: {}, document: { documentElement: { style: { setProperty() {} } } } };
  try { vm.runInNewContext(fs.readFileSync(MEDIA_FILE, "utf8"), ctx); } catch (e) { /* aún no existe */ }
  return ctx.window.FERAX_MEDIA || {};
}

function backup(file) {
  if (!fs.existsSync(file)) return;
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  fs.copyFileSync(file, path.join(BACKUP_DIR, `${path.basename(file, ".js")}.${stamp}.js`));
  const mine = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith(path.basename(file, ".js") + ".")).sort();
  mine.slice(0, Math.max(0, mine.length - 40)).forEach((f) => fs.unlinkSync(path.join(BACKUP_DIR, f)));
}

function writeData(data) {
  backup(DATA_FILE);
  const list = (arr, indent) => arr.map((p) => `${indent}${JSON.stringify(p)}`).join(",\n");
  const body = Object.entries(data.categoryFolders)
    .map(([cat, arr]) => `  ${JSON.stringify(cat)}: [\n${list(arr, "    ")}\n  ]`).join(",\n");
  const text = `const categoryFolders = {\n${body}\n};\n\nconst aboutImages = [\n${list(data.aboutImages, "  ")}\n];\n`;
  fs.writeFileSync(DATA_FILE, text);
}

function writeMedia(media) {
  backup(MEDIA_FILE);
  const text = `/* Generado por el panel interno (Fotos). Puedes editarlo a mano, pero el panel lo reescribe. */
window.FERAX_MEDIA = ${JSON.stringify(media, null, 2)};
if (window.FERAX_MEDIA.radius != null) {
  document.documentElement.style.setProperty("--photo-radius", window.FERAX_MEDIA.radius + "px");
}
`;
  fs.writeFileSync(MEDIA_FILE, text);
}

/* ---------- Utilidades ---------- */
function resolvePhoto(rel) {
  if (typeof rel !== "string" || !rel.startsWith(PREFIX) || rel.includes("..") || rel.includes("\0")) fail("Ruta de foto no válida");
  const abs = path.join(ROOT, rel);
  if (!abs.startsWith(PORTFOLIO_DIR + path.sep)) fail("Ruta de foto no válida");
  if (!IMG_EXT.includes(path.extname(abs).toLowerCase())) fail("Solo se permiten fotos JPG, PNG o WebP");
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) fail("Esa foto no existe: " + rel);
  return abs;
}

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (IMG_EXT.includes(path.extname(e.name).toLowerCase())) out.push(path.relative(ROOT, p).split(path.sep).join("/"));
  });
  return out;
}

// Carpeta raíz de cada categoría (la más común entre sus fotos) y sus proyectos (subcarpetas).
function categoryLayout(data) {
  const layout = {};
  Object.entries(data.categoryFolders).forEach(([cat, photos]) => {
    const tops = {};
    photos.forEach((p) => { const t = p.slice(PREFIX.length).split("/")[0]; tops[t] = (tops[t] || 0) + 1; });
    const top = Object.keys(tops).sort((a, b) => tops[b] - tops[a])[0] || cat.toLowerCase();
    const projects = new Set();
    photos.forEach((p) => {
      const parts = p.slice(PREFIX.length).split("/");
      if (parts[0] === top && parts.length > 2) projects.add(parts.slice(1, -1).join("/"));
    });
    layout[cat] = { top, projects: [...projects].sort() };
  });
  return layout;
}

// Carpetas de la página Estudio (logos de marcas y fotos del equipo de trabajo).
const STUDIO_DIRS = { _marcas: "sobre-mi/marcas", _equipo: "sobre-mi/equipo" };
const isStudioFile = (p) => Object.values(STUDIO_DIRS).some((d) => p.startsWith(PREFIX + d + "/"));
const cleanText = (s, max) => String(s || "").normalize("NFC").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);

const cleanName = (s) => String(s || "").normalize("NFC").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().replace(/^\.+/, "").slice(0, 80);

/* ---------- Estado para el panel ---------- */
function getState() {
  const data = readData();
  const media = readMedia();
  const all = walk(PORTFOLIO_DIR, []).sort();
  const inCats = new Set(Object.values(data.categoryFolders).flat());
  return {
    categories: Object.fromEntries(Object.entries(data.categoryFolders).map(([cat, photos]) => [cat, {
      photos,
      cover: (media.covers || {})[cat] || "",
      home: (media.home || {})[cat] || [],
    }])),
    cover_todo: (media.covers || {}).Todo || "",
    hero: media.hero || "",
    ordered: media.ordered || {},
    aboutSlider: media.aboutSlider || [],
    radius: media.radius == null ? 22 : media.radius,
    layout: categoryLayout(data),
    library: all.filter((p) => !inCats.has(p) && !isStudioFile(p)),
    brands: media.brands || [],
    gear: media.gear || [],
    total: all.length,
  };
}

/* ---------- Acciones ---------- */
function withBoth(fn) {
  const data = readData();
  const media = readMedia();
  media.covers = media.covers || {};
  media.home = media.home || {};
  media.aboutSlider = media.aboutSlider || [];
  const res = fn(data, media);
  return { data, media, res };
}
const save = ({ data, media }, touchData) => { if (touchData) writeData(data); writeMedia(media); };
const needCat = (data, cat) => { if (!data.categoryFolders[cat]) fail("Categoría desconocida"); };

function inUseBy(media, data, rel) {
  const uses = [];
  if (media.hero === rel) uses.push("la portada del inicio");
  if ((media.aboutSlider || []).includes(rel)) uses.push("el slider de “Quién está detrás”");
  Object.entries(media.covers || {}).forEach(([c, p]) => { if (p === rel) uses.push(`la carátula de ${c}`); });
  Object.entries(media.home || {}).forEach(([c, ps]) => { if (ps.includes(rel)) uses.push(`el slider de inicio de ${c}`); });
  if (data.aboutImages.includes(rel)) uses.push("la galería de “Estudio”");
  (media.brands || []).forEach((b) => { if (b.logo === rel) uses.push(`el logo de ${b.name}`); });
  (media.gear || []).forEach((g) => { if (g.img === rel) uses.push(`la foto de ${g.name || "un equipo"}`); });
  return uses;
}

function optimize(abs) {
  try {
    const out = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", abs], { encoding: "utf8" });
    const w = Number(/pixelWidth: (\d+)/.exec(out)[1]); const h = Number(/pixelHeight: (\d+)/.exec(out)[1]);
    if (Math.max(w, h) > MAX_SIDE) {
      const jpeg = [".jpg", ".jpeg"].includes(path.extname(abs).toLowerCase());
      execFileSync("sips", ["-Z", String(MAX_SIDE), ...(jpeg ? ["-s", "formatOptions", "88"] : []), abs], { stdio: "ignore" });
      return true;
    }
  } catch (e) { /* sin sips: se guarda tal cual */ }
  return false;
}

function upload({ category, project, name, buffer }) {
  const data = readData();
  const studio = STUDIO_DIRS[category];
  const lib = category === "_biblioteca" || Boolean(studio); // fotos sueltas que no van a ninguna categoría
  if (!lib) needCat(data, category);
  if (!buffer || !buffer.length) fail("El archivo está vacío");
  if (buffer.length > MAX_UPLOAD) fail("El archivo pesa más de 60 MB");
  const ext = path.extname(cleanName(name)).toLowerCase();
  if (!IMG_EXT.includes(ext)) fail("Solo se permiten fotos JPG, PNG o WebP");
  const layout = lib ? null : categoryLayout(data)[category];
  const proj = cleanName(project).split("/").map(cleanName).filter(Boolean).join("/");
  const dirRel = studio ? PREFIX + studio : lib ? PREFIX + "sobre-mi/subidas" : PREFIX + [layout.top, proj].filter(Boolean).join("/");
  const dirAbs = path.join(ROOT, dirRel);
  if (!dirAbs.startsWith(PORTFOLIO_DIR)) fail("Carpeta no válida");
  fs.mkdirSync(dirAbs, { recursive: true });
  const base = cleanName(path.basename(name, path.extname(name))) || "foto";
  let file = base + ext; let n = 1;
  while (fs.existsSync(path.join(dirAbs, file))) file = `${base}-${n++}${ext}`;
  const abs = path.join(dirAbs, file);
  fs.writeFileSync(abs, buffer);
  const resized = optimize(abs);
  const rel = `${dirRel}/${file}`;
  if (!lib) {
    data.categoryFolders[category].push(rel);
    writeData(data);
  }
  return { path: rel, resized };
}

const actions = {
  // Página Estudio: marcas con las que se ha trabajado y equipo de trabajo (fotos en fondo blanco).
  setStudio({ brands, gear }) {
    if (!Array.isArray(brands) || !Array.isArray(gear)) fail("Datos no válidos");
    if (brands.length > 60 || gear.length > 40) fail("Demasiados elementos");
    const b = brands.map((x) => ({ name: cleanText(x && x.name, 60), logo: x && x.logo ? (resolvePhoto(x.logo), x.logo) : "", light: Boolean(x && x.light) }))
      .filter((x) => x.name || x.logo);
    const g = gear.map((x) => ({ name: cleanText(x && x.name, 60), desc: cleanText(x && x.desc, 160), img: x && x.img ? (resolvePhoto(x.img), x.img) : "" }))
      .filter((x) => x.name || x.img);
    save(withBoth((d, m) => { m.brands = b; m.gear = g; }));
  },
  setRadius({ value }) {
    const v = Math.round(Number(value));
    if (!(v >= 0 && v <= 48)) fail("El radio debe estar entre 0 y 48 px");
    save(withBoth((d, m) => { m.radius = v; }));
  },
  setHero({ path: rel }) {
    resolvePhoto(rel);
    save(withBoth((d, m) => { m.hero = rel; }));
  },
  setAboutSlider({ paths }) {
    if (!Array.isArray(paths) || paths.length < 1 || paths.length > 4) fail("Elige entre 1 y 4 fotos");
    paths.forEach(resolvePhoto);
    save(withBoth((d, m) => { m.aboutSlider = paths; }));
  },
  setCover({ category, path: rel }) {
    resolvePhoto(rel);
    save(withBoth((d, m) => { if (category !== "Todo") needCat(d, category); m.covers[category] = rel; }));
  },
  setHome({ category, paths }) {
    if (!Array.isArray(paths) || paths.length > 12) fail("Máximo 12 fotos en el slider del inicio");
    paths.forEach(resolvePhoto);
    save(withBoth((d, m) => { needCat(d, category); m.home[category] = paths; }));
  },
  // Orden de las fotos de una categoría. Con orden propio, el sitio las muestra así en vez de mezclarlas.
  setOrder({ category, paths, fixed }) {
    save(withBoth((d, m) => {
      needCat(d, category);
      if (fixed === false) { if (m.ordered) delete m.ordered[category]; return; }
      const cur = d.categoryFolders[category];
      if (!Array.isArray(paths) || paths.length !== cur.length || new Set(paths).size !== paths.length || paths.some((x) => !cur.includes(x))) fail("El orden no coincide con las fotos de la categoría");
      d.categoryFolders[category] = paths;
      m.ordered = { ...(m.ordered || {}), [category]: true };
    }), true);
  },
  addToCategory({ category, path: rel }) {
    resolvePhoto(rel);
    save(withBoth((d) => {
      needCat(d, category);
      if (!d.categoryFolders[category].includes(rel)) d.categoryFolders[category].push(rel);
    }), true);
  },
  removeFromCategory({ category, path: rel }) {
    save(withBoth((d, m) => {
      needCat(d, category);
      d.categoryFolders[category] = d.categoryFolders[category].filter((p) => p !== rel);
      if (m.home[category]) m.home[category] = m.home[category].filter((p) => p !== rel);
    }), true);
  },
  deleteFile({ path: rel }) {
    const abs = resolvePhoto(rel);
    const { data, media } = withBoth(() => {});
    const uses = inUseBy(media, data, rel);
    if (uses.length) fail("No se puede eliminar: se usa como " + uses.join(", ") + ". Cámbiala primero.");
    Object.keys(data.categoryFolders).forEach((c) => { data.categoryFolders[c] = data.categoryFolders[c].filter((p) => p !== rel); });
    Object.keys(media.home).forEach((c) => { media.home[c] = media.home[c].filter((p) => p !== rel); });
    fs.mkdirSync(TRASH_DIR, { recursive: true });
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    fs.renameSync(abs, path.join(TRASH_DIR, `${stamp}__${rel.slice(PREFIX.length).replace(/\//g, "__")}`));
    save({ data, media }, true);
  },
};

function act(type, payload) {
  if (!actions[type]) fail("Acción desconocida");
  actions[type](payload || {});
  return getState();
}

module.exports = { writeMedia, readMedia, getState, act, upload, resolvePhoto, UserError, ROOT, MAX_UPLOAD };
