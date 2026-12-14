/* Forge – Google Drive Smart Sync (GIS + Drive REST v3, Scope drive.file) */
const DRIVE_FILE_NAME = 'forge-backlog.json';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DRIVE_TOK_KEY = 'forge_drive_token';
const DRIVE_EXP_KEY = 'forge_drive_token_exp';
let driveToken = localStorage.getItem(DRIVE_TOK_KEY) || null;
let driveTokenExp = Number(localStorage.getItem(DRIVE_EXP_KEY)) || 0;
let driveTokenClient = null, driveTimer = null;

function setDriveToken(tok, expiresInSec) {
  driveToken = tok || null;
  driveTokenExp = tok ? Date.now() + (expiresInSec || 3600) * 1000 : 0;
  if (driveToken) {
    localStorage.setItem(DRIVE_TOK_KEY, driveToken);
    localStorage.setItem(DRIVE_EXP_KEY, String(driveTokenExp));
  } else {
    localStorage.removeItem(DRIVE_TOK_KEY);
    localStorage.removeItem(DRIVE_EXP_KEY);
  }
}

function driveGetToken(interactive) {
  return new Promise((resolve, reject) => {
    if (driveToken && Date.now() < driveTokenExp - 30000) return resolve(driveToken);
    const cid = state.settings.googleClientId;
    if (!cid) return reject(new Error('Client-ID fehlt'));
    if (!window.google || !google.accounts || !google.accounts.oauth2) return reject(new Error('Google-Skript nicht geladen'));
    driveTokenClient = google.accounts.oauth2.initTokenClient({
      client_id: cid, scope: DRIVE_SCOPE,
      callback: r => {
        if (r.error) return reject(new Error(r.error));
        setDriveToken(r.access_token, r.expires_in);
        resolve(driveToken);
      },
      error_callback: e => reject(new Error(e.type || 'Anmeldung abgebrochen'))
    });
    driveTokenClient.requestAccessToken({ prompt: interactive ? 'consent' : '' });
  });
}
async function driveApi(url, opt = {}, interactive = false) {
  const tok = await driveGetToken(interactive);
  const r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + tok, ...(opt.headers || {}) } });
  if (r.status === 401) setDriveToken(null, 0);
  if (!r.ok) throw new Error('Drive ' + r.status + ': ' + (await r.text()).slice(0, 100));
  return r;
}
async function driveEnsureFile(interactive) {
  const s = state.settings;
  if (s.driveFileId) return s.driveFileId;
  const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and trashed=false`);
  const found = await (await driveApi(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&spaces=drive`, {}, interactive)).json();
  if (found.files && found.files.length) { s.driveFileId = found.files[0].id; saveState({ silent: true }); return s.driveFileId; }
  const created = await (await driveApi('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: DRIVE_FILE_NAME, mimeType: 'application/json' }) }, interactive)).json();
  s.driveFileId = created.id; saveState({ silent: true });
  return s.driveFileId;
}
async function driveConnect() {
  ui.drive = 'busy'; render();
  try {
    await driveGetToken(true);
    await driveEnsureFile(true);
    await drivePull(); await drivePush();
    toast('Drive verbunden');
  } catch (e) { ui.drive = 'err'; render(); toast('Drive: ' + e.message); }
}
async function drivePull() {
  ui.drive = 'busy'; render();
  try {
    const id = await driveEnsureFile();
    const j = await (await driveApi(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`)).json().catch(() => ({}));
    const r = mergeItems(Array.isArray(j) ? j : j.items);
    ui.drive = 'ok'; saveState({ silent: !(r.added || r.updated) ? true : false });
    toast(`Drive: ${r.added} neu, ${r.updated} aktualisiert`);
  } catch (e) { ui.drive = 'err'; render(); toast('Drive: ' + e.message); }
}
async function drivePush() {
  ui.drive = 'busy'; render();
  try {
    const id = await driveEnsureFile();
    await driveApi(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ app: 'forge', exported_at: new Date().toISOString(), items: state.items }, null, 2) });
    ui.drive = 'ok';
  } catch (e) { ui.drive = 'err'; toast('Drive: ' + e.message); }
  render();
}
changeListeners.push(opts => {
  if (!state.settings.driveAuto || !state.settings.driveFileId) return;
  clearTimeout(driveTimer); driveTimer = setTimeout(drivePush, 2000);
});
if (state.settings.driveAuto && state.settings.driveFileId && driveToken && Date.now() < driveTokenExp - 30000) {
  ui.drive = 'ok';
  render();
}
/* Beim Start: stiller Pull ist nur mit gültigem Token möglich -> Nutzer verbindet per Button; Status zeigt das an. */
