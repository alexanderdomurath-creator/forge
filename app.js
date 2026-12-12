/* Forge – Core: State, Rendering, Import/Export, Supabase-Sync */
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
const STATUSES = ['OPEN', 'IN_PROGRESS', 'REVIEW', 'DONE'];
const PRIOS = ['HIGH', 'MEDIUM', 'LOW'];
const ST_LABEL = { OPEN: 'Offen', IN_PROGRESS: 'In Arbeit', REVIEW: 'Review', DONE: 'Erledigt' };
const PR_LABEL = { HIGH: 'Hoch', MEDIUM: 'Mittel', LOW: 'Niedrig' };
const PR_COLOR = { HIGH: 'text-red-400', MEDIUM: 'text-amber-400', LOW: 'text-zinc-400' };

let state = loadState();
const ui = { app: 'Alle', q: '', prio: '', view: 'board', tab: 'OPEN', sb: 'off', drive: 'off' };

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowIso = () => new Date().toISOString();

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
  if (typeof i.status === 'string') i.status = i.status.toUpperCase().replace(/[\s-]+/g, '_');
  if (typeof i.priority === 'string') i.priority = i.priority.toUpperCase();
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
    area: String(i.area || ''),
    title: String(i.title || '(ohne Titel)'),
    description: String(i.description || ''),
    status: STATUSES.includes(i.status) ? i.status : 'OPEN',
    priority: PRIOS.includes(i.priority) ? i.priority : 'MEDIUM',
    acceptance_criteria: Array.isArray(i.acceptance_criteria) ? i.acceptance_criteria.map(String) : [],
    handover_spec: String(i.handover_spec || ''),
    completion_note: String(i.completion_note || ''),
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
function nextId() {
  let max = 0;
  state.items.forEach(i => { const m = /^BL-(\d+)$/.exec(i.id); if (m) max = Math.max(max, +m[1]); });
  return 'BL-' + String(max + 1).padStart(2, '0');
}
function getOpenTasks({ app_tag, priority, status } = {}) {
  return live().filter(i => (status ? i.status === status : i.status !== 'DONE') && (!app_tag || i.app_tag === app_tag) && (!priority || i.priority === priority))
    .map(({ id, app_tag, area, title, status, priority }) => ({ id, app_tag, area, title, status, priority }));
}
function addBacklogItem(a) {
  const it = normalizeItem({ ...a, id: nextId(), status: 'OPEN' });
  state.items.push(it); saveState(); return it;
}
function updateStatus({ id, status, priority, completion_note }) {
  const it = state.items.find(i => i.id === id && !i.deleted_at);
  if (!it) return null;
  const wasDone = it.status === 'DONE';
  if (STATUSES.includes(status)) it.status = status;
  if (PRIOS.includes(priority)) it.priority = priority;
  if (typeof completion_note === 'string') it.completion_note = completion_note;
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
function buildPrompt(it) {
  const ac = it.acceptance_criteria.length ? it.acceptance_criteria.map(a => '- ' + a).join('\n') : '- (keine definiert)';
  return `# Aufgabe ${it.id}: ${it.title}\n\n**Scope:** ${it.app_tag}${it.area ? ' / ' + it.area : ''}\n**Priorität:** ${PR_LABEL[it.priority]} | **Status:** ${ST_LABEL[it.status]}\n\n## Beschreibung\n${it.description || '-'}\n\n## Akzeptanzkriterien\n${ac}\n\n## Handover-Spezifikation\n${it.handover_spec || '-'}\n`;
}
function exportJson() { return JSON.stringify({ app: 'forge', exported_at: nowIso(), items: live() }, null, 2); }

/* ---------- UI Helfer ---------- */
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); try { t.popover = 'manual'; t.hidePopover(); t.showPopover(); } catch (e) {} clearTimeout(toast._t); toast._t = setTimeout(() => { t.classList.add('hidden'); try { t.hidePopover(); } catch (e) {} }, 3500); }
async function copyText(txt, msg) { try { await navigator.clipboard.writeText(txt); toast(msg || 'Kopiert'); } catch (e) { prompt('Kopieren:', txt); } }
function download(name, txt) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }

function filtered() {
  const q = ui.q.toLowerCase();
  return live().filter(i => (ui.app === 'Alle' || i.app_tag === ui.app) && (!ui.prio || i.priority === ui.prio) &&
    (!q || (i.id + ' ' + i.title + ' ' + i.description + ' ' + i.area).toLowerCase().includes(q)))
    .sort((a, b) => PRIOS.indexOf(a.priority) - PRIOS.indexOf(b.priority) || b.updated_at.localeCompare(a.updated_at));
}
function card(i) {
  const idx = STATUSES.indexOf(i.status);
  const byId = new Map(live().map(x => [x.id, x]));
  const openBlockers = (i.depends_on || []).filter(d => { const t = byId.get(d); return t && t.status !== 'DONE'; });
  const childCount = live().filter(c => c.parent_id === i.id).length;
  const badges = [
    i.parent_id ? `<span class="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">↳ ${esc(i.parent_id)}</span>` : '',
    childCount ? `<span class="px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300">📦 ${childCount} Sub</span>` : '',
    openBlockers.length ? `<span class="px-1.5 py-0.5 rounded bg-red-950/80 text-red-300">🔒 ${esc(openBlockers.join(', '))}</span>` : ''
  ].filter(Boolean).join(' ');

  return `<div class="bg-card hover:bg-cardHover border border-border rounded p-2 text-sm cursor-pointer" draggable="true" data-id="${esc(i.id)}">
    <div class="flex justify-between text-xs"><span class="text-zinc-500">${esc(i.id)} · ${esc(i.app_tag)}${i.area ? ' · ' + esc(i.area) : ''}</span><span class="${PR_COLOR[i.priority]}">${PR_LABEL[i.priority]}</span></div>
    <div class="font-medium my-1">${esc(i.title)}</div>
    ${badges ? `<div class="flex flex-wrap gap-1 text-[11px] mb-1.5">${badges}</div>` : ''}
    <div class="flex justify-end gap-1">
      <button data-mv="-1" ${idx === 0 ? 'disabled' : ''} class="px-2 border border-border rounded disabled:opacity-30">←</button>
      <button data-mv="1" ${idx === STATUSES.length - 1 ? 'disabled' : ''} class="px-2 border border-border rounded disabled:opacity-30">→</button>
    </div></div>`;
}
function render() {
  $('#pills').innerHTML = ['Alle', 'ember', 'Stash', 'Forge'].map(p => `<button data-app="${p}" class="px-3 py-1 rounded-full text-xs border ${ui.app === p ? 'bg-amber-500 text-black border-amber-500' : 'border-border bg-card'}">${p}</button>`).join('');
  $('#viewToggle').textContent = ui.view === 'board' ? 'Liste' : 'Board';
  const dot = c => `<span class="inline-block w-2 h-2 rounded-full ${c}"></span>`;
  const col = { off: 'bg-zinc-600', ok: 'bg-emerald-500', busy: 'bg-amber-400', err: 'bg-red-500' };
  $('#syncBadges').innerHTML = `${dot(col[ui.sb])}<span class="hidden sm:inline">DB</span> ${dot(col[ui.drive])}<span class="hidden sm:inline">Drive</span>`;
  const items = filtered(), main = $('#main'), tabs = $('#tabs');
  const mobile = matchMedia('(max-width:767px)').matches;
  if (ui.view === 'list') {
    tabs.classList.add('hidden');
    main.innerHTML = `<div class="space-y-1">${items.map(card).join('') || '<p class="text-zinc-500">Keine Tickets.</p>'}</div>`;
    return;
  }
  const cols = STATUSES;
  tabs.classList.toggle('hidden', !mobile); tabs.classList.toggle('flex', mobile);
  tabs.innerHTML = cols.map(s => `<button data-tab="${s}" class="flex-1 py-2 ${ui.tab === s ? 'border-b-2 border-amber-500 text-amber-400' : 'text-zinc-400'}">${ST_LABEL[s]} (${items.filter(i => i.status === s).length})</button>`).join('');
  const shown = mobile ? [ui.tab] : cols;
  main.innerHTML = `<div class="grid gap-3 ${mobile ? '' : 'grid-cols-4'}">${shown.map(s => `<div class="col rounded p-1 min-h-[8rem]" data-col="${s}"><h3 class="text-xs uppercase text-zinc-500 mb-2">${ST_LABEL[s]} (${items.filter(i => i.status === s).length})</h3><div class="space-y-2">${items.filter(i => i.status === s).map(card).join('')}</div></div>`).join('')}</div>`;
}

/* ---------- Ticket-Modal ---------- */
function openTicket(id) {
  const isNew = !id;
  const found = isNew ? null : state.items.find(i => i.id === id);
  if (!isNew && !found) return;
  const it = isNew ? normalizeItem({ id: 'NEU', app_tag: ui.app !== 'Alle' ? ui.app : 'Forge' }) : { ...found };
  const sel = (n, arr, v, lab) => `<select name="${n}" class="w-full bg-bg border border-border rounded px-3 py-2">${arr.map(o => `<option value="${o}" ${o === v ? 'selected' : ''}>${lab ? lab[o] : o}</option>`).join('')}</select>`;
  const inp = 'w-full bg-bg border border-border rounded px-3 py-2';
  const children = isNew ? [] : live().filter(c => c.parent_id === it.id);
  const chip = (tid, prefix = '') => {
    const t = live().find(x => x.id === tid);
    const done = t && t.status === 'DONE';
    return `<button type="button" data-jump="${esc(tid)}" class="px-2 py-0.5 rounded border border-border text-xs ${done ? 'text-emerald-400 line-through' : 'text-amber-300'} hover:bg-cardHover">${prefix}${esc(tid)}${t ? ': ' + esc(t.title) : ''}</button>`;
  };
  const linksHtml = isNew ? '' : [
    it.parent_id ? `<div class="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400"><span>Hauptticket:</span>${chip(it.parent_id, '↳ ')}</div>` : '',
    children.length ? `<div class="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400"><span>Untertickets:</span>${children.map(c => chip(c.id)).join('')}</div>` : '',
    (it.depends_on || []).length ? `<div class="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400"><span>Voraussetzungen:</span>${it.depends_on.map(d => chip(d, '🔒 ')).join('')}</div>` : ''
  ].filter(Boolean).join('');

  $('#ticketBody').innerHTML = `<form id="tForm" class="flex flex-col gap-3 text-base min-h-full">
    <div class="flex justify-between"><b>${isNew ? 'Neues Ticket' : esc(it.id)}</b><button type="button" data-close="dlgTicket">✕</button></div>
    <input name="title" required value="${esc(it.title === '(ohne Titel)' ? '' : it.title)}" placeholder="Titel" class="${inp}">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">${sel('app_tag', APP_TAGS, it.app_tag)}<input name="area" value="${esc(it.area)}" placeholder="Bereich" class="${inp}">${sel('priority', PRIOS, it.priority, PR_LABEL)}${sel('status', STATUSES, it.status, ST_LABEL)}</div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
      <input name="parent_id" value="${esc(it.parent_id || '')}" placeholder="Hauptticket-ID (z. B. BL-06)" class="${inp}">
      <input name="depends_on" value="${esc((it.depends_on || []).join(', '))}" placeholder="Abhängig von (z. B. BL-01, BL-03)" class="${inp}">
    </div>
    ${linksHtml ? `<div class="space-y-1.5 bg-bg/60 border border-border rounded p-2">${linksHtml}</div>` : ''}
    <textarea name="description" rows="8" placeholder="Beschreibung" class="${inp} flex-[3] min-h-[8rem] leading-relaxed">${esc(it.description)}</textarea>
    <textarea name="ac" rows="4" placeholder="Akzeptanzkriterien (eine pro Zeile)" class="${inp} flex-[2] min-h-[6rem]">${esc(it.acceptance_criteria.join('\n'))}</textarea>
    <textarea name="handover_spec" rows="6" placeholder="Handover-Spec (Markdown)" class="${inp} flex-[2] min-h-[7rem] font-mono text-sm">${esc(it.handover_spec)}</textarea>
    <textarea name="completion_note" rows="5" placeholder="Fertigstellungskommentar / Umsetzungsnotizen…" class="${inp} flex-[2] min-h-[6rem] font-mono text-sm border-emerald-900/60">${esc(it.completion_note)}</textarea>
    <div class="flex flex-wrap gap-2 justify-between">
      <div class="flex gap-2"><button class="bg-amber-500 text-black rounded px-3 py-1">Speichern</button>
      ${isNew ? '' : '<button type="button" id="tPrompt" class="border border-border rounded px-3 py-1">Antigravity-Prompt kopieren</button>'}</div>
      ${isNew ? '' : '<button type="button" id="tDel" class="text-red-400 px-2">Löschen</button>'}
    </div></form>`;
  $('#dlgTicket').showModal();
  $('#ticketBody').querySelectorAll('[data-jump]').forEach(b => { b.onclick = () => openTicket(b.dataset.jump); });
  if (!isNew) {
    $('#tPrompt').onclick = () => copyText(buildPrompt(it), 'Prompt kopiert');
    $('#tDel').onclick = () => {
      if (!confirm('Ticket ' + it.id + ' wirklich löschen?')) return;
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
      area: d.area.trim(),
      title: d.title.trim(),
      description: d.description,
      status: d.status,
      priority: d.priority,
      parent_id: parentId !== it.id ? parentId : null,
      depends_on: [...new Set(deps)],
      handover_spec: d.handover_spec,
      completion_note: d.completion_note,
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
}

/* ---------- Import / Export ---------- */
function openIO() {
  $('#ioBody').innerHTML = `<div class="flex justify-between"><b>Import / Export</b><button data-close="dlgIO">✕</button></div>
  <div class="flex flex-wrap gap-2 text-sm"><button id="ioCopy" class="border border-border rounded px-3 py-1">JSON kopieren</button><button id="ioDl" class="border border-border rounded px-3 py-1">JSON herunterladen</button>
  <label class="border border-border rounded px-3 py-1 cursor-pointer">Datei wählen<input id="ioFile" type="file" accept=".json,application/json" class="hidden"></label></div>
  <textarea id="ioText" rows="8" placeholder="JSON hier einfügen…" class="w-full bg-bg border border-border rounded p-2 text-xs font-mono"></textarea>
  <div id="ioPrev" class="text-sm text-zinc-400"></div><button id="ioApply" disabled class="bg-amber-500 text-black rounded px-3 py-1 text-sm disabled:opacity-40">Importieren</button>`;
  $('#dlgIO').showModal();
  let parsed = null;
  const preview = () => {
    parsed = null; $('#ioApply').disabled = true;
    const t = $('#ioText').value.trim(); if (!t) { $('#ioPrev').textContent = ''; return; }
    try { const j = JSON.parse(t); const arr = Array.isArray(j) ? j : j.items; if (!Array.isArray(arr)) throw 0; const r = mergeItems(arr, true); parsed = arr; $('#ioPrev').textContent = `${r.added} neue Tickets, ${r.updated} aktualisierte Tickets erkannt`; $('#ioApply').disabled = !(r.added || r.updated); }
    catch (e) { $('#ioPrev').textContent = 'Ungültiges JSON'; }
  };
  $('#ioText').oninput = preview;
  $('#ioCopy').onclick = () => copyText(exportJson(), 'JSON kopiert');
  $('#ioDl').onclick = () => download(`forge-backlog-${nowIso().slice(0, 10)}.json`, exportJson());
  $('#ioFile').onchange = async e => { const f = e.target.files[0]; if (f) { $('#ioText').value = await f.text(); preview(); } };
  $('#ioApply').onclick = () => { mergeItems(parsed); saveState(); $('#dlgIO').close(); toast('Importiert'); };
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
  $('#settingsBody').innerHTML = `<form id="sForm" autocomplete="off" class="space-y-2 text-sm"><div class="flex justify-between"><b>Einstellungen</b><button type="button" data-close="dlgSettings">✕</button></div>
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
  $('#sForm').onsubmit = e => { e.preventDefault(); read(); $('#dlgSettings').close(); toast('Gespeichert'); };
  $('#sbPullBtn').onclick = async () => { read(); await sbPull(); };
  $('#sbPushBtn').onclick = async () => { read(); await sbPush(); };
  $('#drConnect').onclick = () => { read(); driveConnect(); };
  $('#drPull').onclick = () => { read(); drivePull(); };
  $('#drPush').onclick = () => { read(); drivePush(); };
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  if (!(t instanceof Element)) return;
  if (t.dataset.close) return $('#' + t.dataset.close).close();
  if (t.dataset.app) { ui.app = t.dataset.app; return render(); }
  if (t.dataset.tab) { ui.tab = t.dataset.tab; return render(); }
  const c = t.closest('[data-id]'); if (!c || !c.closest('#main')) return;
  if (t.dataset.mv) { const it = state.items.find(i => i.id === c.dataset.id); if (!it) return; const n = STATUSES[STATUSES.indexOf(it.status) + +t.dataset.mv]; if (n) updateStatus({ id: it.id, status: n }); return; }
  openTicket(c.dataset.id);
});
$('#q').oninput = e => { ui.q = e.target.value; render(); };
$('#prio').onchange = e => { ui.prio = e.target.value; render(); };
$('#viewToggle').onclick = () => { ui.view = ui.view === 'board' ? 'list' : 'board'; render(); };
$('#btnSettings').onclick = openSettings;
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
  document.addEventListener('touchstart', e => {
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now();
    ok = e.touches.length === 1 && ui.view === 'board' && mob() && !document.querySelector('dialog[open]') && !e.target.closest('input,textarea,select,#pills');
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

/* ---------- Init ---------- */
render();

if (state.settings.sbUrl && state.settings.sbKey) {
  sbPull().catch(err => console.warn('Initialer Supabase-Pull fehlgeschlagen:', err));
}