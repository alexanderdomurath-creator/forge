#!/usr/bin/env node
/* Keep-Takeout -> Forge-JSON.  Nutzung: node keep-to-forge.js <Takeout/Keep-Ordner> [out.json]
   Betreff-Format: "[Backlog] [Forge] BL-01: Titel"  */
const fs = require('fs'), path = require('path');
const dir = process.argv[2], out = process.argv[3] || 'forge-import.json';
if (!dir) { console.error('Usage: node keep-to-forge.js <Takeout/Keep-Ordner> [out.json]'); process.exit(1); }

const TAGS = ['ember', 'Stash', 'Forge', 'Shared'];
const iso = us => us ? new Date(Number(us) / 1000).toISOString() : new Date().toISOString();
const items = [], skipped = [], seen = new Set();
let auto = 0;

for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const n = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (n.isTrashed) { skipped.push(f + ' (Papierkorb)'); continue; }
  const raw = (n.title || '').trim();
  const m = /^((?:\[[^\]]+\]\s*)*)(?:(BL-\d+)\s*[:\-–]\s*)?(.*)$/s.exec(raw);
  const brackets = [...m[1].matchAll(/\[([^\]]+)\]/g)].map(x => x[1].trim());
  if (!brackets.some(b => b.toLowerCase() === 'backlog')) { skipped.push(f); continue; }
  const tagHit = brackets.find(b => TAGS.some(t => t.toLowerCase() === b.toLowerCase()));
  const app_tag = tagHit ? TAGS.find(t => t.toLowerCase() === tagHit.toLowerCase()) : 'Shared';
  let id = m[2];
  const orig = id; let renum = false;
  if (!id || seen.has(id)) { id = 'TMP-' + (++auto); renum = true; }
  seen.add(id);

  const list = Array.isArray(n.listContent) ? n.listContent : [];
  const text = [n.textContent || '', ...list.map(l => `- [${l.isChecked ? 'x' : ' '}] ${l.text}`)].filter(Boolean).join('\n');
  const labels = (n.labels || []).map(l => l.name.toLowerCase());
  const allChecked = list.length > 0 && list.every(l => l.isChecked);
  const done = n.isArchived || allChecked || labels.includes('done') || /\b(done|erledigt)\b/i.test(brackets.join(' '));
  const pm = /prio(?:rität|rity)?\s*[:=]\s*(high|hoch|medium|mittel|low|niedrig)/i.exec(text);
  const priority = pm ? ({ high: 'HIGH', hoch: 'HIGH', medium: 'MEDIUM', mittel: 'MEDIUM', low: 'LOW', niedrig: 'LOW' })[pm[1].toLowerCase()] : (n.isPinned ? 'HIGH' : 'MEDIUM');

  items.push({
    id, app_tag, issue_type: (labels.includes('bug') || brackets.some(b => b.toLowerCase() === 'bug')) ? 'BUG' : 'FEATURE', area: '', title: m[3].trim() || '(ohne Titel)', description: renum ? [text, `(Keep-ID: [${app_tag}] ${orig || '-'})`].filter(Boolean).join('\n\n') : text, _renum: renum,
    status: done ? 'DONE' : 'OPEN', priority, acceptance_criteria: [], handover_spec: '', user_guide: '',
    created_at: iso(n.createdTimestampUsec), updated_at: iso(n.userEditedTimestampUsec)
  });
}
/* Kollisionen (BL-01 je App) bekommen fortlaufende neue IDs nach der höchsten vorhandenen */
let max = Math.max(0, ...items.map(i => +(/^BL-(\d+)$/.exec(i.id) || [0, 0])[1]));
for (const i of items) { if (i._renum) { const old = i.id; i.id = 'BL-' + String(++max).padStart(2, '0'); console.warn(`Neue ID: [${i.app_tag}] ${i.title} -> ${i.id}`); } delete i._renum; }
items.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
fs.writeFileSync(out, JSON.stringify({ app: 'forge', exported_at: new Date().toISOString(), items }, null, 2));
const c = k => items.filter(i => i.status === k).length;
console.log(`${items.length} Items (OPEN ${c('OPEN')}, DONE ${c('DONE')}) -> ${out}`);
if (skipped.length) console.log(`${skipped.length} Notizen ohne [Backlog]-Präfix/im Papierkorb übersprungen.`);
s