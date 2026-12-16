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

const HEADERS = ['Recibida', 'Cotización', 'Nombre', 'Marca o negocio', 'Instagram / web', 'WhatsApp', 'Correo', 'Servicios', 'Inversión (sin IVA)', 'Google Maps', 'Referencias', 'Notas del cliente', 'Código', 'Quiere continuar'];
const TOKEN_COL = HEADERS.indexOf('Código') + 1; // el código completo de la cotización
const CONT_COL = HEADERS.indexOf('Quiere continuar') + 1; // cuándo tocó "Quiero continuar" (vacío = solo vio el precio)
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
  } else if (!sh.getRange(1, CONT_COL).getValue()) {
    // Hojas creadas antes de esta columna: se agrega su título.
    sh.getRange(1, CONT_COL).setValue(HEADERS[CONT_COL - 1]).setFontWeight('bold');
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
    const wantsMore = body.intent === 'continuar'; // tocó "Quiero continuar" en su cotización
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
    const rowN = at >= 0 ? at + 2 : sh.getLastRow();
    const firstAsk = wantsMore && !sh.getRange(rowN, CONT_COL).getValue();
    if (firstAsk) sh.getRange(rowN, CONT_COL).setValue(new Date());
    lock.releaseLock();
    // Avisos por correo: uno cuando alguien ve su precio por primera vez y otro la primera vez que toca "Quiero continuar".
    // Si el cliente solo corrige su cotización, no llega otro correo.
    if (firstAsk) { try { notify_(rec, body.summary, 'continuar'); } catch (x) { console.log(x); } }
    else if (at < 0 && !wantsMore) { try { notify_(rec, body.summary); } catch (x) { console.log(x); } }
    return out_({ ok: true, actualizada: at >= 0, continuar: wantsMore, imagenes: saved.length });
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

// Te avisa por correo. Va a la cuenta dueña del script, o al correo que pongas en el panel (Ajustes → Avisos).
// kind 'continuar': la persona tocó "Quiero continuar". Si no, solo completó el cotizador y vio su precio.
function notify_(rec, summary, kind) {
  let to = Session.getEffectiveUser().getEmail();
  try { const db = readDb_(); if (db && db.settings && db.settings.notifyEmail) to = db.settings.notifyEmail; } catch (x) { console.log(x); }
  if (!to) return;
  const c = rec.c || {};
  const more = kind === 'continuar';
  const phone = String(c.p || '').replace(/\D/g, '');
  const lines = [
    more ? (c.n || 'Un cliente') + ' tocó "Quiero continuar" en su cotización. Escríbele pronto para agendar.'
      : 'Alguien completó el cotizador de tu sitio y vio su precio. Todavía no te ha escrito.', '',
    'Cotización: ' + rec.i,
    'Cliente: ' + (c.n || '') + (c.b ? ' (' + c.b + ')' : ''),
    c.p ? 'WhatsApp: ' + c.p : null,
    c.e ? 'Correo: ' + c.e : null,
    c.s ? 'Instagram / web: ' + c.s : (c.ns ? 'Instagram / web: aún no tiene redes ni página web' : null),
    more && rec.w && rec.w.contact ? 'Quiere que lo contacten por: ' + rec.w.contact : null,
    summary ? 'Servicios: ' + summary : null,
    rec.s ? 'Inversión: $' + rec.s.mid + ' USD + IVA' : null,
    c.m ? 'Notas: ' + c.m : null,
    more && phone ? 'Escríbele por WhatsApp: https://wa.me/' + (phone.length === 8 ? '503' + phone : phone) : null,
    '', 'Revísala en tu panel interno (Cotizaciones → ' + (more ? 'Quieren continuar' : 'Curiosos') + ').',
  ].filter(function (x) { return x !== null; });
  const subject = (more ? 'Quiere continuar: ' : 'Nueva cotización (vio el precio): ') + (c.n || rec.i) + (rec.s ? ' · $' + rec.s.mid : '');
  MailApp.sendEmail(to, subject, lines.join('\n'));
}

// Acciones del panel interno (requieren la clave): guardar finanzas y subir o borrar archivos.
function admin_(body) {
  if (String(body.action).indexOf('panel-') === 0) return out_(panel_(body)); // acceso al panel con Google
  if (body.key !== ADMIN_KEY || ADMIN_KEY === 'CAMBIA-ESTA-CLAVE') return out_({ ok: false, error: 'clave' });
  if (String(body.action).indexOf('fotos-') === 0) return out_(fotos_(body)); // fotos del sitio desde el panel publicado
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
  if (body.action === 'ig-connect') return out_(igConnect_(body.token, body.account));
  if (body.action === 'tt-auth') return out_(ttAuthUrl_(body.clientKey, body.clientSecret, body.redirect));
  if (body.action === 'tt-disconnect') return out_(ttDisconnect_());
  if (body.action === 'ig-disconnect') {
    ['IG_TOKEN', 'IG_AT', 'IG_ID'].forEach(function (k) { igProps_().deleteProperty(k); });
    CacheService.getScriptCache().remove('ig');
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
  console.log('Conexión a internet: ' + UrlFetchApp.fetch('https://graph.instagram.com', { muteHttpExceptions: true }).getResponseCode());
  console.log('Página de prueba: ' + HtmlService.createHtmlOutput('ok').getContent());
}
// ---------- Instagram ----------
// Acepta dos tipos de token: los de Instagram (IGAA…, graph.instagram.com) y los de Meta/Facebook
// (EAA…, graph.facebook.com, con el número de la cuenta de Instagram).
// El permiso (token) se guarda en las propiedades privadas de este script, nunca en la página.
const IG_API = 'https://graph.instagram.com/v27.0';
const FB_API = 'https://graph.facebook.com/v27.0';
const IG_ACCOUNT_METRICS = ['views', 'reach', 'accounts_engaged', 'total_interactions', 'likes', 'comments', 'saves', 'shares', 'follows_and_unfollows', 'profile_links_taps'];
const IG_MEDIA_METRICS = ['views', 'reach', 'saved', 'shares', 'total_interactions'];

function igProps_() { return PropertiesService.getScriptProperties(); }

function igIsFb_(token) { return /^EAA/.test(String(token || '')); }

function igGet_(path, params, token) {
  const q = Object.keys(params || {}).map(function (k) { return k + '=' + encodeURIComponent(params[k]); });
  q.push('access_token=' + encodeURIComponent(token));
  const res = UrlFetchApp.fetch((igIsFb_(token) ? FB_API : IG_API) + path + '?' + q.join('&'), { muteHttpExceptions: true });
  const data = JSON.parse(res.getContentText() || '{}');
  if (data.error) { const err = new Error(data.error.message || 'instagram'); err.code = data.error.code; throw err; }
  return data;
}

// Pide varias métricas juntas; si Instagram rechaza alguna, las pide una por una y se queda con las que sí sirven.
function igMetrics_(path, metrics, params, token) {
  const read = function (list) {
    const p = Object.assign({ metric: list.join(',') }, params);
    return igGet_(path, p, token).data || [];
  };
  try { return read(metrics); } catch (x) {
    if (x.code === 190) throw x;
    if (x.code === 10) { igMetrics_.denied = true; return []; }
    let all = [];
    metrics.forEach(function (m) { try { all = all.concat(read([m])); } catch (y) { if (y.code === 190) throw y; if (y.code === 10) igMetrics_.denied = true; } });
    return all;
  }
}

function igTotals_(id, token, days) {
  const until = Math.floor(Date.now() / 1000);
  const since = until - days * 86400;
  const out = {};
  igMetrics_('/' + id + '/insights', IG_ACCOUNT_METRICS, { period: 'day', metric_type: 'total_value', since: since, until: until }, token).forEach(function (m) {
    out[m.name] = m.total_value ? Number(m.total_value.value) || 0 : 0;
  });
  return out;
}

function igRefresh_(token) {
  if (igIsFb_(token)) return token; // los tokens de Meta del sistema no caducan
  const p = igProps_();
  const at = Number(p.getProperty('IG_AT') || 0);
  if (Date.now() - at < 7 * 86400000) return token;
  try {
    const res = UrlFetchApp.fetch('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
    const data = JSON.parse(res.getContentText() || '{}');
    if (data.access_token) { p.setProperty('IG_TOKEN', data.access_token); p.setProperty('IG_AT', String(Date.now())); return data.access_token; }
  } catch (x) { console.log(x); }
  return token;
}

// Con un token de Meta busca la cuenta de Instagram ligada a tus páginas; si no la encuentra usa el número que mandes.
function igFindFbId_(token, given) {
  given = String(given || '').replace(/\D/g, '');
  if (given) return given;
  try {
    const pages = igGet_('/me/accounts', { fields: 'instagram_business_account' }, token).data || [];
    for (let i = 0; i < pages.length; i++) if (pages[i].instagram_business_account) return pages[i].instagram_business_account.id;
  } catch (x) { if (x.code === 190) throw x; }
  return '';
}

function igConnect_(token, account) {
  token = String(token || '').trim();
  if (!token) return { ok: false, error: 'Falta el token' };
  try {
    let me, id = '';
    if (igIsFb_(token)) {
      id = igFindFbId_(token, account);
      if (!id) return { ok: false, needId: true, error: 'Con este token falta el número de tu cuenta de Instagram (aparece en Meta debajo de tu usuario).' };
      me = igGet_('/' + id, { fields: 'username' }, token);
    } else {
      me = igGet_('/me', { fields: 'user_id,username,account_type' }, token);
    }
    const p = igProps_();
    p.setProperty('IG_TOKEN', token); p.setProperty('IG_AT', String(Date.now()));
    if (id) p.setProperty('IG_ID', id); else p.deleteProperty('IG_ID');
    CacheService.getScriptCache().remove('ig');
    return { ok: true, username: me.username, account_type: me.account_type || '' };
  } catch (x) {
    return { ok: false, error: 'Instagram no aceptó ese token: ' + x.message };
  }
}

function igStats_(fresh) {
  const p = igProps_();
  let token = p.getProperty('IG_TOKEN');
  if (!token) return { connected: false };
  const cache = CacheService.getScriptCache();
  if (!fresh) { const c = cache.get('ig'); if (c) return JSON.parse(c); }
  try {
    token = igRefresh_(token);
    const fb = igIsFb_(token);
    const fbId = p.getProperty('IG_ID') || '';
    if (fb && !fbId) return { connected: false };
    const me = fb
      ? igGet_('/' + fbId, { fields: 'id,username,name,profile_picture_url,followers_count,follows_count,media_count' }, token)
      : igGet_('/me', { fields: 'user_id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count' }, token);
    const id = fb ? fbId : (me.user_id || me.id);
    igMetrics_.denied = false;
    const until = Math.floor(Date.now() / 1000);
    const series = {};
    igMetrics_('/' + id + '/insights', ['reach'], { period: 'day', metric_type: 'time_series', since: until - 28 * 86400, until: until }, token).forEach(function (m) {
      series[m.name] = (m.values || []).map(function (v) { return { date: String(v.end_time || '').slice(0, 10), value: Number(v.value) || 0 }; });
    });
    const media = (igGet_('/' + (fb ? id : 'me') + '/media', { fields: 'id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count', limit: 12 }, token).data || []).map(function (m) {
      const ins = {};
      try { igMetrics_('/' + m.id + '/insights', IG_MEDIA_METRICS, {}, token).forEach(function (x) { ins[x.name] = x.values && x.values[0] ? Number(x.values[0].value) || 0 : (x.total_value ? Number(x.total_value.value) || 0 : 0); }); } catch (y) { if (y.code === 190) throw y; }
      return { id: m.id, caption: String(m.caption || '').slice(0, 140), type: m.media_product_type || m.media_type, url: m.permalink, thumb: m.thumbnail_url || (m.media_type === 'VIDEO' ? '' : m.media_url) || '', at: m.timestamp, likes: m.like_count || 0, comments: m.comments_count || 0, insights: ins };
    });
    // Guarda los seguidores de cada día para ver cómo crecen (Instagram no da ese historial).
    const hist = JSON.parse(p.getProperty('IG_FOLLOWERS') || '{}');
    hist[Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd')] = me.followers_count || 0;
    const keys = Object.keys(hist).sort();
    while (keys.length > 400) delete hist[keys.shift()];
    p.setProperty('IG_FOLLOWERS', JSON.stringify(hist));
    const out = {
      connected: true, fetchedAt: Date.now(),
      noInsights: false,
      user: { username: me.username, name: me.name || '', type: me.account_type || '', picture: me.profile_picture_url || '', followers: me.followers_count || 0, follows: me.follows_count || 0, posts: me.media_count || 0 },
      week: igTotals_(id, token, 7), month: igTotals_(id, token, 28), series: series, media: media, followers: hist,
    };
    out.noInsights = !!igMetrics_.denied;
    try { cache.put('ig', JSON.stringify(out), 600); } catch (x) { console.log(x); }
    return out;
  } catch (x) {
    if (x.code === 190) return { connected: true, expired: true, error: 'El permiso de Instagram venció o fue retirado. Vuelve a conectarlo.' };
    return { connected: true, error: String(x.message || x) };
  }
}


// ---------- TikTok ----------
// Usa la API de TikTok (Login Kit + Display API). Las claves de la app y los permisos
// se guardan en las propiedades privadas de este script, nunca en la página.
const TT_API = 'https://open.tiktokapis.com/v2';
const TT_SCOPES = 'user.info.basic,user.info.profile,user.info.stats,video.list';

function ttForm_(path, payload) {
  const res = UrlFetchApp.fetch(TT_API + path, { method: 'post', contentType: 'application/x-www-form-urlencoded', payload: payload, muteHttpExceptions: true });
  return JSON.parse(res.getContentText() || '{}');
}

function ttSaveTokens_(t) {
  const p = igProps_(); const now = Date.now();
  p.setProperty('TT_ACCESS', t.access_token);
  p.setProperty('TT_ACCESS_EXP', String(now + (Number(t.expires_in) || 86400) * 1000));
  if (t.refresh_token) p.setProperty('TT_REFRESH', t.refresh_token);
  if (t.refresh_expires_in) p.setProperty('TT_REFRESH_EXP', String(now + Number(t.refresh_expires_in) * 1000));
  if (t.scope) p.setProperty('TT_SCOPE', t.scope);
}

// Guarda las claves de la app y devuelve el enlace para autorizar con TikTok.
function ttAuthUrl_(clientKey, clientSecret, redirect) {
  const p = igProps_();
  if (clientKey) p.setProperty('TT_KEY', String(clientKey).trim());
  if (clientSecret) p.setProperty('TT_SECRET', String(clientSecret).trim());
  if (redirect) p.setProperty('TT_REDIRECT', String(redirect).trim());
  const key = p.getProperty('TT_KEY'), uri = p.getProperty('TT_REDIRECT');
  if (!key || !p.getProperty('TT_SECRET')) return { ok: false, error: 'Faltan las claves de la app de TikTok' };
  if (!uri) return { ok: false, error: 'Falta la dirección de tu script' };
  const state = Utilities.getUuid().replace(/-/g, '');
  p.setProperty('TT_STATE', state + '.' + Date.now());
  const url = 'https://www.tiktok.com/v2/auth/authorize/?client_key=' + encodeURIComponent(key) + '&response_type=code&scope=' + encodeURIComponent(TT_SCOPES) +
    '&redirect_uri=' + encodeURIComponent(uri) + '&state=' + state + '&disable_auto_auth=1';
  return { ok: true, url: url };
}

// TikTok regresa a tiktok.html del sitio, que manda aquí el código (json=1).
// También funciona si TikTok regresa directo a la dirección del script.
function ttCallback_(e) {
  const page = function (title, msg) {
    if (e.parameter.json) return out_({ ok: title === 'TikTok conectado', title: title, message: msg });
    return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font:16px -apple-system,Helvetica,Arial,sans-serif;max-width:30rem;margin:15vh auto;padding:0 1.5rem;color:#111"><h1 style="font-size:1.6rem">' + title + '</h1><p style="color:#555;line-height:1.5">' + msg + '</p></div>').setTitle('Ferax · TikTok');
  };
  const p = igProps_();
  const saved = String(p.getProperty('TT_STATE') || '').split('.');
  if (!e.parameter.state || e.parameter.state !== saved[0] || Date.now() - Number(saved[1] || 0) > 30 * 60000) {
    return page('El enlace ya no sirve', 'Vuelve al panel (Métricas → TikTok) y toca Conectar otra vez.');
  }
  p.deleteProperty('TT_STATE');
  if (e.parameter.error) return page('TikTok no dio permiso', String(e.parameter.error_description || e.parameter.error).replace(/[<>&]/g, '') + '. Vuelve al panel e inténtalo de nuevo.');
  const t = ttForm_('/oauth/token/', { client_key: p.getProperty('TT_KEY'), client_secret: p.getProperty('TT_SECRET'), code: e.parameter.code, grant_type: 'authorization_code', redirect_uri: p.getProperty('TT_REDIRECT') });
  if (!t.access_token) return page('No se pudo conectar', String(t.error_description || t.error || 'TikTok no entregó el permiso').replace(/[<>&]/g, '') + '. Vuelve al panel e inténtalo de nuevo.');
  ttSaveTokens_(t);
  CacheService.getScriptCache().remove('tt');
  return page('TikTok conectado', 'Listo. Ya puedes cerrar esta pestaña y volver a tu panel (Métricas → TikTok).');
}

function ttToken_() {
  const p = igProps_();
  const access = p.getProperty('TT_ACCESS');
  if (!access) return '';
  if (Date.now() < Number(p.getProperty('TT_ACCESS_EXP') || 0) - 10 * 60000) return access;
  const t = ttForm_('/oauth/token/', { client_key: p.getProperty('TT_KEY'), client_secret: p.getProperty('TT_SECRET'), grant_type: 'refresh_token', refresh_token: p.getProperty('TT_REFRESH') || '' });
  if (!t.access_token) { const err = new Error(t.error_description || t.error || 'refresh'); err.expired = true; throw err; }
  ttSaveTokens_(t);
  return t.access_token;
}

function ttCall_(method, path, fields, body, token) {
  const opt = { method: method, headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  const data = JSON.parse(UrlFetchApp.fetch(TT_API + path + '?fields=' + fields, opt).getContentText() || '{}');
  const code = data.error && data.error.code;
  if (code && code !== 'ok') { const err = new Error(data.error.message || code); err.code = code; if (/token/.test(code)) err.expired = true; throw err; }
  return data.data || {};
}

function ttStats_(fresh) {
  const p = igProps_();
  if (!p.getProperty('TT_ACCESS')) return { connected: false, hasKeys: !!(p.getProperty('TT_KEY') && p.getProperty('TT_SECRET')) };
  const cache = CacheService.getScriptCache();
  if (!fresh) { const c = cache.get('tt'); if (c) return JSON.parse(c); }
  try {
    const token = ttToken_();
    const scope = p.getProperty('TT_SCOPE') || TT_SCOPES;
    const fields = ['open_id', 'avatar_url', 'display_name'];
    if (/user\.info\.profile/.test(scope)) fields.push('username', 'profile_deep_link', 'is_verified');
    if (/user\.info\.stats/.test(scope)) fields.push('follower_count', 'following_count', 'likes_count', 'video_count');
    const u = ttCall_('get', '/user/info/', fields.join(','), null, token).user || {};
    let videos = [];
    if (/video\.list/.test(scope)) {
      videos = (ttCall_('post', '/video/list/', 'id,title,video_description,create_time,cover_image_url,share_url,duration,view_count,like_count,comment_count,share_count', { max_count: 20 }, token).videos || []).map(function (v) {
        return { id: v.id, caption: String(v.title || v.video_description || '').slice(0, 140), url: v.share_url || '', thumb: v.cover_image_url || '', at: v.create_time ? v.create_time * 1000 : 0, duration: v.duration || 0, views: v.view_count || 0, likes: v.like_count || 0, comments: v.comment_count || 0, shares: v.share_count || 0 };
      });
    }
    // Guarda seguidores y me gusta de cada día para ver cómo crecen (TikTok no da ese historial).
    const hist = JSON.parse(p.getProperty('TT_HIST') || '{}');
    if (u.follower_count != null) hist[Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd')] = { f: u.follower_count || 0, l: u.likes_count || 0 };
    const keys = Object.keys(hist).sort();
    while (keys.length > 400) delete hist[keys.shift()];
    p.setProperty('TT_HIST', JSON.stringify(hist));
    const out = {
      connected: true, fetchedAt: Date.now(), scope: scope,
      refreshUntil: Number(p.getProperty('TT_REFRESH_EXP') || 0),
      user: { name: u.display_name || '', username: u.username || '', url: u.profile_deep_link || '', picture: u.avatar_url || '', verified: !!u.is_verified, followers: u.follower_count, following: u.following_count, likes: u.likes_count, videos: u.video_count },
      media: videos, history: hist,
    };
    try { cache.put('tt', JSON.stringify(out), 600); } catch (x) { console.log(x); }
    return out;
  } catch (x) {
    if (x.expired) return { connected: true, expired: true, error: 'El permiso de TikTok venció o fue retirado. Vuelve a conectarlo.' };
    return { connected: true, error: String(x.message || x) };
  }
}

function ttDisconnect_() {
  const p = igProps_();
  try { if (p.getProperty('TT_ACCESS')) ttForm_('/oauth/revoke/', { client_key: p.getProperty('TT_KEY'), client_secret: p.getProperty('TT_SECRET'), token: p.getProperty('TT_ACCESS') }); } catch (x) { console.log(x); }
  ['TT_ACCESS', 'TT_ACCESS_EXP', 'TT_REFRESH', 'TT_REFRESH_EXP', 'TT_SCOPE', 'TT_STATE'].forEach(function (k) { p.deleteProperty(k); });
  CacheService.getScriptCache().remove('tt');
  return { ok: true };
}


// El panel interno lee las cotizaciones con ?key=TU_CLAVE.
// Con &imgs=ID_DE_COTIZACION devuelve las imágenes de referencia de esa cotización.
// Con &db=1 devuelve las finanzas guardadas, y con &file=ID un archivo de la carpeta de finanzas.
// Con &ig=1 devuelve las métricas de Instagram (se guardan 10 minutos; &fresh=1 las vuelve a pedir). Con &tt=1, las de TikTok.
// Si TikTok regresa con ?code=…&state=…, termina de conectar TikTok (no necesita la clave: la protege el "state").
function doGet(e) {
  if (e && e.parameter && e.parameter.state && (e.parameter.code || e.parameter.error)) return ttCallback_(e);
  if (!e || !e.parameter || e.parameter.key !== ADMIN_KEY || ADMIN_KEY === 'CAMBIA-ESTA-CLAVE') {
    return out_({ ok: false, error: 'clave' });
  }
  if (e.parameter.db) return out_({ ok: true, db: readDb_() });
  if (e.parameter.ig) return out_({ ok: true, ig: igStats_(e.parameter.fresh === '1') });
  if (e.parameter.tt) return out_({ ok: true, tt: ttStats_(e.parameter.fresh === '1') });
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
    continued: rows.filter(function (r) { return r[CONT_COL - 1]; }).map(function (r) { return { id: String(r[1]), at: new Date(r[CONT_COL - 1]).getTime() }; }),
    files: rows.map(function (r) { return { id: String(r[1]), n: driveIds(r[REFS_COL - 1]).length }; }),
  });
}

// ---------- Acceso al panel desde el sitio publicado (Iniciar sesión con Google) ----------
// panel-setup (con tu clave): guarda la llave del panel cifrado, el ID de cliente de Google y los correos autorizados.
// panel-info  (con tu clave): dice qué correos tienen acceso.
// panel-open  (sin clave):    recibe el inicio de sesión de Google; si el correo está autorizado, entrega la llave del panel.
function panel_(body) {
  const p = PropertiesService.getScriptProperties();
  const isOwner = body.key === ADMIN_KEY && ADMIN_KEY !== 'CAMBIA-ESTA-CLAVE';
  if (body.action === 'panel-setup') {
    if (!isOwner) return { ok: false, error: 'clave' };
    const emails = (body.emails || []).map(function (x) { return String(x).trim().toLowerCase(); })
      .filter(function (x) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x); });
    if (!emails.length || !/\.apps\.googleusercontent\.com$/.test(String(body.clientId || '')) || !body.panelKey) return { ok: false, error: 'faltan datos' };
    p.setProperties({ PANEL_KEY: String(body.panelKey), PANEL_CLIENT: String(body.clientId), PANEL_EMAILS: emails.join(',') });
    return { ok: true, emails: emails };
  }
  if (body.action === 'panel-info') {
    if (!isOwner) return { ok: false, error: 'clave' };
    return { ok: true, clientId: p.getProperty('PANEL_CLIENT') || '', emails: (p.getProperty('PANEL_EMAILS') || '').split(',').filter(String) };
  }
  if (body.action === 'panel-open') {
    const client = p.getProperty('PANEL_CLIENT'), key = p.getProperty('PANEL_KEY');
    if (!client || !key) return { ok: false, error: 'sin-configurar' };
    const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(String(body.idToken || '')), { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return { ok: false, error: 'google' };
    const t = JSON.parse(res.getContentText() || '{}');
    const email = String(t.email || '').toLowerCase();
    const valid = t.aud === client && /^(https:\/\/)?accounts\.google\.com$/.test(String(t.iss)) && String(t.email_verified) === 'true' && Number(t.exp) * 1000 > Date.now();
    if (!valid) return { ok: false, error: 'google' };
    const allowed = (p.getProperty('PANEL_EMAILS') || '').split(',');
    if (allowed.indexOf(email) < 0) return { ok: false, error: 'correo', email: email };
    return { ok: true, email: email, panelKey: key, syncKey: ADMIN_KEY };
  }
  return { ok: false, error: 'accion' };
}

// ---------- Fotos del sitio desde el panel publicado ----------
// Las fotos viven en Cloudinary; la lista de fotos (dist/data.js y dist/site-media.js) vive en GitHub.
// El panel lee y guarda esa lista por aquí, con un token de GitHub que solo conoce este script.
// fotos-token: guarda el token (permiso "Contents: read and write" solo en el repositorio del sitio).
// fotos-estado: dice si ya hay token. fotos-leer: devuelve los dos archivos. fotos-guardar: los publica en un solo commit.
var GH_REPO = 'ferax11/photography-portfolio', GH_BRANCH = 'main';
var FOTOS_FILES = ['dist/data.js', 'dist/site-media.js'];
function gh_(method, path, payload) {
  var token = PropertiesService.getScriptProperties().getProperty('GH_TOKEN');
  if (!token) throw new Error('sin-token');
  var opt = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } };
  if (payload) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(payload); }
  var r = UrlFetchApp.fetch('https://api.github.com/repos/' + GH_REPO + path, opt);
  var code = r.getResponseCode(), j = {};
  try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) { j = {}; }
  if (code >= 300) throw new Error('github ' + code + (j.message ? ': ' + j.message : ''));
  return j;
}
function ghFile_(f, ref) {
  var c = gh_('get', '/contents/' + f + '?ref=' + encodeURIComponent(ref || GH_BRANCH));
  return { sha: c.sha, text: Utilities.newBlob(Utilities.base64Decode(String(c.content || '').replace(/\s/g, ''))).getDataAsString('UTF-8') };
}
function fotos_(body) {
  var p = PropertiesService.getScriptProperties();
  try {
    if (body.action === 'fotos-token') {
      var t = String(body.token || '').trim();
      if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(t)) return { ok: false, error: 'token-formato' };
      var old = p.getProperty('GH_TOKEN');
      p.setProperty('GH_TOKEN', t);
      var repo;
      try { repo = gh_('get', ''); } catch (e) { if (old) p.setProperty('GH_TOKEN', old); else p.deleteProperty('GH_TOKEN'); return { ok: false, error: 'token-invalido' }; }
      if (!repo.permissions || !repo.permissions.push) { if (old) p.setProperty('GH_TOKEN', old); else p.deleteProperty('GH_TOKEN'); return { ok: false, error: 'token-permiso' }; }
      return { ok: true };
    }
    if (body.action === 'fotos-estado') return { ok: true, listo: !!p.getProperty('GH_TOKEN') };
    if (body.action === 'fotos-leer') {
      var out = { ok: true, files: {} };
      FOTOS_FILES.forEach(function (f) { out.files[f] = ghFile_(f); });
      return out;
    }
    if (body.action === 'fotos-guardar') {
      var files = body.files || {};
      var names = Object.keys(files).filter(function (f) { return FOTOS_FILES.indexOf(f) >= 0; });
      if (!names.length) return { ok: false, error: 'faltan datos' };
      var head = gh_('get', '/git/ref/heads/' + GH_BRANCH).object.sha;
      // Si estos archivos cambiaron después de que el panel los leyó, no se pisan: el panel vuelve a leer.
      for (var i = 0; i < names.length; i++) {
        if (ghFile_(names[i], head).sha !== files[names[i]].base) return { ok: false, error: 'conflicto' };
      }
      var commit = gh_('get', '/git/commits/' + head);
      var tree = gh_('post', '/git/trees', { base_tree: commit.tree.sha, tree: names.map(function (f) { return { path: f, mode: '100644', type: 'blob', content: String(files[f].text) }; }) });
      var nc = gh_('post', '/git/commits', { message: String(body.message || 'Fotos del sitio (panel)').slice(0, 200), tree: tree.sha, parents: [head] });
      gh_('patch', '/git/refs/heads/' + GH_BRANCH, { sha: nc.sha });
      var shas = {};
      names.forEach(function (f) { shas[f] = ghFile_(f, nc.sha).sha; });
      return { ok: true, commit: nc.sha, shas: shas };
    }
  } catch (e) { return { ok: false, error: String(e.message || e).slice(0, 200) }; }
  return { ok: false, error: 'accion' };
}
