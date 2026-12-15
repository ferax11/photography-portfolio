/**
 * FERAX STUDIO — Recepción de cotizaciones en Google Sheets.
 *
 * Cada cotización que un cliente genera en el sitio llega aquí (doPost), se
 * guarda como una fila y te avisa por correo. El panel interno las trae de vuelta
 * (doGet) con tu clave, y guarda aquí también tus finanzas y sus archivos (en Drive).
 *
 * Instalación: ver COTIZADOR.md → "Conectar Google Sheets".
 */

// 1) Cambia esta clave por una frase larga que solo tú conozcas.
//    Se pide en el panel para poder LEER las cotizaciones (enviar no la requiere).
const ADMIN_KEY = 'CAMBIA-ESTA-CLAVE';

// Si el script no está dentro de la hoja, pon aquí el ID de la hoja (está en su URL, entre /d/ y /edit).
const SHEET_ID = '';

const HEADERS = ['Recibida', 'Cotización', 'Nombre', 'Marca o negocio', 'Instagram / web', 'WhatsApp', 'Correo', 'Servicios', 'Inversión (sin IVA)', 'Google Maps', 'Referencias', 'Notas del cliente', 'Código'];
const TOKEN_COL = HEADERS.length; // la última columna guarda el código completo
const REFS_COL = HEADERS.indexOf('Referencias') + 1;
// Carpeta de Google Drive donde se guardan las imágenes de referencia que suben los clientes.
const REFS_FOLDER = 'Ferax Studio · Referencias de cotizaciones';
const MAX_FILES = 8;
// Carpeta de Drive para las finanzas del panel (datos y archivos: facturas, comprobantes de gastos...).
const FIN_FOLDER = 'Ferax Studio · Finanzas';
const DB_NAME = 'ferax-finanzas.json';

function sheet_() {
  const sh = (SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet()).getSheets()[0];
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function decode_(token) {
  let b64 = token.replace(/^FXQ1\./, '');
  while (b64.length % 4) b64 += '=';
  const json = Utilities.newBlob(Utilities.base64DecodeWebSafe(b64)).getDataAsString('UTF-8');
  return JSON.parse(json);
}

// El cotizador envía aquí cada cotización nueva.
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action) return admin_(body);
    const token = String(body.token || '');
    if (!/^FXQ1\.[A-Za-z0-9_-]{20,20000}$/.test(token)) return out_({ ok: false, error: 'formato' });

    const rec = decode_(token);
    if (!rec || !rec.i || !rec.c) return out_({ ok: false, error: 'datos' });

    const w = rec.w || {};
    const links = (w.refs || []).filter(function (u) { return /^https?:\/\//i.test(u); });
    const saved = saveFiles_(rec.i, body.files);

    lock.waitLock(20000);
    const sh = sheet_();
    const last = sh.getLastRow();
    const ids = last > 1 ? sh.getRange(2, 2, last - 1, 1).getValues().map(function (r) { return r[0]; }) : [];
    const at = ids.indexOf(rec.i);
    // Si el cliente corrigió su cotización, se actualiza la misma fila (y se conservan las imágenes ya guardadas).
    const prevRefs = at >= 0 ? String(sh.getRange(at + 2, REFS_COL).getValue() || '') : '';
    const refsText = unique_(prevRefs.split('\n').concat(links, saved)).join('\n');
    const row = [
      at >= 0 ? sh.getRange(at + 2, 1).getValue() : new Date(), rec.i, rec.c.n || '', rec.c.b || '', rec.c.s || '',
      rec.c.p || '', rec.c.e || '', String(body.summary || '').slice(0, 2000), rec.s ? rec.s.mid : '',
      w.maps || '', refsText, rec.c.m || '', token,
    ];
    if (at >= 0) sh.getRange(at + 2, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
    lock.releaseLock();
    // Aviso por correo solo cuando la cotización es nueva (no cuando el cliente la corrige).
    if (at < 0) { try { notify_(rec, body.summary); } catch (x) { console.log(x); } }
    return out_({ ok: true, actualizada: at >= 0, imagenes: saved.length });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) { /* no tenía el candado */ }
  }
}

// Guarda las imágenes de referencia en Drive (una carpeta por cotización) y devuelve sus enlaces.
function saveFiles_(id, files) {
  if (!files || !files.length) return [];
  const root = folder_(DriveApp.getRootFolder(), REFS_FOLDER);
  const dir = folder_(root, String(id).replace(/[^A-Za-z0-9-]/g, ''));
  return files.slice(0, MAX_FILES).map(function (f, i) {
    if (!f || !f.data || String(f.data).length > 4000000) return '';
    const name = String(f.name || ('referencia-' + (i + 1) + '.jpg')).replace(/[^\w .-]/g, '').slice(0, 80) || 'referencia.jpg';
    const blob = Utilities.newBlob(Utilities.base64Decode(f.data), 'image/jpeg', name);
    return dir.createFile(blob).getUrl();
  }).filter(String);
}

function folder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function unique_(list) {
  const seen = {};
  return list.map(function (x) { return String(x || '').trim(); }).filter(function (x) {
    if (!x || seen[x]) return false;
    seen[x] = true;
    return true;
  });
}

// Te avisa por correo de cada cotización nueva. Va a la cuenta dueña del script,
// o al correo que pongas en el panel (Ajustes → Avisos).
function notify_(rec, summary) {
  let to = Session.getEffectiveUser().getEmail();
  try { const db = readDb_(); if (db && db.settings && db.settings.notifyEmail) to = db.settings.notifyEmail; } catch (x) { console.log(x); }
  if (!to) return;
  const c = rec.c || {};
  const lines = [
    'Llegó una cotización nueva desde tu sitio.', '',
    'Cotización: ' + rec.i,
    'Cliente: ' + (c.n || '') + (c.b ? ' (' + c.b + ')' : ''),
    c.p ? 'WhatsApp: ' + c.p : null,
    c.e ? 'Correo: ' + c.e : null,
    c.s ? 'Instagram / web: ' + c.s : null,
    summary ? 'Servicios: ' + summary : null,
    rec.s ? 'Inversión: $' + rec.s.mid + ' USD + IVA' : null,
    c.m ? 'Notas: ' + c.m : null,
    '', 'Revísala en tu panel interno (Cotizaciones → Pendientes).',
  ].filter(function (x) { return x !== null; });
  MailApp.sendEmail(to, 'Nueva cotización: ' + (c.n || rec.i) + (rec.s ? ' · $' + rec.s.mid : ''), lines.join('\n'));
}

// Acciones del panel interno (requieren la clave): guardar finanzas y subir o borrar archivos.
function admin_(body) {
  if (body.key !== ADMIN_KEY || ADMIN_KEY === 'CAMBIA-ESTA-CLAVE') return out_({ ok: false, error: 'clave' });
  if (body.action === 'db-save') {
    const text = JSON.stringify(body.db || {});
    const f = dbFile_();
    if (f) f.setContent(text); else finRoot_().createFile(DB_NAME, text, 'application/json');
    try { mirror_(body.sheets); } catch (x) { console.log(x); }
    return out_({ ok: true, saved: Date.now() });
  }
  if (body.action === 'file-up') {
    if (!body.data || String(body.data).length > 14000000) return out_({ ok: false, error: 'tamaño' });
    const clean = function (t, n) { return String(t || '').replace(/[\/\\:*?"<>|]/g, '-').trim().slice(0, n); };
    const kind = folder_(finRoot_(), clean(body.kind, 40) || 'Archivos');
    const dir = body.folder ? folder_(kind, clean(body.folder, 60)) : kind;
    const blob = Utilities.newBlob(Utilities.base64Decode(body.data), body.mime || 'application/octet-stream', clean(body.name, 100) || 'archivo');
    const file = dir.createFile(blob);
    return out_({ ok: true, id: file.getId(), url: file.getUrl(), name: file.getName() });
  }
  if (body.action === 'file-del') {
    const file = DriveApp.getFileById(String(body.id));
    if (inFin_(file)) file.setTrashed(true);
    return out_({ ok: true });
  }
  return out_({ ok: false, error: 'accion' });
}

function finRoot_() { return folder_(DriveApp.getRootFolder(), FIN_FOLDER); }
function dbFile_() { const it = finRoot_().getFilesByName(DB_NAME); return it.hasNext() ? it.next() : null; }
function readDb_() { const f = dbFile_(); return f ? JSON.parse(f.getBlob().getDataAsString('UTF-8')) : null; }

// Solo se leen o borran archivos que estén dentro de la carpeta de finanzas.
function inFin_(file) {
  const rootId = finRoot_().getId();
  let parents = file.getParents();
  for (let i = 0; i < 4 && parents.hasNext(); i++) {
    const p = parents.next();
    if (p.getId() === rootId) return true;
    parents = p.getParents();
  }
  return false;
}

// Copia legible de las finanzas en pestañas de la hoja (Clientes, Cobros, Gastos). El panel manda las filas ya armadas.
function mirror_(sheets) {
  if (!sheets) return;
  const ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(sheets).forEach(function (name) {
    const rows = sheets[name];
    if (!rows || !rows.length) return;
    const sh = ss.getSheetByName(name) || ss.insertSheet(name, ss.getSheets().length);
    sh.clearContents();
    sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, rows[0].length).setFontWeight('bold');
  });
}

// Ejecuta esta función una vez desde el editor para dar los permisos (correo y Drive).
function autorizar() {
  console.log('Correos disponibles hoy: ' + MailApp.getRemainingDailyQuota() + ' · ' + Session.getEffectiveUser().getEmail());
  console.log('Carpeta de finanzas: ' + finRoot_().getUrl());
}

// El panel interno lee las cotizaciones con ?key=TU_CLAVE.
// Con &imgs=ID_DE_COTIZACION devuelve las imágenes de referencia de esa cotización.
// Con &db=1 devuelve las finanzas guardadas, y con &file=ID un archivo de la carpeta de finanzas.
function doGet(e) {
  if (!e || !e.parameter || e.parameter.key !== ADMIN_KEY || ADMIN_KEY === 'CAMBIA-ESTA-CLAVE') {
    return out_({ ok: false, error: 'clave' });
  }
  if (e.parameter.db) return out_({ ok: true, db: readDb_() });
  if (e.parameter.file) {
    const file = DriveApp.getFileById(String(e.parameter.file));
    if (!inFin_(file)) return out_({ ok: false, error: 'archivo' });
    const blob = file.getBlob();
    return out_({ ok: true, name: file.getName(), mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) });
  }
  const sh = sheet_();
  const last = sh.getLastRow();
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, HEADERS.length).getValues() : [];
  const driveIds = function (text) {
    return String(text || '').split('\n').map(function (u) { return (u.match(/drive\.google\.com\/file\/d\/([\w-]{20,})/) || [])[1]; }).filter(Boolean);
  };
  if (e.parameter.imgs) {
    const row = rows.filter(function (r) { return String(r[1]) === String(e.parameter.imgs); })[0];
    const images = (row ? driveIds(row[REFS_COL - 1]) : []).slice(0, MAX_FILES).map(function (id) {
      try {
        const file = DriveApp.getFileById(id);
        return { name: file.getName(), url: file.getUrl(), data: Utilities.base64Encode(file.getBlob().getBytes()) };
      } catch (x) { return null; }
    }).filter(Boolean);
    return out_({ ok: true, images: images });
  }
  return out_({
    ok: true,
    tokens: rows.map(function (r) { return r[TOKEN_COL - 1]; }).filter(String),
    files: rows.map(function (r) { return { id: String(r[1]), n: driveIds(r[REFS_COL - 1]).length }; }),
  });
}
