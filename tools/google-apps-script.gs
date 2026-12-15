/**
 * FERAX STUDIO — Recepción de cotizaciones en Google Sheets.
 *
 * Cada cotización que un cliente genera en el sitio llega aquí (doPost) y se
 * guarda como una fila. El panel interno las trae de vuelta (doGet) con tu clave.
 *
 * Instalación: ver COTIZADOR.md → "Conectar Google Sheets".
 */

// 1) Cambia esta clave por una frase larga que solo tú conozcas.
//    Se pide en el panel para poder LEER las cotizaciones (enviar no la requiere).
const ADMIN_KEY = 'CAMBIA-ESTA-CLAVE';

const HEADERS = ['Recibida', 'Cotización', 'Nombre', 'Marca o negocio', 'Instagram / web', 'WhatsApp', 'Correo', 'Servicios', 'Inversión (sin IVA)', 'Google Maps', 'Referencias', 'Notas del cliente', 'Código'];
const TOKEN_COL = HEADERS.length; // la última columna guarda el código completo
const REFS_COL = HEADERS.indexOf('Referencias') + 1;
// Carpeta de Google Drive donde se guardan las imágenes de referencia que suben los clientes.
const REFS_FOLDER = 'Ferax Studio · Referencias de cotizaciones';
const MAX_FILES = 8;

function sheet_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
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

// El panel interno lee las cotizaciones con ?key=TU_CLAVE.
function doGet(e) {
  if (!e || !e.parameter || e.parameter.key !== ADMIN_KEY || ADMIN_KEY === 'CAMBIA-ESTA-CLAVE') {
    return out_({ ok: false, error: 'clave' });
  }
  const sh = sheet_();
  const last = sh.getLastRow();
  const tokens = last > 1
    ? sh.getRange(2, TOKEN_COL, last - 1, 1).getValues().map(function (r) { return r[0]; }).filter(String)
    : [];
  return out_({ ok: true, tokens: tokens });
}
