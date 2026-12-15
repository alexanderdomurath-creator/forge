/* Forge – Core: State, Rendering, Import/Export, Supabase-Sync */
const APP_VERSION = 'v20261215-006';
const LS_KEY = 'forge_backlog_v1';
const DEFAULT_SETTINGS = {
  sbUrl: 'https://odaxtofsxgzptrmwmpge.supabase.co',
  sbKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9kYXh0b2ZzeGd6cHRybXdtcGdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3OTA4MzYsImV4cCI6MjExMTM2NjgzNn0.Fuofc_5_USGbxNhNIG9VnVJKEhTtQ_1ixOIHVNm8mi8',
  syncKey: 'JCw1gMmFuP!',
  googleClientId: '230004151851-cav8713pqbm118k4se30bu1mrg392ndt.apps.googleusercontent.com',
  driveFileId: '',
  driveAuto: false,
  geminiModel: 'gemini-2.5-flash'
};
const APP_TAGS = ['ember', 'Stash', 'Forge', 'Shared'];
const APP_LABEL = { ember: 'ember', Stash: 'stash', Forge: 'forge', Shared: 'shared' };
const APP_STYLE = {
  ember: { badge: 'bg-violet-950/70 text-violet-300 border-violet-700/70', pill: 'bg-violet-400 text-black border-violet-400' },
  Stash: { badge: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60', pill: 'bg-emerald-500 text-black border-emerald-500' },
  Forge: { badge: 'bg-amber-950/70 text-amber-300 border-amber-800/60', pill: 'bg-amber-500 text-black border-amber-500' },
  Shared: { badge: 'bg-sky-950/70 text-sky-300 border-sky-800/60', pill: 'bg-sky-500 text-black border-sky-500' }
};
const STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE'];
const PRIOS = ['HIGH', 'MEDIUM', 'LOW'];
const ISSUE_TYPES = ['FEATURE', 'BUG', 'EPIC'];
const ST_LABEL = { OPEN: 'Offen', IN_PROGRESS: 'In Arbeit', DONE: 'Erledigt' };
const PR_LABEL = { HIGH: 'Hoch', MEDIUM: 'Mittel', LOW: 'Niedrig' };
const PR_COLOR = { HIGH: 'text-red-400', MEDIUM: 'text-amber-400', LOW: 'text-zinc-400' };
const ISSUE_TYPE_LABEL = { FEATURE: 'Feature', BUG: 'Bug', EPIC: 'Epic' };
const ISSUE_TYPE_STYLE = {
  FEATURE: 'bg-blue-950/70 text-blue-300 border-blue-800/60',
  BUG: 'bg-rose-950/70 text-rose-300 border-rose-800/60',
  EPIC: 'bg-fuchsia-950/80 text-fuchsia-300 border-fuchsia-700/70'
};

let state = loadState();
const ui = { app: 'Alle', q: '', prio: '', epic: '', types: new Set(['FEATURE', 'BUG']), date: '', month: '', year: '', view: 'board', tab: 'OPEN', sb: 'off', drive: 'off', bulk: false, selected: new Set() };

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICONS = {
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  bug: '<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6Z"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  sparkles: '<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z"/>',
  loader: '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M8 16H3v5"/>',
  arrowLeft: '<path d="m15 18-6-6 6-6"/>',
  arrowRight: '<path d="m9 18 6-6-6-6"/>',
  cornerDownRight: '<path d="m15 10 5 5-5 5"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  mic: '<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v5"/><path d="M8 22h8"/>',
  square: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  layers: '<path d="m12 2 9 4.5-9 4.5-9-4.5Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 17.5 9 4.5 9-4.5"/>'
};
function icon(name, cls = 'w-3.5 h-3.5') {
  const d = ICONS[name];
  if (!d) return '';
  return `<svg class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
const nowIso = () => new Date().toISOString();
function toLocalDateStr(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function formatDateDe(iso) {
  const s = toLocalDateStr(iso);
  if (!s) return '';
  const [y, m, d] = s.split('-');
  return `${d}.${m}.${y}`;
}
function resolveCreatedAtInput(dateStr, existingIso) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return existingIso || nowIso();
  if (existingIso && toLocalDateStr(existingIso) === dateStr) return existingIso;
  if (!existingIso && dateStr === toLocalDateStr(nowIso())) return nowIso();
  const [y, m, day] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, day, 12, 0, 0).toISOString();
}
function parseDateInput(val) {
  const s = String(val || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}

/* ---------- State ---------- */
/* Akzeptiert auch Fremdformate: ticket_id, apps[], status/priority in Klein-/Mischschreibung */
function coerceItem(i) {
  i = { ...i };
  if (!i.id && i.ticket_id) i.id = i.ticket_id;
  if (!i.app_tag && Array.isArray(i.apps) && i.apps.length) {
    const a = i.apps.map(x => APP_TAGS.find(t => t.toLowerCase() === String(x).toLowerCase())).filter(Boolean);
    i.app_tag = a.length === 1 ? a[0] : 'Shared';
    if (i.apps.length > 1) i.description = '[Apps: ' + i.apps.join(', ') + ']\n' + (i.description || '');
  }
  if (typeof i.app_tag === 'string') {
    const matchedApp = APP_TAGS.find(t => t.toLowerCase() === i.app_tag.trim().toLowerCase());
    if (matchedApp) i.app_tag = matchedApp;
  }
  if (typeof i.status === 'string') i.status = i.status.toUpperCase().replace(/[\s-]+/g, '_');
  if (typeof i.priority === 'string') i.priority = i.priority.toUpperCase();
  const rawType = i.issue_type ?? i.type;
  if (typeof rawType === 'string') {
    const t = rawType.trim().toUpperCase();
    i.issue_type = (t === 'BUG' || t === 'FEHLER' || t === 'FIX') ? 'BUG' : (t === 'FEATURE' || t === 'FEAT') ? 'FEATURE' : t === 'EPIC' ? 'EPIC' : t;
  }
  return i;
}
function normalizeItem(i) {
  i = coerceItem(i);
  const t = nowIso();
  const deps = Array.isArray(i.depends_on)
    ? i.depends_on.map(s => String(s).trim().toUpperCase()).filter(Boolean)
    : typeof i.depends_on === 'string'
      ? i.depends_on.split(',').map(s => s.trim().toUpperCase()).filter(Boolean)
      : [];
  return {
    id: String(i.id || ''),
    app_tag: APP_TAGS.includes(i.app_tag) ? i.app_tag : 'Shared',
    issue_type: ISSUE_TYPES.includes(i.issue_type) ? i.issue_type : 'FEATURE',
    area: String(i.area || ''),
    title: String(i.title || '(ohne Titel)'),
    description: String(i.description || ''),
    status: STATUSES.includes(i.status) ? i.status : (i.status === 'REVIEW' ? 'IN_PROGRESS' : 'OPEN'),
    priority: PRIOS.includes(i.priority) ? i.priority : 'MEDIUM',
    acceptance_criteria: Array.isArray(i.acceptance_criteria) ? i.acceptance_criteria.map(String) : [],
    handover_spec: String(i.handover_spec || ''),
    completion_note: String(i.completion_note || ''),
    user_guide: String(i.user_guide || ''),
    parent_id: i.parent_id ? String(i.parent_id).trim().toUpperCase() : null,
    depends_on: [...new Set(deps)],
    created_at: i.created_at || t,
    updated_at: i.updated_at || t,
    ...(i.deleted_at ? { deleted_at: i.deleted_at } : {})
  };
}
function normalizeState(s) {
  s = s && typeof s === 'object' ? s : {};
  s.items = Array.isArray(s.items) ? s.items.map(normalizeItem).filter(i => i.id) : [];
  s.settings = Object.assign({}, DEFAULT_SETTINGS, s.settings || {});
  // Falls leere Strings im localStorage gespeichert wurden, mit Defaults auffüllen:
  for (const k of ['sbUrl', 'sbKey', 'syncKey', 'googleClientId']) {
  if (!s.settings[k]) s.settings[k] = DEFAULT_SETTINGS[k];
}
  return s;
}
function loadState() { try { return normalizeState(JSON.parse(localStorage.getItem(LS_KEY))); } catch (e) { return normalizeState({}); } }
const changeListeners = [];
function saveState(opts = {}) {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
  render();
  if (!opts.silent) changeListeners.forEach(fn => { try { fn(opts); } catch (e) { console.warn(e); } });
}
const live = () => state.items.filter(i => !i.deleted_at);
function geminiKey() { return localStorage.getItem('forge_gemini_key') || localStorage.getItem('fuel_and_flow_gemini_key') || ''; }

/* ---------- Domain-Operationen (auch vom AI Coach genutzt) ---------- */
function usedIdNumbers(prefix = 'BL') {
  const used = new Set();
  const rx = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  state.items.forEach(i => {
    const m = rx.exec(String(i.id || '').trim());
    if (m) used.add(+m[1]);
  });
  return used;
}
function nextId(used = null, prefix = 'BL') {
  const u = used || usedIdNumbers(prefix);
  let n = 1;
  while (u.has(n)) n++;
  u.add(n);
  return `${prefix}-` + String(n).padStart(2, '0');
}
function getOpenTasks({ app_tag, priority, status, issue_type } = {}) {
  return live().filter(i => (status ? i.status === status : i.status !== 'DONE') && (!app_tag || i.app_tag === app_tag) && (!priority || i.priority === priority) && (!issue_type || i.issue_type === issue_type))
    .map(({ id, app_tag, issue_type, area, title, status, priority }) => ({ id, app_tag, issue_type, area, title, status, priority }));
}
function addBacklogItem(a) {
  const prefix = a && a.issue_type === 'EPIC' ? 'EP' : 'BL';
  const it = normalizeItem({ ...a, id: nextId(null, prefix), status: STATUSES.includes(a.status) ? a.status : 'OPEN' });
  state.items.push(it); saveState(); return it;
}
function updateStatus({ id, status, priority, issue_type, completion_note, user_guide }) {
  const it = state.items.find(i => i.id === id && !i.deleted_at);
  if (!it) return null;
  const wasDone = it.status === 'DONE';
  if (STATUSES.includes(status)) it.status = status;
  if (PRIOS.includes(priority)) it.priority = priority;
  if (ISSUE_TYPES.includes(issue_type)) it.issue_type = issue_type;
  if (typeof completion_note === 'string') it.completion_note = completion_note;
  if (typeof user_guide === 'string') it.user_guide = user_guide;
  it.updated_at = nowIso();

  if (!wasDone && it.status === 'DONE') {
    const openChildren = live().filter(c => c.parent_id === it.id && c.status !== 'DONE');
    if (openChildren.length && confirm(`Sollen die ${openChildren.length} verknüpften Untertickets (${openChildren.map(c => c.id).join(', ')}) ebenfalls auf Erledigt gesetzt werden?`)) {
      const t = nowIso();
      openChildren.forEach(c => { c.status = 'DONE'; c.updated_at = t; });
    }
  }
  saveState();
  return it;
}
function deleteItem(id) {
  const it = state.items.find(i => i.id === id); if (!it) return;
  it.deleted_at = nowIso(); it.updated_at = it.deleted_at; saveState();
}
function pruneSelected() {
  const liveIds = new Set(live().map(i => i.id));
  for (const id of ui.selected) {
    if (!liveIds.has(id)) ui.selected.delete(id);
  }
}
function toggleBulkMode(force) {
  const next = typeof force === 'boolean' ? force : !ui.bulk;
  ui.bulk = next;
  if (!ui.bulk) ui.selected.clear();
  render();
}
function bulkUpdateSelected({ status, priority, issue_type, app_tag, area }) {
  const ids = [...ui.selected];
  if (!ids.length) return 0;
  const targets = live().filter(i => ui.selected.has(i.id));
  if (!targets.length) return 0;
  const hasArea = typeof area === 'string' && area.trim() !== '';
  if (!status && !priority && !issue_type && !app_tag && !hasArea) {
    toast('Bitte mindestens ein Feld zum Ändern auswählen');
    return 0;
  }
  const t = nowIso();
  const newlyDoneIds = new Set();
  targets.forEach(it => {
    const wasDone = it.status === 'DONE';
    if (STATUSES.includes(status)) it.status = status;
    if (PRIOS.includes(priority)) it.priority = priority;
    if (ISSUE_TYPES.includes(issue_type)) it.issue_type = issue_type;
    if (APP_TAGS.includes(app_tag)) it.app_tag = app_tag;
    if (hasArea) it.area = area.trim();
    it.updated_at = t;
    if (!wasDone && it.status === 'DONE') newlyDoneIds.add(it.id);
  });
  if (newlyDoneIds.size) {
    const openChildren = live().filter(c => newlyDoneIds.has(c.parent_id) && !ui.selected.has(c.id) && c.status !== 'DONE');
    if (openChildren.length && confirm(`Sollen die ${openChildren.length} verknüpften Untertickets (${openChildren.map(c => c.id).join(', ')}) ebenfalls auf Erledigt gesetzt werden?`)) {
      openChildren.forEach(c => { c.status = 'DONE'; c.updated_at = t; });
    }
  }
  saveState();
  toast(`${targets.length} ${targets.length === 1 ? 'Ticket' : 'Tickets'} aktualisiert`);
  return targets.length;
}
function confirmDialog({ title = 'Löschen bestätigen', message = '', items = [], confirmLabel = 'Löschen' } = {}) {
  const dlg = $('#dlgConfirm');
  const body = $('#confirmBody');
  if (!dlg || !body) return Promise.resolve(confirm(message || title));

  const previewItems = items.slice(0, 5);
  const restCount = Math.max(0, items.length - previewItems.length);
  const listHtml = previewItems.length ? `
    <div class="bg-bg border border-border rounded-lg p-2.5 space-y-1.5 max-h-40 overflow-auto">
      ${previewItems.map(it => `
        <div class="flex items-center gap-2 text-xs min-w-0">
          <span class="font-mono text-amber-400 shrink-0">${esc(it.id)}</span>
          <span class="text-zinc-300 truncate">${esc(it.title || 'Ohne Titel')}</span>
        </div>`).join('')}
      ${restCount ? `<div class="text-[11px] text-zinc-500 pt-0.5">… und ${restCount} ${restCount === 1 ? 'weiteres Ticket' : 'weitere Tickets'}</div>` : ''}
    </div>` : '';

  body.innerHTML = `
    <div class="p-4 space-y-3">
      <div class="flex items-start gap-3">
        <div class="w-9 h-9 rounded-lg bg-red-950/70 border border-red-800/60 text-red-400 flex items-center justify-center shrink-0" aria-hidden="true">${icon('trash', 'w-4 h-4')}</div>
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-base font-semibold text-zinc-100">${esc(title)}</h3>
            <button type="button" id="confirmCloseBtn" class="text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-cardHover inline-flex items-center justify-center" aria-label="Schließen">${icon('x', 'w-4 h-4')}</button>
          </div>
          ${message ? `<p class="text-sm text-zinc-300 leading-relaxed">${esc(message)}</p>` : ''}
        </div>
      </div>
      ${listHtml}
    </div>
    <div class="bg-bg/60 border-t border-border px-4 py-3 flex justify-end gap-2">
      <button type="button" id="confirmCancelBtn" class="border border-border bg-card rounded-md px-3 py-1.5 text-sm text-zinc-300 hover:bg-cardHover transition">Abbrechen</button>
      <button type="button" id="confirmOkBtn" class="bg-red-600 hover:bg-red-500 text-white font-medium rounded-md px-3.5 py-1.5 text-sm transition">${esc(confirmLabel)}</button>
    </div>`;

  return new Promise(resolve => {
    let settled = false;
    const finish = ok => {
      if (settled) return;
      settled = true;
      dlg.removeEventListener('cancel', onCancel);
      dlg.removeEventListener('click', onBackdrop);
      if (dlg.open) dlg.close();
      resolve(ok);
    };
    const onCancel = e => { e.preventDefault(); finish(false); };
    const onBackdrop = e => { if (e.target === dlg) finish(false); };
    dlg.addEventListener('cancel', onCancel);
    dlg.addEventListener('click', onBackdrop);
    $('#confirmCloseBtn').onclick = () => finish(false);
    $('#confirmCancelBtn').onclick = () => finish(false);
    $('#confirmOkBtn').onclick = () => finish(true);
    dlg.showModal();
    $('#confirmCancelBtn').focus();
  });
}
async function bulkDeleteSelected() {
  const targets = live().filter(i => ui.selected.has(i.id));
  if (!targets.length) return 0;
  const count = targets.length;
  const ok = await confirmDialog({
    title: count === 1 ? 'Ticket löschen?' : `${count} Tickets löschen?`,
    message: count === 1
      ? 'Das ausgewählte Ticket wird gelöscht und aus der Ansicht entfernt.'
      : `Die ${count} ausgewählten Tickets werden gelöscht und aus der Ansicht entfernt.`,
    items: targets,
    confirmLabel: count === 1 ? 'Ticket löschen' : `${count} Tickets löschen`
  });
  if (!ok) return 0;
  const t = nowIso();
  targets.forEach(it => { it.deleted_at = t; it.updated_at = t; ui.selected.delete(it.id); });
  saveState();
  toast(`${count} ${count === 1 ? 'Ticket' : 'Tickets'} gelöscht`);
  return count;
}
/* Merge: neuerer updated_at gewinnt. Liefert {added, updated, items} ohne State zu ändern, wenn dry=true */
function mergeItems(remote, dry) {
  const map = new Map(state.items.map(i => [i.id, i]));
  let added = 0, updated = 0;
  (Array.isArray(remote) ? remote : []).forEach(r => {
    if (!r || !(r.id || r.ticket_id)) return;
    const n = normalizeItem(r), l = map.get(n.id);
    if (!l) { added++; if (!dry) map.set(n.id, n); }
    else if (n.updated_at > l.updated_at) { updated++; if (!dry) map.set(n.id, n); }
  });
  if (!dry) state.items = [...map.values()];
  return { added, updated };
}
function isPlaceholderId(id) {
  return !id || /^(BL-XX|EP-XX|NEU|<ID>)$/i.test(String(id).trim());
}
function importJsonItems(remote, { assignNewIds = false, dry = false } = {}) {
  const list = (Array.isArray(remote) ? remote : []).filter(r => r && typeof r === 'object');
  const used = usedIdNumbers();
  const map = new Map(state.items.map(i => [i.id, i]));
  const idMap = new Map();
  const newItems = [];
  let added = 0, updated = 0;

  list.forEach(r => {
    const rawId = String(r.id || r.ticket_id || '').trim();
    const forceNew = assignNewIds || isPlaceholderId(rawId);
    if (forceNew) {
      const newId = nextId(used);
      if (rawId && !isPlaceholderId(rawId)) idMap.set(rawId.toUpperCase(), newId);
      const item = normalizeItem({ ...r, id: newId, ticket_id: undefined });
      newItems.push(item);
      added++;
      if (!dry) map.set(item.id, item);
    } else {
      const n = normalizeItem(r), l = map.get(n.id);
      if (!l) { added++; newItems.push(n); if (!dry) map.set(n.id, n); }
      else if (n.updated_at > l.updated_at) { updated++; if (!dry) map.set(n.id, n); }
    }
  });

  if (!dry && idMap.size) {
    newItems.forEach(it => {
      if (it.parent_id && idMap.has(it.parent_id)) it.parent_id = idMap.get(it.parent_id);
      if (it.depends_on.length) it.depends_on = [...new Set(it.depends_on.map(d => idMap.get(d) || d))];
    });
  }
  if (!dry) state.items = [...map.values()];
  return { added, updated, newIds: newItems.map(i => i.id) };
}
function buildTicketMarkdown(it, { includeNote = false } = {}) {
  const ac = it.acceptance_criteria.length ? it.acceptance_criteria.map(a => '- ' + a).join('\n') : '- (keine definiert)';
  const parts = [
    `# ${includeNote ? '' : 'Aufgabe '}${it.id}: ${it.title}`,
    '',
    `**Scope:** ${APP_LABEL[it.app_tag] || it.app_tag.toLowerCase()}${it.area ? ' / ' + it.area : ''}`,
    `**Priorität:** ${PR_LABEL[it.priority]} | **Typ:** ${ISSUE_TYPE_LABEL[it.issue_type] || 'Feature'} | **Status:** ${ST_LABEL[it.status]}${it.created_at ? ' | **Erfassungsdatum:** ' + formatDateDe(it.created_at) : ''}`,
    '',
    '## Beschreibung',
    it.description || '-',
    '',
    '## Akzeptanzkriterien',
    ac,
    '',
    '## Handover-Spezifikation',
    it.handover_spec || '-'
  ];
  if (includeNote) {
    parts.push('', '## Umsetzungsnotiz', it.completion_note || '-', '', '## Anwenderanleitung', it.user_guide || '-');
  }
  return parts.join('\n') + '\n';
}
function buildPrompt(it) {
  return buildTicketMarkdown(it, { includeNote: false });
}
const LS_TEST_KEY = 'forge_test_cases_v1';
function loadTestStore() {
  try { const j = JSON.parse(localStorage.getItem(LS_TEST_KEY)); return j && typeof j === 'object' ? j : {}; } catch { return {}; }
}
function saveTestStore(store) {
  try { localStorage.setItem(LS_TEST_KEY, JSON.stringify(store)); } catch (e) { console.warn(e); }
}
function getTicketTests(id) {
  const entry = loadTestStore()[id];
  return Array.isArray(entry?.cases) ? entry.cases : null;
}
function setTicketTests(id, cases) {
  const store = loadTestStore();
  store[id] = { updated_at: nowIso(), cases };
  saveTestStore(store);
}
function splitStepExpected(line) {
  const m = line.match(/^(.+?)\s*(?:→|->|=>)\s*(.+)$/);
  return m ? { step: m[1].trim(), expected: m[2].trim() } : { step: line.trim(), expected: '' };
}
function deriveTestCases(it) {
  const cases = [];
  const pushCase = (c) => {
    const id = 'TC-' + String(cases.length + 1).padStart(2, '0');
    cases.push({
      id,
      category: c.category || 'Anleitung',
      title: String(c.title || 'Testfall').trim(),
      precondition: String(c.precondition || '').trim(),
      steps: Array.isArray(c.steps) ? c.steps.map(s => String(s).trim()).filter(Boolean) : [],
      expected: String(c.expected || '').trim(),
      done: false
    });
  };

  const guide = String(it.user_guide || '').replace(/\r\n?/g, '\n').trim();
  if (guide) {
    const groups = [];
    let cur = { title: 'Anwenderanleitung prüfen', steps: [], expected: [] };
    for (const raw of guide.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      const h = line.match(/^#{1,4}\s+(.+)$/);
      if (h) {
        if (cur.steps.length) groups.push(cur);
        cur = { title: h[1].trim(), steps: [], expected: [] };
        continue;
      }
      const li = line.match(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/);
      if (li) {
        const { step, expected } = splitStepExpected(li[1]);
        cur.steps.push(step);
        if (expected) cur.expected.push(expected);
      } else if (!cur.steps.length && !/^```/.test(line)) {
        const { step, expected } = splitStepExpected(line);
        cur.steps.push(step);
        if (expected) cur.expected.push(expected);
      }
    }
    if (cur.steps.length) groups.push(cur);
    groups.forEach(g => pushCase({
      category: 'Anleitung',
      title: g.title,
      precondition: it.app_tag ? `App „${APP_LABEL[it.app_tag] || it.app_tag}“ ist geöffnet.` : '',
      steps: g.steps,
      expected: g.expected.length ? g.expected.join('; ') : 'Ablauf entspricht der Anwenderanleitung ohne Fehler.'
    }));
  }

  const acs = Array.isArray(it.acceptance_criteria) ? it.acceptance_criteria : [];
  acs.forEach(ac => {
    const clean = String(ac || '').replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, '').trim();
    if (!clean) return;
    pushCase({
      category: 'Akzeptanz',
      title: clean,
      steps: [guide ? 'Aktion gemäß Anwenderanleitung durchführen.' : 'Betroffene Funktion im UI aufrufen und ausführen.'],
      expected: clean
    });
  });

  const edgeSrc = `${it.handover_spec || ''}\n${it.description || ''}`.replace(/\r\n?/g, '\n');
  const edgeRx = /\b(fehler|error|ungültig|leer|offline|fallback|limit|validier|edge|grenz|timeout|duplikat|abbrechen)\b/i;
  let edgeCount = 0;
  for (const raw of edgeSrc.split('\n')) {
    if (edgeCount >= 5) break;
    const li = raw.trim().match(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/);
    if (!li) continue;
    const txt = li[1].trim();
    if (!edgeRx.test(txt)) continue;
    if (cases.some(c => c.title.toLowerCase() === txt.toLowerCase())) continue;
    const { step, expected } = splitStepExpected(txt);
    pushCase({
      category: 'Randfall',
      title: step,
      steps: [`Rand-/Fehlerbedingung herstellen: ${step}`],
      expected: expected || 'System reagiert kontrolliert ohne Absturz oder Datenverlust.'
    });
    edgeCount++;
  }
  return cases;
}
function buildTestCasesMarkdown(it, cases) {
  const lines = [`# Testfälle ${it.id}: ${it.title || '(ohne Titel)'}`, ''];
  if (!cases.length) {
    lines.push('- (keine Testfälle vorhanden)');
    return lines.join('\n') + '\n';
  }
  cases.forEach(c => {
    lines.push(`- [${c.done ? 'x' : ' '}] **${c.id}** [${c.category}] ${c.title}`);
    if (c.precondition) lines.push(`  - *Vorbedingung:* ${c.precondition}`);
    if (c.steps.length) {
      lines.push('  - *Schritte:*');
      c.steps.forEach((s, i) => lines.push(`    ${i + 1}. ${s}`));
    }
    if (c.expected) lines.push(`  - *Erwartet:* ${c.expected}`);
  });
  return lines.join('\n') + '\n';
}
function parseTicketMarkdown(md) {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
  const res = {};
  const metaLines = [];
  let inCode = false;
  let curSec = null;
  const sections = {};
  const secKey = h => {
    const k = h.trim().replace(/\s*\([^)]*\)\s*$/, '').toLowerCase();
    if (/^(beschreibung|description)$/.test(k)) return 'description';
    if (/^(akzeptanzkriterien|acceptance\s*criteria)$/.test(k)) return 'acceptance_criteria';
    if (/^(handover-?spezifikation|handover-?spec|spezifikation|spec)$/.test(k)) return 'handover_spec';
    if (/^(umsetzungsnotiz(?:en)?|completion\s*note|fertigstellungskommentar)$/.test(k)) return 'completion_note';
    if (/^(anwenderanleitung|benutzeranleitung|anleitung|user\s*guide)$/.test(k)) return 'user_guide';
    return null;
  };
  for (const raw of lines) {
    if (/^```/.test(raw.trim())) {
      inCode = !inCode;
      if (curSec) sections[curSec].push(raw);
      continue;
    }
    if (!inCode) {
      const h1 = raw.match(/^#\s+(.+)$/);
      if (h1 && !curSec && res.title === undefined) {
        let t = h1[1].trim().replace(/^Aufgabe\s+/i, '');
        const idMatch = t.match(/^((?:BL|EP)-(?:\d+|XX)|NEU|<ID>)\s*:\s*(.+)$/i);
        res.title = idMatch ? idMatch[2].trim() : t;
        continue;
      }
      const h2 = raw.match(/^##\s+(.+)$/);
      if (h2) {
        const mapped = secKey(h2[1]);
        if (mapped) {
          curSec = mapped;
          sections[curSec] = sections[curSec] || [];
          continue;
        }
      }
    }
    if (curSec) sections[curSec].push(raw);
    else metaLines.push(raw);
  }
  const findByLabel = (val, arr, labels) => {
    const v = val.trim().replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
    return arr.find(k => k.toLowerCase() === v || (labels && labels[k].toLowerCase() === v));
  };
  const mapStatus = val => {
    const direct = findByLabel(val, STATUSES, ST_LABEL);
    if (direct) return direct;
    const v = val.trim().replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();
    if (/^(umgesetzt|fertig|abgeschlossen|erledigt|done)$/.test(v)) return 'DONE';
    if (/^(in\s*arbeit|in_progress|wip)$/.test(v)) return 'IN_PROGRESS';
    if (/^(offen|open|todo)$/.test(v)) return 'OPEN';
    return null;
  };
  for (const line of metaLines) {
    for (const part of line.split('|')) {
      const m = part.match(/^\s*(?:[-*]\s+)?(?:\*\*|__)?([^*:_\n]+?)(?:\*\*|__)?\s*:\s*(?:\*\*|__)?\s*(.+?)\s*(?:\*\*|__)?\s*$/);
      if (!m) continue;
      const k = m[1].trim().toLowerCase();
      const v = m[2].replace(/\*\*|__/g, '').trim();
      if (!v || v === '-' || v === '–') continue;
      if (k === 'scope') {
        const [a, ...rest] = v.split('/').map(s => s.trim());
        const app = findByLabel(a, APP_TAGS);
        if (app) res.app_tag = app;
        if (rest.length) res.area = rest.join(' / ');
      } else if (k === 'app' || k === 'app_tag') {
        const app = findByLabel(v, APP_TAGS);
        if (app) res.app_tag = app;
      } else if (k === 'bereich' || k === 'area') {
        res.area = v;
      } else if (k === 'priorität' || k === 'priority' || k === 'prio') {
        const p = findByLabel(v, PRIOS, PR_LABEL);
        if (p) res.priority = p;
      } else if (k === 'typ' || k === 'type' || k === 'issue_type' || k === 'issue type') {
        const tp = findByLabel(v, ISSUE_TYPES, ISSUE_TYPE_LABEL) || (/^(fehler|fix)$/i.test(v) ? 'BUG' : null);
        if (tp) res.issue_type = tp;
      } else if (k === 'status') {
        const st = mapStatus(v);
        if (st) res.status = st;
      } else if (k === 'hauptticket' || k === 'hauptticket-id' || k === 'parent' || k === 'parent_id') {
        res.parent_id = v.toUpperCase();
      } else if (k === 'abhängig von' || k === 'voraussetzungen' || k === 'depends_on' || k === 'depends on') {
        res.depends_on = v.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
      } else if (k === 'erfassungsdatum' || k === 'datum' || k === 'erstellt am' || k === 'created_at') {
        const ds = parseDateInput(v);
        if (ds) res.created_at = resolveCreatedAtInput(ds, null);
      }
    }
  }
  const cleanText = arr => {
    const t = arr.join('\n').replace(/^\n+|\n+$/g, '').replace(/\n+---+\s*$/, '').trim();
    return t === '-' || t === '–' ? '' : t;
  };
  if (sections.description) res.description = cleanText(sections.description);
  if (sections.handover_spec) res.handover_spec = cleanText(sections.handover_spec);
  if (sections.completion_note) res.completion_note = cleanText(sections.completion_note);
  if (sections.user_guide) res.user_guide = cleanText(sections.user_guide);
  if (sections.acceptance_criteria) {
    res.acceptance_criteria = sections.acceptance_criteria
      .map(l => l.trim().replace(/^(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?/, '').trim())
      .filter(l => l && l !== '-' && !/^\(keine definiert\)$/i.test(l));
  }
  return res;
}
function exportJson() { return JSON.stringify({ app: 'forge', exported_at: nowIso(), items: live() }, null, 2); }

/* ---------- UI Helfer ---------- */
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); try { t.popover = 'manual'; t.hidePopover(); t.showPopover(); } catch (e) {} clearTimeout(toast._t); toast._t = setTimeout(() => { t.classList.add('hidden'); try { t.hidePopover(); } catch (e) {} }, 3500); }
async function copyText(txt, msg) { try { await navigator.clipboard.writeText(txt); toast(msg || 'Kopiert'); } catch (e) { prompt('Kopieren:', txt); } }
function download(name, txt) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }

function appBadge(tag) {
  const st = (APP_STYLE[tag] || APP_STYLE.Shared).badge;
  const label = APP_LABEL[tag] || String(tag || '').toLowerCase();
  return `<span class="px-1.5 py-0.2 rounded border text-[11px] font-medium shrink-0 ${st}">${esc(label)}</span>`;
}
function typeBadge(type) {
  const t = ISSUE_TYPES.includes(type) ? type : 'FEATURE';
  const st = ISSUE_TYPE_STYLE[t] || ISSUE_TYPE_STYLE.FEATURE;
  const label = ISSUE_TYPE_LABEL[t] || 'Feature';
  const ic = t === 'BUG' ? icon('bug', 'w-3 h-3') : t === 'EPIC' ? icon('layers', 'w-3 h-3') : '';
  return `<span class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded border text-[11px] font-medium shrink-0 ${st}">${ic}${esc(label)}</span>`;
}
function belongsToEpic(item, epicId, byId) {
  let cur = item;
  const seen = new Set();
  while (cur && !seen.has(cur.id)) {
    if (cur.id === epicId) return true;
    seen.add(cur.id);
    cur = cur.parent_id ? byId.get(cur.parent_id) : null;
  }
  return false;
}
function filteredBase() {
  const q = ui.q.toLowerCase();
  const byId = ui.epic ? new Map(live().map(x => [x.id, x])) : null;
  return live().filter(i => {
    if (ui.prio && i.priority !== ui.prio) return false;
    if (ui.epic && !belongsToEpic(i, ui.epic, byId)) return false;
    if (!ui.types.has(i.issue_type)) return false;
    if (ui.date || ui.month || ui.year) {
      const ds = toLocalDateStr(i.created_at);
      if (!ds) return false;
      if (ui.date && ds !== ui.date) return false;
      if (ui.year && ds.slice(0, 4) !== ui.year) return false;
      if (ui.month && ds.slice(5, 7) !== ui.month) return false;
    }
    if (q && !(i.id + ' ' + i.title + ' ' + i.description + ' ' + i.area).toLowerCase().includes(q)) return false;
    return true;
  });
}
function filtered() {
  return filteredBase().filter(i => ui.app === 'Alle' || i.app_tag === ui.app)
    .sort((a, b) => PRIOS.indexOf(a.priority) - PRIOS.indexOf(b.priority) || b.updated_at.localeCompare(a.updated_at));
}
function card(i) {
  const idx = STATUSES.indexOf(i.status);
  const allLive = live();
  const byId = new Map(allLive.map(x => [x.id, x]));
  const isEpic = i.issue_type === 'EPIC' || /^EP-\d+$/i.test(i.id);
  const openBlockers = (i.depends_on || []).filter(d => { const t = byId.get(d); return t && t.status !== 'DONE'; });
  const children = allLive.filter(c => c.parent_id === i.id);
  const childCount = children.length;
  const childDone = children.filter(c => c.status === 'DONE').length;
  const parentItem = i.parent_id ? byId.get(i.parent_id) : null;
  const parentIsEpic = parentItem && (parentItem.issue_type === 'EPIC' || /^EP-\d+$/i.test(parentItem.id));
  const parentLabel = parentItem ? `${i.parent_id} · ${parentItem.title}` : i.parent_id;
  const badges = [
    i.parent_id ? `<button type="button" data-jump="${esc(i.parent_id)}" title="${esc(parentLabel)}" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded max-w-[min(230px,100%)] min-w-0 ${parentIsEpic ? 'bg-fuchsia-950/60 text-fuchsia-300 border border-fuchsia-800/50 hover:bg-fuchsia-900/60' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}">${icon(parentIsEpic ? 'layers' : 'cornerDownRight', 'w-3 h-3 shrink-0')}<span class="truncate">${esc(parentLabel)}</span></button>` : '',
    childCount ? `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded max-w-full ${isEpic ? 'bg-fuchsia-950/70 text-fuchsia-300 border border-fuchsia-800/50' : 'bg-amber-950/70 text-amber-300'}">${icon(isEpic ? 'layers' : 'box', 'w-3 h-3 shrink-0')}${childDone}/${childCount} ${isEpic ? 'Tickets' : 'Sub'}</span>` : '',
    openBlockers.length ? `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded max-w-full min-w-0 break-words [overflow-wrap:anywhere] bg-red-950/80 text-red-300">${icon('lock', 'w-3 h-3 shrink-0')}<span>${esc(openBlockers.join(', '))}</span></span>` : ''
  ].filter(Boolean).join(' ');

  const isToday = !!i.created_at && toLocalDateStr(i.created_at) === toLocalDateStr(nowIso());
  const isSel = ui.bulk && ui.selected.has(i.id);
  const cardBorder = isSel
    ? 'border-amber-500 bg-amber-950/20 ring-1 ring-amber-500/40'
    : isEpic
      ? 'border-fuchsia-500/50 border-l-4 border-l-fuchsia-400 bg-fuchsia-950/15 hover:bg-fuchsia-950/25'
      : isToday
        ? 'border-amber-500/50 bg-amber-950/15 hover:bg-amber-950/25'
        : 'border-border bg-card hover:bg-cardHover';
  const progressPct = childCount ? Math.round((childDone / childCount) * 100) : 0;

  return `<div class="${cardBorder} border rounded p-2 text-sm cursor-pointer transition-colors min-w-0 max-w-full" draggable="${ui.bulk ? 'false' : 'true'}" data-id="${esc(i.id)}">
    <div class="flex justify-between items-center gap-1.5 text-xs min-w-0">
      <div class="flex items-center gap-1.5 flex-1 min-w-0">
        ${ui.bulk ? `<input type="checkbox" ${isSel ? 'checked' : ''} aria-label="${esc(i.id)} auswählen" class="accent-amber-500 w-3.5 h-3.5 shrink-0 cursor-pointer">` : ''}
        <span class="${isEpic ? 'text-fuchsia-300 font-semibold' : 'text-zinc-500'} font-mono shrink-0">${esc(i.id)}</span>
        ${appBadge(i.app_tag)}
        ${typeBadge(i.issue_type)}
        ${i.area ? `<span class="text-zinc-500 truncate min-w-0">${esc(i.area)}</span>` : ''}
      </div>
      <span class="${PR_COLOR[i.priority]} shrink-0">${PR_LABEL[i.priority]}</span>
    </div>
    <div class="${isEpic ? 'font-semibold text-zinc-100' : 'font-medium'} my-1 break-words [overflow-wrap:anywhere]">${esc(i.title)}</div>
    ${isEpic && childCount ? `<div class="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden mb-1.5" title="${childDone} von ${childCount} erledigt (${progressPct}%)"><div class="h-full ${progressPct === 100 ? 'bg-emerald-400' : 'bg-fuchsia-400'} transition-all" style="width:${progressPct}%"></div></div>` : ''}
    ${badges ? `<div class="flex flex-wrap gap-1 text-[11px] mb-1.5 min-w-0">${badges}</div>` : ''}
    <div class="flex flex-wrap justify-between items-center gap-1 mt-1">
      ${isToday
        ? `<span class="inline-flex items-center gap-1.5 text-[11px]"><span class="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium">Heute</span><span class="text-zinc-400">${esc(formatDateDe(i.created_at))}</span></span>`
        : `<span class="text-[11px] text-zinc-500">${esc(formatDateDe(i.created_at))}</span>`}
      <div class="flex gap-1">
        ${ui.bulk
          ? `<button type="button" data-open-ticket="1" title="Ticket öffnen" class="px-2 py-0.5 text-[11px] border border-border rounded text-zinc-400 hover:text-zinc-100 hover:bg-cardHover">Öffnen</button>`
          : `<button data-mv="-1" ${idx === 0 ? 'disabled' : ''} class="inline-flex items-center justify-center px-1.5 py-0.5 border border-border rounded disabled:opacity-30 hover:bg-cardHover" aria-label="Vorheriger Status">${icon('arrowLeft', 'w-3.5 h-3.5')}</button>
        <button data-mv="1" ${idx === STATUSES.length - 1 ? 'disabled' : ''} class="inline-flex items-center justify-center px-1.5 py-0.5 border border-border rounded disabled:opacity-30 hover:bg-cardHover" aria-label="Nächster Status">${icon('arrowRight', 'w-3.5 h-3.5')}</button>`}
      </div>
    </div></div>`;
}
function renderBulkBar(visibleItems) {
  const bar = $('#bulkBar');
  if (!bar) return;
  if (!ui.bulk) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }
  const prevStatus = $('#bulkStatus')?.value || '';
  const prevPrio = $('#bulkPrio')?.value || '';
  const prevType = $('#bulkType')?.value || '';
  const prevApp = $('#bulkApp')?.value || '';
  const prevArea = $('#bulkArea')?.value || '';

  const selCount = ui.selected.size;
  const visCount = visibleItems.length;
  const allVisSelected = visCount > 0 && visibleItems.every(i => ui.selected.has(i.id));
  const dis = selCount === 0 ? 'disabled' : '';
  const groupOpts = [
    {
      label: 'Nach Status (Spalte)',
      items: STATUSES.map(s => ({ val: `status:${s}`, text: `${ST_LABEL[s]}`, count: visibleItems.filter(i => i.status === s).length }))
    },
    {
      label: 'Nach App',
      items: APP_TAGS.map(a => ({ val: `app:${a}`, text: `${APP_LABEL[a] || a}`, count: visibleItems.filter(i => i.app_tag === a).length }))
    },
    {
      label: 'Nach Typ',
      items: ISSUE_TYPES.map(t => ({ val: `type:${t}`, text: `${ISSUE_TYPE_LABEL[t]}`, count: visibleItems.filter(i => i.issue_type === t).length }))
    },
    {
      label: 'Nach Priorität',
      items: PRIOS.map(p => ({ val: `prio:${p}`, text: `${PR_LABEL[p]}`, count: visibleItems.filter(i => i.priority === p).length }))
    }
  ].map(g => `<optgroup label="${esc(g.label)}">${g.items.map(o => `<option value="${esc(o.val)}" ${o.count === 0 ? 'disabled' : ''}>${esc(o.text)} (${o.count})</option>`).join('')}</optgroup>`).join('');

  bar.classList.remove('hidden');
  bar.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 text-xs min-w-0">
      <div class="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
        <span class="font-semibold text-amber-400 mr-0.5 shrink-0">${selCount} ausgewählt</span>
        <button type="button" id="bulkSelectAll" ${visCount === 0 ? 'disabled' : ''} class="px-2 py-1 rounded border border-border bg-bg hover:bg-cardHover disabled:opacity-40 max-w-full">${allVisSelected ? 'Sichtbare abwählen' : `Alle sichtbaren (${visCount})`}</button>
        <select id="bulkQuickSelect" ${visCount === 0 ? 'disabled' : ''} class="px-2 py-1 rounded border border-border bg-bg hover:bg-cardHover disabled:opacity-40 max-w-full min-w-0" title="Gruppe zur Auswahl hinzufügen">
          <option value="">+ Gruppe auswählen…</option>
          ${groupOpts}
        </select>
        <button type="button" id="bulkClear" ${dis} class="px-2 py-1 rounded border border-border bg-bg hover:bg-cardHover disabled:opacity-40">Keine</button>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 shrink-0">
        <button type="button" id="bulkDelete" ${dis} class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-red-800/70 bg-red-950/60 text-red-300 hover:bg-red-900/60 disabled:opacity-40">${icon('trash', 'w-3.5 h-3.5')}<span>Löschen</span></button>
        <button type="button" id="bulkExit" class="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-border bg-bg text-zinc-300 hover:bg-cardHover">${icon('x', 'w-3.5 h-3.5')}<span>Beenden</span></button>
      </div>
    </div>
    <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 text-xs min-w-0">
      <select id="bulkStatus" ${dis} class="w-full sm:w-auto min-w-0 bg-bg border border-border rounded px-2 py-1.5 disabled:opacity-40" title="Neuer Status">
        <option value="">Status…</option>
        ${STATUSES.map(s => `<option value="${s}" ${prevStatus === s ? 'selected' : ''}>${ST_LABEL[s]}</option>`).join('')}
      </select>
      <select id="bulkPrio" ${dis} class="w-full sm:w-auto min-w-0 bg-bg border border-border rounded px-2 py-1.5 disabled:opacity-40" title="Neue Priorität">
        <option value="">Prio…</option>
        ${PRIOS.map(p => `<option value="${p}" ${prevPrio === p ? 'selected' : ''}>${PR_LABEL[p]}</option>`).join('')}
      </select>
      <select id="bulkType" ${dis} class="w-full sm:w-auto min-w-0 bg-bg border border-border rounded px-2 py-1.5 disabled:opacity-40" title="Neuer Typ">
        <option value="">Typ…</option>
        ${ISSUE_TYPES.map(t => `<option value="${t}" ${prevType === t ? 'selected' : ''}>${ISSUE_TYPE_LABEL[t]}</option>`).join('')}
      </select>
      <select id="bulkApp" ${dis} class="w-full sm:w-auto min-w-0 bg-bg border border-border rounded px-2 py-1.5 disabled:opacity-40" title="Neue App">
        <option value="">App…</option>
        ${APP_TAGS.map(a => `<option value="${a}" ${prevApp === a ? 'selected' : ''}>${APP_LABEL[a] || a}</option>`).join('')}
      </select>
      <input id="bulkArea" type="text" value="${esc(prevArea)}" ${dis} placeholder="Bereich…" class="col-span-2 sm:col-span-1 w-full sm:w-32 min-w-0 bg-bg border border-border rounded px-2 py-1.5 disabled:opacity-40" title="Neuer Bereich (leer lassen = unverändert)">
      <button type="button" id="bulkApply" ${dis} class="col-span-2 sm:col-span-1 sm:ml-auto px-3 py-1.5 rounded bg-amber-500 text-black font-medium hover:bg-amber-400 disabled:opacity-40">Anwenden</button>
    </div>`;

  $('#bulkSelectAll').onclick = () => {
    if (allVisSelected) visibleItems.forEach(i => ui.selected.delete(i.id));
    else visibleItems.forEach(i => ui.selected.add(i.id));
    render();
  };
  $('#bulkQuickSelect').onchange = e => {
    const val = e.target.value;
    if (!val) return;
    const [kind, key] = val.split(':');
    const pred = {
      status: i => i.status === key,
      app: i => i.app_tag === key,
      type: i => i.issue_type === key,
      prio: i => i.priority === key
    }[kind];
    if (pred) visibleItems.filter(pred).forEach(i => ui.selected.add(i.id));
    render();
  };
  $('#bulkClear').onclick = () => { ui.selected.clear(); render(); };
  $('#bulkExit').onclick = () => toggleBulkMode(false);
  $('#bulkDelete').onclick = bulkDeleteSelected;
  $('#bulkApply').onclick = () => {
    const count = bulkUpdateSelected({
      status: $('#bulkStatus').value,
      priority: $('#bulkPrio').value,
      issue_type: $('#bulkType').value,
      app_tag: $('#bulkApp').value,
      area: $('#bulkArea').value
    });
    if (count > 0) {
      if ($('#bulkStatus')) $('#bulkStatus').value = '';
      if ($('#bulkPrio')) $('#bulkPrio').value = '';
      if ($('#bulkType')) $('#bulkType').value = '';
      if ($('#bulkApp')) $('#bulkApp').value = '';
      if ($('#bulkArea')) $('#bulkArea').value = '';
    }
  };
}
function render() {
  pruneSelected();
  const bulkBtn = $('#bulkToggle');
  if (bulkBtn) {
    bulkBtn.className = ui.bulk
      ? 'inline-flex items-center gap-1.5 bg-amber-500 text-black border border-amber-500 rounded px-2.5 py-1 text-sm font-medium'
      : 'inline-flex items-center gap-1.5 bg-card border border-border rounded px-2.5 py-1 text-sm hover:bg-cardHover';
  }
  const years = new Set(live().map(i => toLocalDateStr(i.created_at).slice(0, 4)).filter(Boolean));
  if (ui.year) years.add(ui.year);
  const yearOpts = [...years].sort((a, b) => b.localeCompare(a));
  const fYearEl = $('#fYear');
  if (fYearEl) {
    fYearEl.innerHTML = '<option value="">Jahr</option>' + yearOpts.map(y => `<option value="${y}">${y}</option>`).join('');
    fYearEl.value = ui.year;
  }
  if ($('#fDate')) $('#fDate').value = ui.date;
  if ($('#fMonth')) $('#fMonth').value = ui.month;
  if ($('#fDateClear')) $('#fDateClear').classList.toggle('hidden', !(ui.date || ui.month || ui.year));
  const fEpicEl = $('#fEpic');
  if (fEpicEl) {
    const epics = live()
      .filter(i => i.issue_type === 'EPIC' || /^EP-\d+$/i.test(i.id))
      .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    if (ui.epic && !epics.some(e => e.id === ui.epic)) ui.epic = '';
    fEpicEl.innerHTML = '<option value="">Alle Epics</option>' + epics.map(e => {
      const label = `${e.id}: ${e.title.replace(/^Epic:\s*/i, '')}`;
      return `<option value="${esc(e.id)}">${esc(label)}</option>`;
    }).join('');
    fEpicEl.value = ui.epic;
  }
  const fTypeEl = $('#fType');
  if (fTypeEl) {
    fTypeEl.innerHTML = ISSUE_TYPES.map(t => {
      const on = ui.types.has(t);
      const cls = on ? `${ISSUE_TYPE_STYLE[t]} font-medium` : 'bg-card border-border text-zinc-500 hover:text-zinc-300';
      const ic = t === 'BUG' ? icon('bug', 'w-3 h-3') : t === 'EPIC' ? icon('layers', 'w-3 h-3') : '';
      return `<button type="button" data-type-toggle="${t}" aria-pressed="${on}" class="inline-flex items-center gap-1 px-2 py-1 rounded border text-xs transition ${cls}">${ic}${ISSUE_TYPE_LABEL[t]}</button>`;
    }).join('');
  }

  const baseItems = filteredBase();
  const counts = { Alle: baseItems.length };
  APP_TAGS.forEach(t => { counts[t] = 0; });
  baseItems.forEach(i => { counts[i.app_tag] = (counts[i.app_tag] || 0) + 1; });
  $('#pills').innerHTML = ['Alle', ...APP_TAGS].map(p => {
    const active = ui.app === p;
    const activeCls = p === 'Alle' ? 'bg-amber-500 text-black border-amber-500' : (APP_STYLE[p] || APP_STYLE.Shared).pill;
    const label = p === 'Alle' ? 'Alle' : (APP_LABEL[p] || p.toLowerCase());
    return `<button data-app="${p}" class="px-3 py-1 rounded-full text-xs border whitespace-nowrap ${active ? activeCls + ' font-medium' : 'border-border bg-card text-zinc-300 hover:bg-cardHover'}">${label} <span class="opacity-70">(${counts[p] || 0})</span></button>`;
  }).join('');
  $('#viewToggle').textContent = ui.view === 'board' ? 'Liste' : 'Board';
  const dot = c => `<span class="inline-block w-2 h-2 rounded-full ${c}"></span>`;
  const col = { off: 'bg-zinc-600', ok: 'bg-emerald-500', busy: 'bg-amber-400', err: 'bg-red-500' };
  $('#syncBadges').innerHTML = `${dot(col[ui.sb])}<span class="hidden sm:inline">DB</span> ${dot(col[ui.drive])}<span class="hidden sm:inline">Drive</span>`;
  const items = filtered(), main = $('#main'), tabs = $('#tabs');
  main.classList.toggle('pb-36', ui.bulk);
  const mobile = matchMedia('(max-width:767px)').matches;
  if (ui.view === 'list') {
    tabs.classList.add('hidden');
    const visIds = new Set(items.map(i => i.id));
    const childrenOf = new Map();
    const roots = [];
    items.forEach(i => {
      if (i.parent_id && visIds.has(i.parent_id)) {
        if (!childrenOf.has(i.parent_id)) childrenOf.set(i.parent_id, []);
        childrenOf.get(i.parent_id).push(i);
      } else {
        roots.push(i);
      }
    });
    const renderNode = (it, depth = 0) => {
      const kids = childrenOf.get(it.id) || [];
      const kidsHtml = kids.length ? `<div class="ml-4 sm:ml-6 pl-2.5 border-l-2 border-fuchsia-800/40 space-y-1.5 mt-1.5 min-w-0">${kids.map(k => renderNode(k, depth + 1)).join('')}</div>` : '';
      return `<div class="min-w-0">${card(it)}${kidsHtml}</div>`;
    };
    main.innerHTML = `<div class="space-y-2 min-w-0">${roots.map(r => renderNode(r)).join('') || '<p class="text-zinc-500">Keine Tickets.</p>'}</div>`;
    renderBulkBar(items);
    return;
  }
  const cols = STATUSES;
  tabs.classList.toggle('hidden', !mobile); tabs.classList.toggle('flex', mobile);
  tabs.innerHTML = cols.map(s => `<button data-tab="${s}" class="flex-1 py-2 ${ui.tab === s ? 'border-b-2 border-amber-500 text-amber-400' : 'text-zinc-400'}">${ST_LABEL[s]} (${items.filter(i => i.status === s).length})</button>`).join('');
  const shown = mobile ? [ui.tab] : cols;
  main.innerHTML = `<div class="grid gap-3 min-w-0 ${mobile ? '' : 'grid-cols-3'}">${shown.map(s => {
    const colItems = items.filter(i => i.status === s);
    const colAllSel = colItems.length > 0 && colItems.every(i => ui.selected.has(i.id));
    const colSelBtn = ui.bulk && colItems.length
      ? `<button type="button" data-col-select="${s}" class="text-[11px] px-1.5 py-0.5 rounded border border-border text-zinc-400 hover:text-amber-400 hover:border-amber-500/50">${colAllSel ? 'Keine' : 'Alle'}</button>`
      : '';
    return `<div class="col rounded p-1 min-h-[8rem] min-w-0 w-full" data-col="${s}"><div class="flex items-center justify-between mb-2"><h3 class="text-xs uppercase text-zinc-500">${ST_LABEL[s]} (${colItems.length})</h3>${colSelBtn}</div><div class="space-y-2 min-w-0">${colItems.map(card).join('')}</div></div>`;
  }).join('')}</div>`;
  renderBulkBar(items);
}

/* ---------- Ticket-Modal ---------- */
function renderSimpleMd(src) {
  const inline = s => {
    const codes = [];
    let out = esc(s).replace(/`([^`\n]+)`/g, (_, c) => {
      codes.push(`<code class="bg-[#232733] border border-zinc-700/50 px-1.5 py-0.5 rounded text-zinc-200 text-[0.82em] font-mono break-words [overflow-wrap:anywhere]">${c}</code>`);
      return `\x00C${codes.length - 1}\x00`;
    });
    out = out
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong class="text-zinc-100 font-semibold">$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em class="italic text-zinc-300">$1</em>')
      .replace(/(?<![a-zA-Z0-9_])_([^_\n]+)_(?![a-zA-Z0-9_])/g, '<em class="italic text-zinc-300">$1</em>');
    return out.replace(/\x00C(\d+)\x00/g, (_, i) => codes[+i]);
  };

  const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  let html = '';
  const listStack = [];
  let inCode = false, codeLines = [];

  const closeListsTo = (minIndent = -1, keepSameTag = null) => {
    while (listStack.length) {
      const top = listStack[listStack.length - 1];
      if (top.indent < minIndent) break;
      if (top.indent === minIndent && top.tag === keepSameTag) break;
      html += `</li></${listStack.pop().tag}>`;
    }
  };
  const openList = (tag, indent) => {
    const depth = listStack.length;
    const cls = tag === 'ol'
      ? 'list-decimal pl-5 space-y-1 text-sm text-zinc-300'
      : depth === 0
        ? 'list-disc pl-5 space-y-1.5 text-sm text-zinc-300 my-1.5'
        : depth === 1
          ? 'list-[circle] pl-5 space-y-1 text-sm text-zinc-300 mt-1'
          : 'list-[square] pl-5 space-y-1 text-sm text-zinc-300 mt-1';
    if (depth === 0 && tag === 'ol') html += `<ol class="${cls} my-1.5">`;
    else html += `<${tag} class="${cls}">`;
    listStack.push({ tag, indent, hasLi: false });
  };

  for (const raw of lines) {
    const l = raw.trimEnd();
    if (/^```/.test(l.trim())) {
      if (inCode) {
        html += `<pre class="bg-card border border-border rounded-md p-3 my-2 max-w-full overflow-x-auto text-xs font-mono text-zinc-200 leading-relaxed"><code>${esc(codeLines.join('\n'))}</code></pre>`;
        inCode = false; codeLines = [];
      } else {
        closeListsTo();
        inCode = true; codeLines = [];
      }
      continue;
    }
    if (inCode) { codeLines.push(raw); continue; }

    const listMatch = l.match(/^([ \t]*)([-*+]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      const indent = listMatch[1].replace(/\t/g, '  ').length;
      const tag = /^\d+\./.test(listMatch[2]) ? 'ol' : 'ul';
      closeListsTo(indent, tag);
      const top = listStack[listStack.length - 1];
      if (!top || top.indent < indent) openList(tag, indent);
      else if (top.hasLi) html += '</li>';
      listStack[listStack.length - 1].hasLi = true;
      html += `<li class="leading-relaxed [overflow-wrap:anywhere]">${inline(listMatch[3])}`;
      continue;
    }

    closeListsTo();
    if (/^#{1,4}\s+/.test(l)) {
      const lvl = l.match(/^(#{1,4})\s+/)[1].length;
      const txt = inline(l.slice(lvl + 1));
      const cls = lvl === 1 ? 'text-base font-bold text-zinc-100 mt-3 mb-1.5'
        : lvl === 2 ? 'text-[15px] font-bold text-zinc-100 mt-3.5 mb-1.5'
        : lvl === 3 ? 'text-sm font-semibold text-amber-300 mt-3 mb-1'
        : 'text-sm font-semibold text-zinc-200 mt-2.5 mb-1';
      html += `<h${lvl + 1} class="${cls} [overflow-wrap:anywhere]">${txt}</h${lvl + 1}>`;
    } else if (/^>\s?/.test(l)) {
      html += `<blockquote class="border-l-2 border-zinc-600 pl-3 text-sm text-zinc-400 italic my-1.5 [overflow-wrap:anywhere]">${inline(l.replace(/^>\s?/, ''))}</blockquote>`;
    } else if (/^([-*_])\1{2,}$/.test(l.trim())) {
      html += '<hr class="border-border my-3">';
    } else if (!l.trim()) {
      html += '<div class="h-1.5"></div>';
    } else {
      html += `<p class="text-sm text-zinc-300 leading-relaxed [overflow-wrap:anywhere]">${inline(l)}</p>`;
    }
  }
  if (inCode) html += `<pre class="bg-card border border-border rounded-md p-3 my-2 max-w-full overflow-x-auto text-xs font-mono text-zinc-200 leading-relaxed"><code>${esc(codeLines.join('\n'))}</code></pre>`;
  closeListsTo();
  return html || '<p class="text-sm text-zinc-500 italic">Noch kein Inhalt vorhanden.</p>';
}

function htmlToMd(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walk = (node, depth = 0) => {
    if (node.nodeType === 3) return node.nodeValue.replace(/\s+/g, ' ');
    if (node.nodeType !== 1) return '';
    const tag = node.tagName.toLowerCase();
    if (tag === 'style' || tag === 'script') return '';
    if (tag === 'br') return '\n';
    if (tag === 'pre') return `\n\`\`\`\n${node.textContent.replace(/^\n+|\n+$/g, '')}\n\`\`\`\n`;
    if (tag === 'code') {
      const t = node.textContent.trim();
      return t ? `\`${t}\`` : '';
    }
    const inner = [...node.childNodes].map(c => walk(c, depth)).join('');
    if (tag === 'strong' || tag === 'b') return inner.trim() ? `**${inner.trim()}**` : '';
    if (tag === 'em' || tag === 'i') return inner.trim() ? `*${inner.trim()}*` : '';
    if (/^h[1-4]$/.test(tag)) return `\n${'#'.repeat(+tag[1])} ${inner.trim()}\n`;
    if (tag === 'ul' || tag === 'ol') {
      const items = [...node.children].filter(c => c.tagName.toLowerCase() === 'li');
      return '\n' + items.map((li, i) => {
        const prefix = '  '.repeat(depth) + (tag === 'ol' ? `${i + 1}. ` : '- ');
        const parts = [...li.childNodes].map(c => walk(c, depth + 1)).join('').replace(/\n{2,}/g, '\n').trim();
        return prefix + parts;
      }).join('\n') + '\n';
    }
    if (tag === 'li') return inner;
    if (tag === 'p' || tag === 'div' || tag === 'section' || tag === 'blockquote') {
      const t = inner.trim();
      return t ? (tag === 'blockquote' ? `\n> ${t}\n` : `\n${t}\n`) : '';
    }
    return inner;
  };
  return walk(doc.body).replace(/\n{3,}/g, '\n\n').trim();
}

function attachSmartPaste(textarea) {
  textarea.addEventListener('paste', e => {
    const html = e.clipboardData?.getData('text/html') || '';
    const plain = e.clipboardData?.getData('text/plain') || '';
    const looksLikeMd = /(^|\n)\s*([-*]|\d+\.|#{1,4})\s|`[^`]+`|\*\*[^*]+\*\*/.test(plain);
    const hasRichTags = /<(h[1-6]|ul|ol|li|pre|code|strong|b|em|i)\b/i.test(html);
    if (!hasRichTags || looksLikeMd) return;
    const md = htmlToMd(html);
    if (!md) return;
    e.preventDefault();
    const s = textarea.selectionStart, end = textarea.selectionEnd;
    textarea.value = textarea.value.slice(0, s) + md + textarea.value.slice(end);
    textarea.selectionStart = textarea.selectionEnd = s + md.length;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function openTicket(id, initialMd = '') {
  const isNew = !id;
  const found = isNew ? null : state.items.find(i => i.id === id);
  if (!isNew && !found) return;
  const it = isNew ? normalizeItem({ id: nextId(), app_tag: ui.app !== 'Alle' ? ui.app : 'Forge' }) : { ...found };
  const sel = (n, arr, v, lab) => `<select name="${n}" class="w-full min-w-0 max-w-full bg-bg border border-border rounded px-2.5 py-1.5 text-sm">${arr.map(o => `<option value="${o}" ${o === v ? 'selected' : ''}>${lab ? lab[o] : o}</option>`).join('')}</select>`;
  const inp = 'w-full min-w-0 max-w-full bg-bg border border-border rounded px-2.5 py-1.5 text-sm';
  const lbl = t => `<label class="block text-[11px] uppercase tracking-wide text-zinc-400 mb-1">${t}</label>`;
  const children = isNew ? [] : live().filter(c => c.parent_id === it.id);
  const childDone = children.filter(c => c.status === 'DONE').length;
  const chip = (tid, prefixHtml = '') => {
    const t = live().find(x => x.id === tid);
    const done = t && t.status === 'DONE';
    const stText = t ? ` (${ST_LABEL[t.status] || t.status})` : '';
    return `<button type="button" data-jump="${esc(tid)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-border text-xs max-w-full min-w-0 ${done ? 'text-emerald-400 line-through' : 'text-amber-300'} hover:bg-cardHover text-left">${prefixHtml}<span class="min-w-0 break-words [overflow-wrap:anywhere]">${esc(tid)}${t ? ': ' + esc(t.title) : ''}</span><span class="text-[10px] opacity-70 no-underline shrink-0">${esc(stText)}</span></button>`;
  };
  const childPct = children.length ? Math.round((childDone / children.length) * 100) : 0;
  const linksHtml = isNew ? '' : [
    it.parent_id ? `<div class="space-y-1"><div class="text-[11px] uppercase tracking-wide text-zinc-400">Hauptticket / Epic</div><div class="flex flex-wrap gap-1">${chip(it.parent_id, icon('layers', 'w-3 h-3'))}</div></div>` : '',
    children.length ? `<div class="space-y-1.5"><div class="flex items-center justify-between text-[11px] uppercase tracking-wide text-zinc-400"><span>Untertickets (${childDone}/${children.length} erledigt)</span><span>${childPct}%</span></div><div class="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden"><div class="h-full ${childPct === 100 ? 'bg-emerald-400' : 'bg-fuchsia-400'}" style="width:${childPct}%"></div></div><div class="flex flex-wrap gap-1">${children.map(c => chip(c.id)).join('')}</div></div>` : '',
    (it.depends_on || []).length ? `<div class="space-y-1"><div class="text-[11px] uppercase tracking-wide text-zinc-400">Voraussetzungen</div><div class="flex flex-wrap gap-1">${it.depends_on.map(d => chip(d, icon('lock', 'w-3 h-3'))).join('')}</div></div>` : ''
  ].filter(Boolean).join('');

  const dot = (key, has, cls = 'bg-amber-400') => `<span data-dot="${key}" class="inline-block w-1.5 h-1.5 rounded-full ${cls} ml-1.5 ${has ? '' : 'hidden'}"></span>`;
  const acCount = it.acceptance_criteria.length;
  const savedTests = getTicketTests(it.id);
  const testCount = savedTests ? savedTests.length : 0;
  const tabBtn = (key, label, badge = '') => `<button type="button" data-tab="${key}" class="t-tab px-3 py-2 text-sm whitespace-nowrap border-b-2 border-transparent text-zinc-400 hover:text-zinc-200 flex items-center">${label}${badge}</button>`;

  $('#ticketBody').innerHTML = `<form id="tForm" class="flex flex-col h-full min-h-0 min-w-0">
    <div class="px-4 sm:px-6 pt-3 pb-3 border-b border-border shrink-0 space-y-2 min-w-0">
      <div class="flex items-start justify-between gap-2 min-w-0">
        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <b class="text-amber-400 font-mono text-sm shrink-0">${esc(it.id)}</b>
          <span id="tAppBadge">${appBadge(it.app_tag)}</span>
          <span id="tTypeBadge">${typeBadge(it.issue_type)}</span>
          ${isNew ? '<span class="text-xs px-2 py-0.5 rounded bg-bg border border-border text-zinc-400">Neues Ticket</span>' : `<span class="text-xs px-2 py-0.5 rounded bg-bg border border-border text-zinc-300">${esc(ST_LABEL[it.status] || it.status)}</span>`}
        </div>
        <button type="button" data-close="dlgTicket" class="text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-cardHover inline-flex items-center justify-center shrink-0" aria-label="Schließen">${icon('x', 'w-4 h-4')}</button>
      </div>
      <input name="title" required value="${esc(it.title === '(ohne Titel)' ? '' : it.title)}" placeholder="Titel" class="w-full min-w-0 max-w-full bg-bg border border-border rounded px-3 py-2 text-base font-medium">
    </div>

    <div class="flex-1 min-h-0 min-w-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
      <div class="shrink-0 md:flex-1 md:min-h-0 min-w-0 flex flex-col p-3 sm:p-5 md:overflow-hidden">
        <div class="flex gap-1 border-b border-border mb-3 overflow-x-auto shrink-0 min-w-0 max-w-full" style="touch-action:pan-x pan-y">
          ${tabBtn('desc', 'Beschreibung', dot('desc', !!it.description.trim()))}
          ${tabBtn('ac', 'Akzeptanzkriterien', `<span class="ml-1.5 text-xs px-1.5 py-0.2 rounded bg-bg border border-border text-zinc-300 ${acCount ? '' : 'hidden'}">${acCount}</span>`)}
          ${tabBtn('spec', 'Handover-Spec', dot('spec', !!it.handover_spec.trim()))}
          ${tabBtn('note', 'Umsetzungsnotiz', dot('note', !!it.completion_note.trim(), 'bg-emerald-400'))}
          ${tabBtn('guide', 'Anwenderanleitung', dot('guide', !!it.user_guide.trim(), 'bg-sky-400'))}
          ${tabBtn('tests', 'Testfälle', `<span id="testsTabBadge" class="ml-1.5 text-xs px-1.5 py-0.2 rounded bg-bg border border-border text-zinc-300 ${testCount ? '' : 'hidden'}">${testCount}</span>`)}
        </div>

        <div data-panel="desc" class="t-panel shrink-0 md:flex-1 md:min-h-0 min-w-0 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5 shrink-0">
            <span class="text-xs text-zinc-400">Markdown-Beschreibung</span>
            <button type="button" id="descModeBtn" class="text-xs px-2 py-0.5 rounded border border-border text-zinc-300 hover:bg-cardHover">Vorschau</button>
          </div>
          <textarea name="description" placeholder="Beschreibung des Tickets (Markdown)…" class="w-full min-w-0 flex-1 min-h-[14rem] md:min-h-0 bg-bg border border-border rounded p-3 font-mono text-sm leading-relaxed resize-none">${esc(it.description)}</textarea>
          <div id="descPreview" tabindex="-1" class="hidden flex-1 min-h-[14rem] min-w-0 max-w-full md:min-h-0 bg-bg border border-border rounded p-3 sm:p-4 overflow-y-auto overflow-x-hidden space-y-1 [overflow-wrap:anywhere] focus:outline-none"></div>
        </div>
        <div data-panel="ac" class="t-panel hidden shrink-0 md:flex-1 md:min-h-0 min-w-0 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2 shrink-0">
            <span class="text-xs text-zinc-400">Kriterienliste</span>
            <div class="flex items-center gap-1.5">
              <button type="button" id="acModeBtn" class="text-xs px-2 py-0.5 rounded border border-border text-zinc-300 hover:bg-cardHover">Rohtext</button>
              <button type="button" id="acPreviewBtn" class="text-xs px-2 py-0.5 rounded border border-border text-zinc-300 hover:bg-cardHover">Vorschau</button>
            </div>
          </div>
          <div id="acListWrap" class="shrink-0 md:flex-1 md:min-h-0 min-w-0 flex flex-col">
            <ul id="acList" tabindex="-1" class="flex-1 min-h-[12rem] min-w-0 md:min-h-0 overflow-y-auto overflow-x-hidden space-y-1.5 pr-0.5 focus:outline-none"></ul>
            <div class="mt-2 flex gap-2 shrink-0 min-w-0">
              <input id="acNewInput" type="text" placeholder="Neues Kriterium hinzufügen…" class="flex-1 min-w-0 bg-bg border border-border rounded px-3 py-1.5 text-sm">
              <button type="button" id="acAddBtn" class="inline-flex items-center justify-center px-3 py-1.5 rounded border border-border text-sm text-amber-300 hover:bg-cardHover shrink-0" aria-label="Kriterium hinzufügen">${icon('plus', 'w-4 h-4')}</button>
            </div>
          </div>
          <textarea name="ac" placeholder="- Kriterium 1&#10;- Kriterium 2" class="hidden w-full min-w-0 flex-1 min-h-[14rem] md:min-h-0 bg-bg border border-border rounded p-3 font-mono text-sm leading-relaxed resize-none">${esc(it.acceptance_criteria.join('\n'))}</textarea>
          <div id="acPreview" tabindex="-1" class="hidden flex-1 min-h-[14rem] min-w-0 max-w-full md:min-h-0 bg-bg border border-border rounded p-3 sm:p-4 overflow-y-auto overflow-x-hidden space-y-1 [overflow-wrap:anywhere] focus:outline-none"></div>
        </div>
        <div data-panel="spec" class="t-panel hidden shrink-0 md:flex-1 md:min-h-0 min-w-0 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5 shrink-0">
            <span class="text-xs text-zinc-400">Markdown-Spezifikation</span>
            <button type="button" id="specModeBtn" class="text-xs px-2 py-0.5 rounded border border-border text-zinc-300 hover:bg-cardHover">Vorschau</button>
          </div>
          <textarea name="handover_spec" placeholder="Handover-Spec (Markdown)…" class="w-full min-w-0 flex-1 min-h-[14rem] md:min-h-0 bg-bg border border-border rounded p-3 font-mono text-sm leading-relaxed resize-none">${esc(it.handover_spec)}</textarea>
          <div id="specPreview" tabindex="-1" class="hidden flex-1 min-h-[14rem] min-w-0 max-w-full md:min-h-0 bg-bg border border-border rounded p-3 sm:p-4 overflow-y-auto overflow-x-hidden space-y-1 [overflow-wrap:anywhere] focus:outline-none"></div>
        </div>
        <div data-panel="note" class="t-panel hidden shrink-0 md:flex-1 md:min-h-0 min-w-0 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5 shrink-0">
            <span class="text-xs text-zinc-400">Markdown-Umsetzungsnotiz</span>
            <button type="button" id="noteModeBtn" class="text-xs px-2 py-0.5 rounded border border-border text-zinc-300 hover:bg-cardHover">Vorschau</button>
          </div>
          <textarea name="completion_note" placeholder="Fertigstellungskommentar / Umsetzungsnotizen (Markdown)…" class="w-full min-w-0 flex-1 min-h-[14rem] md:min-h-0 bg-bg border border-emerald-900/60 rounded p-3 font-mono text-sm leading-relaxed resize-none">${esc(it.completion_note)}</textarea>
          <div id="notePreview" tabindex="-1" class="hidden flex-1 min-h-[14rem] min-w-0 max-w-full md:min-h-0 bg-bg border border-emerald-900/60 rounded p-3 sm:p-4 overflow-y-auto overflow-x-hidden space-y-1 [overflow-wrap:anywhere] focus:outline-none"></div>
        </div>
        <div data-panel="guide" class="t-panel hidden shrink-0 md:flex-1 md:min-h-0 min-w-0 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5 shrink-0">
            <span class="text-xs text-zinc-400">Markdown-Anwenderanleitung</span>
            <button type="button" id="guideModeBtn" class="text-xs px-2 py-0.5 rounded border border-border text-zinc-300 hover:bg-cardHover">Vorschau</button>
          </div>
          <textarea name="user_guide" placeholder="Anwenderanleitung für die neue Funktionalität (Markdown)…" class="w-full min-w-0 flex-1 min-h-[14rem] md:min-h-0 bg-bg border border-sky-900/60 rounded p-3 font-mono text-sm leading-relaxed resize-none">${esc(it.user_guide)}</textarea>
          <div id="guidePreview" tabindex="-1" class="hidden flex-1 min-h-[14rem] min-w-0 max-w-full md:min-h-0 bg-bg border border-sky-900/60 rounded p-3 sm:p-4 overflow-y-auto overflow-x-hidden space-y-1 [overflow-wrap:anywhere] focus:outline-none"></div>
        </div>
        <div data-panel="tests" class="t-panel hidden shrink-0 md:flex-1 md:min-h-0 min-w-0 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2 shrink-0 min-w-0">
            <span id="testsSummary" class="text-xs text-zinc-400">Aus Anwenderanleitung &amp; Akzeptanzkriterien</span>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" id="testsDeriveBtn" class="text-xs px-2.5 py-1 rounded border border-border text-zinc-200 hover:bg-cardHover">Aus Ticket ableiten</button>
              <button type="button" id="testsAiBtn" class="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded border border-violet-700/70 bg-violet-950/50 text-violet-200 hover:bg-violet-900/60">${icon('sparkles', 'w-3.5 h-3.5')}<span>KI-Testfälle</span></button>
              <button type="button" id="testsCopyBtn" class="text-xs px-2 py-1 rounded border border-border text-zinc-300 hover:bg-cardHover">Markdown kopieren</button>
              <button type="button" id="testsResetBtn" class="text-xs px-2 py-1 rounded border border-border text-zinc-400 hover:text-zinc-200 hover:bg-cardHover">Zurücksetzen</button>
            </div>
          </div>
          <div id="testsList" tabindex="-1" class="flex-1 min-h-[14rem] min-w-0 md:min-h-0 overflow-y-auto overflow-x-hidden space-y-2 pr-0.5 focus:outline-none"></div>
        </div>
      </div>

      <aside tabindex="-1" class="md:w-72 lg:w-80 shrink-0 min-w-0 max-w-full border-t md:border-t-0 md:border-l border-border bg-bg/40 p-3 sm:p-4 md:overflow-y-auto space-y-3 focus:outline-none">
        <div class="grid grid-cols-2 gap-2.5 min-w-0">
          <div class="min-w-0">${lbl('App')}${sel('app_tag', APP_TAGS, it.app_tag, APP_LABEL)}</div>
          <div class="min-w-0">${lbl('Typ')}${sel('issue_type', ISSUE_TYPES, it.issue_type, ISSUE_TYPE_LABEL)}</div>
          <div class="min-w-0">${lbl('Priorität')}${sel('priority', PRIOS, it.priority, PR_LABEL)}</div>
          <div class="min-w-0">${lbl('Status')}${sel('status', STATUSES, it.status, ST_LABEL)}</div>
          <div class="col-span-2 min-w-0">${lbl('Bereich')}<input name="area" value="${esc(it.area)}" placeholder="z. B. Sync" class="${inp}"></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2.5 min-w-0">
          <div class="min-w-0">${lbl('Erfassungsdatum')}<input type="date" name="created_at" value="${esc(toLocalDateStr(it.created_at))}" class="${inp}"></div>
          <div class="min-w-0">${lbl('Hauptticket-ID')}<input name="parent_id" value="${esc(it.parent_id || '')}" placeholder="z. B. BL-06" class="${inp}"></div>
          <div class="min-w-0">${lbl('Abhängig von')}<input name="depends_on" value="${esc((it.depends_on || []).join(', '))}" placeholder="z. B. BL-01, BL-03" class="${inp}"></div>
        </div>
        ${linksHtml ? `<div class="pt-2 border-t border-border space-y-2.5 min-w-0">${linksHtml}</div>` : ''}
      </aside>
    </div>

    <div class="px-4 sm:px-6 py-3 border-t border-border bg-card shrink-0 flex flex-wrap gap-2 justify-between items-center min-w-0">
      <div class="flex flex-wrap gap-2">
        <button class="bg-amber-500 text-black font-medium rounded px-3.5 py-1.5 text-sm">Speichern</button>
        ${isNew ? '' : '<button type="button" id="tPrompt" class="border border-border rounded px-3 py-1.5 text-sm hover:bg-cardHover">Antigravity-Prompt kopieren</button>'}
        <button type="button" id="tCopyMd" class="border border-border rounded px-3 py-1.5 text-sm hover:bg-cardHover">Markdown kopieren</button>
        <button type="button" id="tPasteMd" class="border border-border rounded px-3 py-1.5 text-sm hover:bg-cardHover">Markdown einfügen</button>
      </div>
      ${isNew ? '' : '<button type="button" id="tDel" class="text-red-400 hover:text-red-300 px-2 py-1 text-sm">Löschen</button>'}
    </div>
  </form>`;
  $('#dlgTicket').showModal();

  const acArea = $('#ticketBody').querySelector('textarea[name="ac"]');
  const acList = $('#acList');
  const acListWrap = $('#acListWrap');
  const acNewInput = $('#acNewInput');
  const acModeBtn = $('#acModeBtn');
  const acPreview = $('#acPreview');
  const acPreviewBtn = $('#acPreviewBtn');
  let acRawMode = false;
  let acPreviewOn = !!it.acceptance_criteria.length;
  let acItems = [...it.acceptance_criteria];

  const syncAcArea = () => {
    acArea.value = acItems.map(s => s.trim()).filter(Boolean).join('\n');
    const badge = $('#ticketBody').querySelector('[data-tab="ac"] span');
    const n = acItems.filter(s => s.trim()).length;
    if (badge) { badge.textContent = n; badge.classList.toggle('hidden', !n); }
  };
  const autoSize = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
  const renderAcList = () => {
    acList.innerHTML = acItems.length
      ? acItems.map((val, idx) => `<li class="flex items-start gap-2 bg-bg border border-border rounded px-2.5 py-2 min-w-0">
          <span class="text-xs font-mono text-amber-400 pt-1 w-5 shrink-0">${idx + 1}.</span>
          <textarea data-ac-idx="${idx}" rows="1" class="flex-1 min-w-0 bg-transparent text-sm leading-relaxed resize-none focus:outline-none overflow-hidden [overflow-wrap:anywhere]">${esc(val)}</textarea>
          <button type="button" data-ac-del="${idx}" class="text-zinc-500 hover:text-red-400 p-1 shrink-0 inline-flex items-center justify-center" title="Entfernen" aria-label="Entfernen">${icon('x', 'w-3.5 h-3.5')}</button>
        </li>`).join('')
      : '<li class="text-sm text-zinc-500 italic px-2 py-4">Noch keine Akzeptanzkriterien hinterlegt.</li>';
    acList.querySelectorAll('textarea[data-ac-idx]').forEach(t => {
      autoSize(t);
      attachSmartPaste(t);
      t.oninput = () => { acItems[+t.dataset.acIdx] = t.value.replace(/\r?\n/g, ' '); autoSize(t); syncAcArea(); };
    });
    acList.querySelectorAll('[data-ac-del]').forEach(b => {
      b.onclick = () => { acItems.splice(+b.dataset.acDel, 1); syncAcArea(); renderAcList(); };
    });
  };
  const syncAcView = () => {
    if (acPreviewOn) {
      if (acRawMode) {
        acItems = acArea.value.split('\n').map(s => s.trim()).filter(Boolean);
        syncAcArea();
      }
      const md = acItems.map((s, i) => /^\s*([-*+]|\d+\.)\s+/.test(s) ? s : `${i + 1}. ${s}`).join('\n');
      acPreview.innerHTML = renderSimpleMd(md);
    } else if (!acRawMode) {
      acList.querySelectorAll('textarea[data-ac-idx]').forEach(autoSize);
    }
    acPreview.classList.toggle('hidden', !acPreviewOn);
    acListWrap.classList.toggle('hidden', acPreviewOn || acRawMode);
    acArea.classList.toggle('hidden', acPreviewOn || !acRawMode);
    acModeBtn.classList.toggle('hidden', acPreviewOn);
    acModeBtn.textContent = acRawMode ? 'Liste' : 'Rohtext';
    acPreviewBtn.textContent = acPreviewOn ? 'Bearbeiten' : 'Vorschau';
  };
  const addAcItem = () => {
    const v = acNewInput.value.trim();
    if (!v) return;
    acItems.push(v);
    acNewInput.value = '';
    syncAcArea();
    renderAcList();
    acList.scrollTop = acList.scrollHeight;
  };
  attachSmartPaste(acArea);
  attachSmartPaste(acNewInput);
  $('#acAddBtn').onclick = addAcItem;
  acNewInput.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addAcItem(); } };
  acModeBtn.onclick = () => {
    acRawMode = !acRawMode;
    if (!acRawMode) {
      acItems = acArea.value.split('\n').map(s => s.trim()).filter(Boolean);
      renderAcList();
    }
    syncAcView();
  };
  acPreviewBtn.onclick = () => {
    acPreviewOn = !acPreviewOn;
    if (!acPreviewOn && !acRawMode) renderAcList();
    syncAcView();
  };
  renderAcList();
  syncAcView();

  let ensureTestsRendered = () => {};
  const switchTab = key => {
    $('#ticketBody').querySelectorAll('.t-tab').forEach(b => {
      const on = b.dataset.tab === key;
      b.classList.toggle('border-amber-400', on);
      b.classList.toggle('text-amber-300', on);
      b.classList.toggle('border-transparent', !on);
      b.classList.toggle('text-zinc-400', !on);
    });
    $('#ticketBody').querySelectorAll('.t-panel').forEach(p => {
      p.classList.toggle('hidden', p.dataset.panel !== key);
    });
    if (key === 'ac' && !acPreviewOn && !acRawMode) acList.querySelectorAll('textarea[data-ac-idx]').forEach(autoSize);
    if (key === 'tests') ensureTestsRendered();
  };
  $('#ticketBody').querySelectorAll('.t-tab').forEach(b => { b.onclick = () => switchTab(b.dataset.tab); });
  switchTab('desc');

  const bindMdEditor = (area, preview, btn, startInPreview = false) => {
    let previewOn = startInPreview;
    const sync = () => {
      if (previewOn) preview.innerHTML = renderSimpleMd(area.value);
      area.classList.toggle('hidden', previewOn);
      preview.classList.toggle('hidden', !previewOn);
      btn.textContent = previewOn ? 'Bearbeiten' : 'Vorschau';
    };
    attachSmartPaste(area);
    btn.onclick = () => { previewOn = !previewOn; sync(); };
    sync();
    return sync;
  };
  const descSync = bindMdEditor($('#ticketBody').querySelector('textarea[name="description"]'), $('#descPreview'), $('#descModeBtn'), !!it.description.trim());
  const specSync = bindMdEditor($('#ticketBody').querySelector('textarea[name="handover_spec"]'), $('#specPreview'), $('#specModeBtn'), !!it.handover_spec.trim());
  const noteSync = bindMdEditor($('#ticketBody').querySelector('textarea[name="completion_note"]'), $('#notePreview'), $('#noteModeBtn'), !!it.completion_note.trim());
  const guideSync = bindMdEditor($('#ticketBody').querySelector('textarea[name="user_guide"]'), $('#guidePreview'), $('#guideModeBtn'), !!it.user_guide.trim());

  const syncTabDots = () => {
    const form = $('#tForm');
    const setDot = (k, val) => { const el = form.querySelector(`[data-dot="${k}"]`); if (el) el.classList.toggle('hidden', !val.trim()); };
    setDot('desc', form.elements.description.value);
    setDot('spec', form.elements.handover_spec.value);
    setDot('note', form.elements.completion_note.value);
    setDot('guide', form.elements.user_guide.value);
  };
  ['description', 'handover_spec', 'completion_note', 'user_guide'].forEach(n => {
    $('#tForm').elements[n].addEventListener('input', syncTabDots);
  });
  const syncAppBadge = () => { const b = $('#tAppBadge'); if (b) b.innerHTML = appBadge($('#tForm').elements.app_tag.value); };
  $('#tForm').elements.app_tag.addEventListener('change', syncAppBadge);
  const syncTypeBadge = () => { const b = $('#tTypeBadge'); if (b) b.innerHTML = typeBadge($('#tForm').elements.issue_type.value); };
  $('#tForm').elements.issue_type.addEventListener('change', syncTypeBadge);

  const applyTicketMarkdown = md => {
    const p = parseTicketMarkdown(md);
    if (!Object.keys(p).length) return false;
    const form = $('#tForm');
    if (p.title !== undefined) form.elements.title.value = p.title;
    if (p.app_tag !== undefined) { form.elements.app_tag.value = p.app_tag; syncAppBadge(); }
    if (p.issue_type !== undefined) { form.elements.issue_type.value = p.issue_type; syncTypeBadge(); }
    if (p.area !== undefined) form.elements.area.value = p.area;
    if (p.priority !== undefined) form.elements.priority.value = p.priority;
    if (p.status !== undefined) form.elements.status.value = p.status;
    if (p.parent_id !== undefined) form.elements.parent_id.value = p.parent_id;
    if (p.depends_on !== undefined) form.elements.depends_on.value = p.depends_on.join(', ');
    if (p.created_at !== undefined) form.elements.created_at.value = toLocalDateStr(p.created_at);
    if (p.description !== undefined) { form.elements.description.value = p.description; descSync(); }
    if (p.handover_spec !== undefined) { form.elements.handover_spec.value = p.handover_spec; specSync(); }
    if (p.completion_note !== undefined) { form.elements.completion_note.value = p.completion_note; noteSync(); }
    if (p.user_guide !== undefined) { form.elements.user_guide.value = p.user_guide; guideSync(); }
    if (p.acceptance_criteria !== undefined) {
      acItems = [...p.acceptance_criteria];
      syncAcArea();
      renderAcList();
      syncAcView();
    }
    syncTabDots();
    return true;
  };

  const openMdPasteDialog = () => {
    $('#mdPasteBody').innerHTML = `<div class="flex justify-between items-center"><b>Markdown einfügen</b><button type="button" data-close="dlgMdPaste" class="text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-cardHover inline-flex items-center justify-center" aria-label="Schließen">${icon('x', 'w-4 h-4')}</button></div>
      <div class="flex items-center justify-between gap-2 text-xs text-zinc-400">
        <span>Ticket-Markdown hier einfügen oder <code>.md</code>-Datei wählen:</span>
        <label class="border border-border rounded px-2.5 py-1 text-zinc-200 cursor-pointer hover:bg-cardHover shrink-0">.md-Datei wählen<input id="mdPasteFile" type="file" accept=".md,text/markdown,text/plain" class="hidden"></label>
      </div>
      <textarea id="mdPasteText" rows="12" placeholder="# BL-22: Titel&#10;&#10;**Scope:** Forge / Bereich&#10;**Priorität:** Mittel | **Status:** Offen&#10;&#10;## Beschreibung&#10;…" class="w-full bg-bg border border-border rounded p-2.5 text-xs font-mono"></textarea>
      <div class="flex justify-end gap-2">
        <button type="button" data-close="dlgMdPaste" class="border border-border rounded px-3 py-1 text-sm">Abbrechen</button>
        <button type="button" id="mdPasteApply" class="bg-amber-500 text-black font-medium rounded px-3 py-1 text-sm">Übernehmen</button>
      </div>`;
    $('#dlgMdPaste').showModal();
    const ta = $('#mdPasteText');
    ta.focus();
    $('#mdPasteFile').onchange = async e => {
      const f = e.target.files[0];
      if (f) ta.value = await f.text();
    };
    $('#mdPasteApply').onclick = () => {
      if (applyTicketMarkdown(ta.value)) {
        $('#dlgMdPaste').close();
        toast('Markdown eingefügt');
      } else {
        toast('Kein gültiges Ticket-Markdown erkannt');
      }
    };
  };

  $('#ticketBody').querySelectorAll('[data-jump]').forEach(b => { b.onclick = () => openTicket(b.dataset.jump); });
  const currentTicketData = () => {
    const f = new FormData($('#tForm')), d = Object.fromEntries(f);
    return {
      ...it,
      app_tag: d.app_tag || it.app_tag,
      issue_type: d.issue_type || it.issue_type,
      area: (d.area ?? it.area).trim(),
      title: (d.title ?? it.title).trim() || '(ohne Titel)',
      description: d.description ?? it.description,
      status: d.status || it.status,
      priority: d.priority || it.priority,
      handover_spec: d.handover_spec ?? it.handover_spec,
      completion_note: d.completion_note ?? it.completion_note,
      user_guide: d.user_guide ?? it.user_guide,
      created_at: resolveCreatedAtInput(d.created_at, isNew ? null : it.created_at),
      acceptance_criteria: (d.ac ?? '').split('\n').map(s => s.trim()).filter(Boolean)
    };
  };
  $('#tCopyMd').onclick = () => copyText(buildTicketMarkdown(currentTicketData(), { includeNote: true }), 'Markdown kopiert');

  let testCases = getTicketTests(it.id);
  const TC_CAT_CLS = {
    Anleitung: 'bg-sky-950/70 text-sky-300 border-sky-800/60',
    Akzeptanz: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60',
    Randfall: 'bg-amber-950/70 text-amber-300 border-amber-800/60',
    Negativ: 'bg-red-950/70 text-red-300 border-red-800/60'
  };
  const renderTests = () => {
    const list = $('#testsList'), sum = $('#testsSummary'), badge = $('#testsTabBadge');
    const items = Array.isArray(testCases) ? testCases : [];
    const doneCnt = items.filter(c => c.done).length;
    if (badge) { badge.textContent = items.length; badge.classList.toggle('hidden', !items.length); }
    if (sum) sum.textContent = items.length ? `${doneCnt} / ${items.length} bestanden` : 'Keine Testfälle abgeleitet';
    if (!list) return;
    if (!items.length) {
      list.innerHTML = '<div class="text-sm text-zinc-500 italic px-2 py-4">Keine Testfälle vorhanden. Hinterlege eine Anwenderanleitung oder Akzeptanzkriterien und klicke auf „Aus Ticket ableiten“.</div>';
      return;
    }
    list.innerHTML = items.map((c, idx) => {
      const catCls = TC_CAT_CLS[c.category] || 'bg-bg text-zinc-300 border-border';
      const stepsHtml = c.steps?.length
        ? `<ol class="list-decimal pl-5 space-y-0.5 text-xs text-zinc-300">${c.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`
        : '';
      return `<div class="bg-bg border ${c.done ? 'border-emerald-800/60 opacity-75' : 'border-border'} rounded p-3 space-y-1.5 min-w-0">
        <label class="flex items-start gap-2.5 cursor-pointer min-w-0">
          <input type="checkbox" data-tc-idx="${idx}" ${c.done ? 'checked' : ''} class="mt-0.5 accent-emerald-500 shrink-0">
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-1.5 min-w-0">
              <span class="text-xs font-mono text-amber-400 shrink-0">${esc(c.id)}</span>
              <span class="text-[11px] px-1.5 py-0.2 rounded border shrink-0 ${catCls}">${esc(c.category)}</span>
              <span class="text-sm font-medium break-words [overflow-wrap:anywhere] ${c.done ? 'line-through text-zinc-400' : 'text-zinc-100'}">${esc(c.title)}</span>
            </div>
          </div>
        </label>
        ${c.precondition ? `<div class="text-xs text-zinc-400 pl-6 [overflow-wrap:anywhere]"><span class="text-zinc-500">Vorbedingung:</span> ${esc(c.precondition)}</div>` : ''}
        ${stepsHtml ? `<div class="pl-6 min-w-0 [overflow-wrap:anywhere]">${stepsHtml}</div>` : ''}
        ${c.expected ? `<div class="text-xs text-emerald-300/90 pl-6 [overflow-wrap:anywhere]"><span class="text-zinc-500">Erwartet:</span> ${esc(c.expected)}</div>` : ''}
      </div>`;
    }).join('');
    list.querySelectorAll('input[data-tc-idx]').forEach(cb => {
      cb.onchange = () => {
        const idx = +cb.dataset.tcIdx;
        if (testCases[idx]) testCases[idx].done = cb.checked;
        setTicketTests(it.id, testCases);
        renderTests();
      };
    });
  };
  ensureTestsRendered = () => {
    if (testCases === null) {
      testCases = deriveTestCases(currentTicketData());
      if (testCases.length) setTicketTests(it.id, testCases);
    }
    renderTests();
  };
  $('#testsDeriveBtn').onclick = () => {
    if (Array.isArray(testCases) && testCases.some(c => c.done) && !confirm('Bestehende Testfälle inkl. Häkchen neu aus dem Ticket ableiten?')) return;
    testCases = deriveTestCases(currentTicketData());
    setTicketTests(it.id, testCases);
    renderTests();
    toast(`${testCases.length} Testfälle abgeleitet`);
  };
  $('#testsCopyBtn').onclick = () => {
    const items = Array.isArray(testCases) && testCases.length ? testCases : deriveTestCases(currentTicketData());
    copyText(buildTestCasesMarkdown(currentTicketData(), items), 'Testfälle als Markdown kopiert');
  };
  $('#testsResetBtn').onclick = () => {
    if (!Array.isArray(testCases) || !testCases.length) return;
    testCases.forEach(c => { c.done = false; });
    setTicketTests(it.id, testCases);
    renderTests();
    toast('Teststatus zurückgesetzt');
  };
  $('#testsAiBtn').onclick = async () => {
    if (typeof generateTestCasesWithGemini !== 'function') return toast('KI-Modul nicht geladen.');
    const btn = $('#testsAiBtn');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `${icon('loader', 'w-3.5 h-3.5 animate-spin')}<span>Generiere…</span>`;
    try {
      const aiCases = await generateTestCasesWithGemini(currentTicketData());
      if (!aiCases.length) throw new Error('Keine Testfälle erhalten.');
      testCases = aiCases;
      setTicketTests(it.id, testCases);
      renderTests();
      toast(`${testCases.length} KI-Testfälle generiert`);
    } catch (e) {
      toast('KI-Testfälle: ' + e.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  };
  $('#tPasteMd').onclick = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt && txt.trim() && applyTicketMarkdown(txt)) {
        toast('Markdown eingefügt');
        return;
      }
    } catch (e) {}
    openMdPasteDialog();
  };
  if (!isNew) {
    $('#tPrompt').onclick = () => copyText(buildPrompt(currentTicketData()), 'Prompt kopiert');
    $('#tDel').onclick = async () => {
      const ok = await confirmDialog({
        title: `Ticket ${it.id} löschen?`,
        message: 'Dieses Ticket wird gelöscht und aus der Ansicht entfernt.',
        items: [it],
        confirmLabel: 'Ticket löschen'
      });
      if (!ok) return;
      deleteItem(id); $('#dlgTicket').close(); toast('Gelöscht');
    };
  }
  $('#tForm').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target), d = Object.fromEntries(f);
    const parentId = d.parent_id.trim().toUpperCase() || null;
    const deps = d.depends_on.split(',').map(s => s.trim().toUpperCase()).filter(s => s && s !== it.id);
    const patch = {
      app_tag: d.app_tag,
      issue_type: d.issue_type,
      area: d.area.trim(),
      title: d.title.trim(),
      description: d.description,
      status: d.status,
      priority: d.priority,
      parent_id: parentId !== it.id ? parentId : null,
      depends_on: [...new Set(deps)],
      handover_spec: d.handover_spec,
      completion_note: d.completion_note,
      user_guide: d.user_guide,
      created_at: resolveCreatedAtInput(d.created_at, isNew ? null : it.created_at),
      acceptance_criteria: d.ac.split('\n').map(s => s.trim()).filter(Boolean)
    };
    if (isNew) {
      addBacklogItem(patch);
    } else {
      const target = state.items.find(i => i.id === id);
      const prevStatus = target.status;
      Object.assign(target, patch, { status: prevStatus, updated_at: nowIso() });
      updateStatus({ id, status: patch.status });
    }
    $('#dlgTicket').close();
  };
  if (isNew && initialMd) applyTicketMarkdown(initialMd);
}

/* ---------- Import / Export ---------- */
function openIO() {
  $('#ioBody').innerHTML = `<div class="flex justify-between items-center"><b>Import / Export</b><button data-close="dlgIO" class="text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-cardHover inline-flex items-center justify-center" aria-label="Schließen">${icon('x', 'w-4 h-4')}</button></div>
  <div class="flex flex-wrap gap-2 text-sm"><button id="ioCopy" class="border border-border rounded px-3 py-1">JSON kopieren</button><button id="ioDl" class="border border-border rounded px-3 py-1">JSON herunterladen</button>
  <label class="border border-border rounded px-3 py-1 cursor-pointer">Datei wählen<input id="ioFile" type="file" accept=".json,application/json" class="hidden"></label></div>
  <textarea id="ioText" rows="8" placeholder="JSON hier einfügen…" class="w-full bg-bg border border-border rounded p-2 text-xs font-mono"></textarea>
  <label class="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none"><input id="ioNewIds" type="checkbox" checked class="accent-amber-500"> Neue BL-IDs automatisch vergeben (als neue Tickets importieren)</label>
  <div id="ioPrev" class="text-sm text-zinc-400"></div><button id="ioApply" disabled class="bg-amber-500 text-black rounded px-3 py-1 text-sm disabled:opacity-40">Importieren</button>`;
  $('#dlgIO').showModal();
  let parsed = null;
  const preview = () => {
    parsed = null; $('#ioApply').disabled = true;
    const t = $('#ioText').value.trim(); if (!t) { $('#ioPrev').textContent = ''; return; }
    try {
      const j = JSON.parse(t);
      const arr = Array.isArray(j) ? j : j.items;
      if (!Array.isArray(arr)) throw 0;
      const assignNewIds = $('#ioNewIds').checked;
      const r = importJsonItems(arr, { assignNewIds, dry: true });
      parsed = arr;
      const idInfo = r.newIds.length
        ? ` (${r.newIds.length <= 5 ? r.newIds.join(', ') : `${r.newIds[0]} … ${r.newIds[r.newIds.length - 1]}`})`
        : '';
      $('#ioPrev').textContent = `${r.added} neue Tickets${idInfo}, ${r.updated} aktualisierte Tickets erkannt`;
      $('#ioApply').disabled = !(r.added || r.updated);
    } catch (e) { $('#ioPrev').textContent = 'Ungültiges JSON'; }
  };
  $('#ioText').oninput = preview;
  $('#ioNewIds').onchange = preview;
  $('#ioCopy').onclick = () => copyText(exportJson(), 'JSON kopiert');
  $('#ioDl').onclick = () => download(`forge-backlog-${nowIso().slice(0, 10)}.json`, exportJson());
  $('#ioFile').onchange = async e => { const f = e.target.files[0]; if (f) { $('#ioText').value = await f.text(); preview(); } };
  $('#ioApply').onclick = () => {
    const r = importJsonItems(parsed, { assignNewIds: $('#ioNewIds').checked });
    saveState();
    $('#dlgIO').close();
    toast(`${r.added + r.updated} Ticket(s) importiert`);
  };
}

function openNewFromMarkdown() {
  const newId = nextId();
  $('#mdPasteBody').innerHTML = `<div class="flex justify-between items-center">
      <div class="flex items-center gap-2"><b>Ticket aus Markdown anlegen</b><span class="text-amber-400 font-mono text-xs px-2 py-0.5 rounded bg-bg border border-border">${esc(newId)}</span></div>
      <button type="button" data-close="dlgMdPaste" class="text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-cardHover inline-flex items-center justify-center" aria-label="Schließen">${icon('x', 'w-4 h-4')}</button>
    </div>
    <div class="flex items-center justify-between gap-2 text-xs text-zinc-400">
      <span>Komplettes Ticket-Markdown einfügen oder <code>.md</code>-Datei wählen:</span>
      <label class="border border-border rounded px-2.5 py-1 text-zinc-200 cursor-pointer hover:bg-cardHover shrink-0">.md-Datei wählen<input id="mdPasteFile" type="file" accept=".md,text/markdown,text/plain" class="hidden"></label>
    </div>
    <textarea id="mdPasteText" rows="12" placeholder="# Titel&#10;&#10;**Scope:** Forge / Bereich&#10;**Priorität:** Mittel | **Status:** Umgesetzt&#10;&#10;## Beschreibung&#10;…&#10;&#10;## Akzeptanzkriterien&#10;- …&#10;&#10;## Umsetzungsnotiz&#10;…" class="w-full bg-bg border border-border rounded p-2.5 text-xs font-mono"></textarea>
    <div id="mdNewPrev" class="text-xs text-zinc-400 min-h-[1rem]"></div>
    <div class="flex justify-end gap-2">
      <button type="button" data-close="dlgMdPaste" class="border border-border rounded px-3 py-1.5 text-sm">Abbrechen</button>
      <button type="button" id="mdNewEdit" disabled class="border border-border rounded px-3 py-1.5 text-sm hover:bg-cardHover disabled:opacity-40">Im Editor prüfen</button>
      <button type="button" id="mdNewCreate" disabled class="bg-amber-500 text-black font-medium rounded px-3.5 py-1.5 text-sm disabled:opacity-40">Ticket anlegen</button>
    </div>`;
  $('#dlgMdPaste').showModal();
  const ta = $('#mdPasteText');
  const prev = $('#mdNewPrev');
  const btnCreate = $('#mdNewCreate');
  const btnEdit = $('#mdNewEdit');
  let parsed = null;
  const updatePreview = () => {
    const raw = ta.value.trim();
    if (!raw) { parsed = null; prev.textContent = ''; btnCreate.disabled = true; btnEdit.disabled = true; return; }
    const p = parseTicketMarkdown(raw);
    if (!Object.keys(p).length) {
      parsed = null;
      prev.textContent = 'Kein gültiges Ticket-Markdown erkannt';
      btnCreate.disabled = true;
      btnEdit.disabled = true;
      return;
    }
    parsed = { app_tag: ui.app !== 'Alle' ? ui.app : 'Forge', ...p };
    const st = ST_LABEL[parsed.status || 'OPEN'] || 'Offen';
    const pr = PR_LABEL[parsed.priority || 'MEDIUM'] || 'Mittel';
    const tp = ISSUE_TYPE_LABEL[parsed.issue_type || 'FEATURE'] || 'Feature';
    const scope = (APP_LABEL[parsed.app_tag] || parsed.app_tag.toLowerCase()) + (parsed.area ? ' / ' + parsed.area : '');
    prev.textContent = `${nextId()} · ${scope} · ${tp} · ${st} · ${pr} · „${parsed.title || '(ohne Titel)'}“`;
    btnCreate.disabled = false;
    btnEdit.disabled = false;
  };
  ta.oninput = updatePreview;
  ta.focus();
  $('#mdPasteFile').onchange = async e => {
    const f = e.target.files[0];
    if (f) { ta.value = await f.text(); updatePreview(); }
  };
  btnCreate.onclick = () => {
    if (!parsed) return;
    const created = addBacklogItem(parsed);
    $('#dlgMdPaste').close();
    toast(`Ticket ${created.id} angelegt`);
  };
  btnEdit.onclick = () => {
    if (!parsed) return;
    const md = ta.value;
    $('#dlgMdPaste').close();
    openTicket(null, md);
  };
}

/* ---------- Supabase ---------- */
function sbConf() { const s = state.settings; return s.sbUrl && s.sbKey && s.syncKey ? s : null; }
function sbFetch(path, opt = {}) {
  const s = sbConf();
  return fetch(s.sbUrl.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/i, '').replace(/\/+$/, '') + '/rest/v1/' + path, { ...opt, headers: { apikey: s.sbKey, Authorization: 'Bearer ' + s.sbKey, 'x-sync-key': s.syncKey, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
}
async function sbPull() {
  if (!sbConf()) { toast('Supabase: URL, Anon-Key und Sync-Key ausfüllen'); return; }
  ui.sb = 'busy'; render();
  try {
    const r = await sbFetch('backlog_items?select=*'); if (!r.ok) throw new Error(await r.text());
    const rows = (await r.json()).map(({ sync_key, ...x }) => x);
    mergeItems(rows); ui.sb = 'ok'; saveState({ silent: true });
  } catch (e) { ui.sb = 'err'; console.warn(e); toast('Supabase: ' + String(e.message).slice(0, 80)); render(); }
}
let sbTimer;
function sbPushSoon() { if (!sbConf()) return; clearTimeout(sbTimer); sbTimer = setTimeout(sbPush, 1000); }
async function sbPush() {
  if (!sbConf()) { toast('Supabase: URL, Anon-Key und Sync-Key ausfüllen'); return; }
  ui.sb = 'busy'; render();
  try {
    const rows = state.items.map(i => ({ ...i, sync_key: state.settings.syncKey, deleted_at: i.deleted_at || null }));
    const r = await sbFetch('backlog_items?on_conflict=sync_key,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) });
    if (!r.ok) throw new Error(await r.text());
    ui.sb = 'ok'; toast('In DB geschrieben (' + rows.length + ')');
  } catch (e) { ui.sb = 'err'; toast('Supabase: ' + String(e.message).slice(0, 120)); }
  render();
}
changeListeners.push(sbPushSoon);

/* ---------- Settings ---------- */
function openSettings() {
  const s = state.settings, inp = 'w-full bg-bg border border-border rounded px-2 py-1';
  $('#settingsBody').innerHTML = `<form id="sForm" autocomplete="off" class="space-y-2 text-sm"><div class="flex justify-between items-center"><b>Einstellungen</b><button type="button" data-close="dlgSettings" class="text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-cardHover inline-flex items-center justify-center" aria-label="Schließen">${icon('x', 'w-4 h-4')}</button></div>
  <h4 class="text-amber-400">Supabase</h4>
  <input name="sbUrl" value="${esc(s.sbUrl)}" placeholder="https://xyz.supabase.co" class="${inp}">
  <input name="sbKey" value="${esc(s.sbKey)}" placeholder="Anon Key" class="${inp}">
  <input name="syncKey" value="${esc(s.syncKey)}" placeholder="Sync-Key (wie ember/Stash)" class="${inp}">
  <div class="flex gap-2"><button type="button" id="sbPullBtn" class="border border-border rounded px-2 py-1">Aus DB laden</button><button type="button" id="sbPushBtn" class="border border-border rounded px-2 py-1">In DB schreiben</button></div>
  <h4 class="text-amber-400">Google Drive</h4>
  <input name="googleClientId" value="${esc(s.googleClientId)}" placeholder="OAuth Client-ID" class="${inp}">
  <label class="flex gap-2"><input type="checkbox" name="driveAuto" ${s.driveAuto ? 'checked' : ''}> Auto-Sync (2 s Debounce)</label>
  <div class="flex gap-2 flex-wrap"><button type="button" id="drConnect" class="border border-border rounded px-2 py-1">Mit Google Drive verbinden</button><button type="button" id="drPull" class="border border-border rounded px-2 py-1">Aus Drive laden</button><button type="button" id="drPush" class="border border-border rounded px-2 py-1">Nach Drive schreiben</button></div>
  <div class="text-xs text-zinc-500">Datei-ID: ${esc(s.driveFileId || '–')}</div>
  <h4 class="text-amber-400">Gemini</h4>
  <input name="gkey" type="text" autocomplete="off" data-lpignore="true" data-1p-ignore style="-webkit-text-security:disc" value="${esc(localStorage.getItem('forge_gemini_key') || '')}" placeholder="${geminiKey() && !localStorage.getItem('forge_gemini_key') ? 'ember-Key wird mitgenutzt' : 'API-Key'}" class="${inp}">
  <select name="geminiModel" class="${inp}">${['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-lite'].map(m => `<option ${m === s.geminiModel ? 'selected' : ''}>${m}</option>`).join('')}</select>
  <button class="bg-amber-500 text-black rounded px-3 py-1">Speichern</button>
  <details class="text-xs text-zinc-500"><summary>SQL-Schema</summary>Siehe <code>schema.sql</code> im Repo.</details></form>`;
  $('#dlgSettings').showModal();
  const read = () => { const d = Object.fromEntries(new FormData($('#sForm'))); Object.assign(state.settings, { sbUrl: d.sbUrl.trim(), sbKey: d.sbKey.trim(), syncKey: d.syncKey.trim(), googleClientId: d.googleClientId.trim(), driveAuto: !!d.driveAuto, geminiModel: d.geminiModel }); if (d.gkey.trim()) localStorage.setItem('forge_gemini_key', d.gkey.trim()); else localStorage.removeItem('forge_gemini_key'); localStorage.setItem(LS_KEY, JSON.stringify(state)); };
  $('#sForm input[name="driveAuto"]').onchange = e => { state.settings.driveAuto = e.target.checked; localStorage.setItem(LS_KEY, JSON.stringify(state)); };
  $('#sForm').onsubmit = e => { e.preventDefault(); read(); $('#dlgSettings').close(); toast('Gespeichert'); };
  $('#sbPullBtn').onclick = async () => { read(); await sbPull(); };
  $('#sbPushBtn').onclick = async () => { read(); await sbPush(); };
  $('#drConnect').onclick = () => { read(); driveConnect(); };
  $('#drPull').onclick = () => { read(); drivePull(); };
  $('#drPush').onclick = () => { read(); drivePush(); };
}

/* ---------- Events ---------- */
(() => {
  const dlg = $('#dlgTicket');
  let downOnBackdrop = false;
  dlg.addEventListener('mousedown', e => { downOnBackdrop = e.target === dlg; });
  dlg.addEventListener('click', e => {
    if (e.target === dlg && downOnBackdrop) dlg.close();
    downOnBackdrop = false;
  });
  const selectContents = el => {
    const sel = window.getSelection();
    if (!sel || !el) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
  };
  dlg.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'a') return;
    const t = e.target;
    if (t instanceof Element && (t.closest('input,textarea,[contenteditable="true"]') || t.isContentEditable)) return;
    const selNode = window.getSelection()?.anchorNode;
    const selEl = selNode instanceof Element ? selNode : selNode?.parentElement;
    const ctxSelector = '#descPreview, #acPreview, #specPreview, #notePreview, #acList, aside';
    const direct = (t instanceof Element && t.closest(ctxSelector)) || selEl?.closest(ctxSelector);
    if (direct && !direct.closest('.hidden')) {
      e.preventDefault();
      selectContents(direct);
      return;
    }
    const panel = dlg.querySelector('.t-panel:not(.hidden)');
    if (!panel) return;
    const ta = panel.querySelector('textarea:not(.hidden)');
    if (ta) {
      e.preventDefault();
      ta.focus();
      ta.select();
      return;
    }
    const box = panel.querySelector('#descPreview:not(.hidden), #acPreview:not(.hidden), #specPreview:not(.hidden), #notePreview:not(.hidden), #acListWrap:not(.hidden) #acList');
    if (box) {
      e.preventDefault();
      selectContents(box);
    }
  });
})();
document.addEventListener('click', e => {
  const t = e.target;
  if (!(t instanceof Element)) return;
  const closeBtn = t.closest('[data-close]');
  if (closeBtn) return $('#' + closeBtn.dataset.close)?.close();
  const appBtn = t.closest('[data-app]');
  if (appBtn) { ui.app = appBtn.dataset.app; return render(); }
  const typeBtn = t.closest('[data-type-toggle]');
  if (typeBtn) { const tp = typeBtn.dataset.typeToggle; if (ui.types.has(tp)) ui.types.delete(tp); else ui.types.add(tp); return render(); }
  if (t.dataset.tab) { ui.tab = t.dataset.tab; return render(); }
  if (t.dataset.colSelect) {
    const colItems = filtered().filter(i => i.status === t.dataset.colSelect);
    const allSel = colItems.length > 0 && colItems.every(i => ui.selected.has(i.id));
    if (allSel) colItems.forEach(i => ui.selected.delete(i.id));
    else colItems.forEach(i => ui.selected.add(i.id));
    return render();
  }
  const c = t.closest('[data-id]'); if (!c || !c.closest('#main')) return;
  const jumpBtn = t.closest('[data-jump]');
  if (jumpBtn) { openTicket(jumpBtn.dataset.jump); return; }
  if (t.dataset.openTicket) { openTicket(c.dataset.id); return; }
  if (ui.bulk) {
    const id = c.dataset.id;
    if (ui.selected.has(id)) ui.selected.delete(id);
    else ui.selected.add(id);
    return render();
  }
  const mvBtn = t.closest('[data-mv]');
  if (mvBtn) { const it = state.items.find(i => i.id === c.dataset.id); if (!it) return; const n = STATUSES[STATUSES.indexOf(it.status) + +mvBtn.dataset.mv]; if (n) updateStatus({ id: it.id, status: n }); return; }
  openTicket(c.dataset.id);
});
$('#bulkToggle').onclick = () => toggleBulkMode();
$('#q').oninput = e => { ui.q = e.target.value; render(); };
$('#prio').onchange = e => { ui.prio = e.target.value; render(); };
$('#fEpic').onchange = e => { ui.epic = e.target.value; render(); };
$('#fDate').onchange = e => { ui.date = e.target.value; if (ui.date) { ui.month = ''; ui.year = ''; } render(); };
$('#fMonth').onchange = e => { ui.month = e.target.value; if (ui.month) ui.date = ''; render(); };
$('#fYear').onchange = e => { ui.year = e.target.value; if (ui.year) ui.date = ''; render(); };
$('#fDateClear').onclick = () => { ui.date = ''; ui.month = ''; ui.year = ''; render(); };
$('#viewToggle').onclick = () => { ui.view = ui.view === 'board' ? 'list' : 'board'; render(); };
$('#btnSettings').onclick = openSettings;
$('#btnNewMd').onclick = openNewFromMarkdown;
$('#btnIO').onclick = openIO;
$('#fabNew').onclick = () => openTicket();
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('[data-id]'); if (c) e.dataTransfer.setData('text/plain', c.dataset.id); });
document.addEventListener('dragover', e => { const c = e.target.closest && e.target.closest('[data-col]'); if (c) { e.preventDefault(); c.classList.add('over'); } });
document.addEventListener('dragleave', e => { const c = e.target.closest && e.target.closest('[data-col]'); if (c) c.classList.remove('over'); });
document.addEventListener('drop', e => { const c = e.target.closest && e.target.closest('[data-col]'); if (!c) return; e.preventDefault(); c.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); if (id) updateStatus({ id, status: c.dataset.col }); });
matchMedia('(max-width:767px)').addEventListener('change', render);
/* Swipe zwischen Statusspalten (mobil) */
(() => {
  let sx = 0, sy = 0, st = 0, ok = false;
  const mob = () => matchMedia('(max-width:767px)').matches;
  const isInsideHorizontalScroller = el => {
    let cur = el instanceof Element ? el : null;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.scrollWidth > cur.clientWidth + 2) {
        const ox = getComputedStyle(cur).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      cur = cur.parentElement;
    }
    return false;
  };
  const shouldIgnoreSwipe = target => {
    if (!(target instanceof Element)) return true;
    if (document.querySelector('dialog[open]')) return true;
    const drawer = $('#drawer');
    if (drawer && !drawer.classList.contains('hidden')) return true;
    if (target.closest('input,textarea,select,[contenteditable="true"],header,#tabs,#pills,#bulkBar,[data-no-swipe]')) return true;
    return isInsideHorizontalScroller(target);
  };
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || ui.view !== 'board' || !mob() || shouldIgnoreSwipe(e.target)) {
      ok = false;
      return;
    }
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now();
    ok = true;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!ok) return;
    if (e.touches.length !== 1 || isInsideHorizontalScroller(e.target)) ok = false;
  }, { passive: true });
  document.addEventListener('touchcancel', () => { ok = false; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!ok) return; ok = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 2 || Date.now() - st > 800) return;
    const n = STATUSES.indexOf(ui.tab) + (dx < 0 ? 1 : -1);
    if (n < 0 || n >= STATUSES.length) return;
    ui.tab = STATUSES[n]; render();
    const g = document.querySelector('#main > div');
    if (g && g.animate) g.animate([{ transform: 'translateX(' + (dx < 0 ? 40 : -40) + 'px)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }, { passive: true });
})();

/* ---------- App-Version & Update-Check ---------- */
let appVersionStatus = 'checking'; // 'checking' | 'current' | 'outdated' | 'offline'
let appRemoteVersion = '';
let appVersionLastCheckMs = 0;

function getShortAppVersion(v) {
  const m = String(v || '').match(/-(\d+)$/);
  return m ? `v${m[1]}` : String(v || '');
}

function updateHeaderVersionUi() {
  const btn = $('#headerVersionBtn');
  const dot = $('#headerVersionDot');
  const lbl = $('#headerVersionLabel');
  if (!btn || !dot || !lbl) return;
  const shortV = getShortAppVersion(APP_VERSION);

  if (appVersionStatus === 'current') {
    dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400/85';
    lbl.textContent = shortV;
    btn.className = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono text-zinc-500 hover:text-zinc-300 hover:bg-card/80 transition shrink-0';
    btn.title = `Aktuellste Version geladen (${APP_VERSION}) — Tippen zum Prüfen`;
  } else if (appVersionStatus === 'outdated') {
    dot.className = 'w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse';
    lbl.textContent = 'Update';
    btn.className = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 transition shrink-0';
    btn.title = `Neue Version verfügbar (${appRemoteVersion || 'neu'}) — Tippen zum Aktualisieren`;
  } else if (appVersionStatus === 'offline') {
    dot.className = 'w-1.5 h-1.5 rounded-full bg-zinc-600';
    lbl.textContent = shortV;
    btn.className = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono text-zinc-600 hover:text-zinc-400 transition shrink-0';
    btn.title = `Offline / nicht prüfbar (${APP_VERSION}) — Tippen zum Prüfen`;
  } else {
    dot.className = 'w-1.5 h-1.5 rounded-full bg-zinc-500 animate-pulse';
    lbl.textContent = shortV;
    btn.className = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono text-zinc-500 transition shrink-0';
    btn.title = `Prüfe Version (${APP_VERSION})…`;
  }
}

async function checkAppVersion(manual = false) {
  if (!manual && Date.now() - appVersionLastCheckMs < 60000 && appVersionStatus !== 'checking') return;
  appVersionLastCheckMs = Date.now();
  if (manual) {
    appVersionStatus = 'checking';
    updateHeaderVersionUi();
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    appVersionStatus = 'offline';
    updateHeaderVersionUi();
    if (manual) toast('Offline – Version konnte nicht geprüft werden');
    return;
  }
  if (location.protocol === 'file:') {
    appVersionStatus = 'current';
    updateHeaderVersionUi();
    if (manual) toast(`✓ Lokale Version (${APP_VERSION})`);
    return;
  }
  try {
    const res = await fetch(`./sw.js?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const m = text.match(/SHELL_CACHE\s*=\s*['"]forge-shell-([^'"]+)['"]/);
    if (!m) throw new Error('Version nicht lesbar');
    appRemoteVersion = m[1];
    appVersionStatus = (appRemoteVersion === APP_VERSION) ? 'current' : 'outdated';
    updateHeaderVersionUi();
    if (manual) {
      toast(appVersionStatus === 'current'
        ? `✓ Aktuellste Version (${APP_VERSION})`
        : `Neue Version verfügbar (${appRemoteVersion})`);
    }
  } catch (e) {
    appVersionStatus = 'offline';
    updateHeaderVersionUi();
    if (manual) toast('Versionsprüfung fehlgeschlagen');
  }
}

async function applyAppUpdate() {
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) await reg.update().catch(() => {});
    }
  } catch (e) {}
  window.location.reload();
}

function openUpdateDialog() {
  const dlg = $('#dlgUpdate');
  const body = $('#updateBody');
  if (!dlg || !body) return applyAppUpdate();
  body.innerHTML = `<div class="flex items-center justify-between">
    <b class="inline-flex items-center gap-1.5 text-base text-amber-400">${icon('refresh', 'w-4 h-4')}<span>App aktualisieren?</span></b>
    <button type="button" data-close="dlgUpdate" class="text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-cardHover inline-flex items-center justify-center" aria-label="Schließen">${icon('x', 'w-4 h-4')}</button>
  </div>
  <p class="text-sm text-zinc-300">Es ist eine neuere Version von Forge verfügbar.</p>
  <div class="bg-bg border border-border rounded p-2.5 text-xs font-mono space-y-1">
    <div class="flex justify-between gap-2"><span class="text-zinc-500">Aktuell geladen:</span><span>${esc(APP_VERSION)}</span></div>
    <div class="flex justify-between gap-2"><span class="text-zinc-500">Verfügbar:</span><span class="text-amber-300">${esc(appRemoteVersion || 'neu')}</span></div>
  </div>
  <div class="flex justify-end gap-2 pt-1">
    <button type="button" data-close="dlgUpdate" class="border border-border rounded px-3 py-1.5 text-sm hover:bg-cardHover">Später</button>
    <button type="button" id="btnConfirmUpdate" class="bg-amber-500 text-black font-medium rounded px-3 py-1.5 text-sm hover:bg-amber-400">Jetzt neu laden</button>
  </div>`;
  $('#btnConfirmUpdate').onclick = () => { dlg.close(); applyAppUpdate(); };
  dlg.showModal();
}

function onHeaderVersionClick(forceCheck = false) {
  if (appVersionStatus === 'outdated' && !forceCheck) {
    openUpdateDialog();
    return;
  }
  checkAppVersion(true);
}

/* ---------- Init ---------- */
window.addEventListener('storage', e => {
  if (e.key !== LS_KEY) return;
  state = loadState();
  render();
});
render();

if (state.settings.sbUrl && state.settings.sbKey) {
  sbPull().catch(err => console.warn('Initialer Supabase-Pull fehlgeschlagen:', err));
}

(() => {
  const btn = $('#headerVersionBtn');
  if (btn) btn.onclick = () => onHeaderVersionClick();
  updateHeaderVersionUi();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').then(reg => {
      if (reg && reg.waiting) {
        appVersionStatus = 'outdated';
        updateHeaderVersionUi();
      }
      if (reg) {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              appVersionStatus = 'outdated';
              updateHeaderVersionUi();
            }
          });
        });
      }
    }).catch(() => {});
  }
  setTimeout(() => checkAppVersion(false), 1200);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkAppVersion(false);
  });
  window.addEventListener('focus', () => checkAppVersion(false));
  window.addEventListener('online', () => checkAppVersion(false));
})();