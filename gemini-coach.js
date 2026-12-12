/* Forge – AI Coach (Gemini Function Calling) */
const coachHistory = []; // Gemini "contents", nur im Arbeitsspeicher
const COACH_TOOLS = [{ functionDeclarations: [
  { name: 'getOpenTasks', description: 'Liefert Tickets (standardmäßig nicht erledigte), optional gefiltert.', parameters: { type: 'OBJECT', properties: { app_tag: { type: 'STRING', enum: APP_TAGS }, priority: { type: 'STRING', enum: PRIOS }, status: { type: 'STRING', enum: STATUSES } } } },
  { name: 'addBacklogItem', description: 'Legt ein neues Ticket an; ID wird automatisch vergeben.', parameters: { type: 'OBJECT', properties: { app_tag: { type: 'STRING', enum: APP_TAGS }, area: { type: 'STRING' }, title: { type: 'STRING' }, description: { type: 'STRING' }, priority: { type: 'STRING', enum: PRIOS }, handover_spec: { type: 'STRING' } }, required: ['app_tag', 'title', 'priority'] } },
  { name: 'updateStatus', description: 'Ändert Status und/oder Priorität eines Tickets.', parameters: { type: 'OBJECT', properties: { id: { type: 'STRING' }, status: { type: 'STRING', enum: STATUSES }, priority: { type: 'STRING', enum: PRIOS } }, required: ['id'] } }
,{
    name: 'updateStatus',
    description: 'Ändert Status, Priorität und/oder Fertigstellungskommentar eines Tickets.',
    parameters: {
      type: 'OBJECT',
      properties: {
        id: { type: 'STRING' },
        status: { type: 'STRING', enum: STATUSES },
        priority: { type: 'STRING', enum: PRIOS },
        completion_note: { type: 'STRING', description: 'Optionaler Fertigstellungskommentar oder Umsetzungsnotiz.' }
      },
      required: ['id']
    }
  }
] }];
const COACH_FN = {
  getOpenTasks: a => ({ tasks: getOpenTasks(a) }),
  addBacklogItem: a => { const it = addBacklogItem(a); return { ok: true, id: it.id, title: it.title }; },
  updateStatus: a => { const it = updateStatus(a); return it ? { ok: true, id: it.id, status: it.status, priority: it.priority } : { ok: false, error: 'Ticket nicht gefunden' }; }
};

function updateStatus({ id, status, priority, completion_note }) {
  const it = state.items.find(i => i.id === id && !i.deleted_at);
  if (!it) return null;
  if (STATUSES.includes(status)) it.status = status;
  if (PRIOS.includes(priority)) it.priority = priority;
  if (typeof completion_note === 'string') it.completion_note = completion_note;
  it.updated_at = nowIso(); saveState(); return it;
}

function coachBubble(html, cls = '') { const l = $('#aiLog'); const d = document.createElement('div'); d.className = 'rounded p-2 ' + cls; d.innerHTML = html; l.appendChild(d); l.scrollTop = l.scrollHeight; }
async function coachSend(text) {
  const key = geminiKey();
  if (!key) return coachBubble('Kein Gemini-API-Key in den Einstellungen.', 'bg-red-950');
  coachBubble(esc(text), 'bg-bg ml-8');
  coachHistory.push({ role: 'user', parts: [{ text }] });
  const sys = `Du bist der Forge AI Coach für ein Backlog der Apps ember (Health/Ernährung/Lager), Stash (Buchhaltung) und Forge. Antworte knapp auf Deutsch. Nutze die Tools für Ticket-Aktionen; erfinde keine IDs. Heute: ${new Date().toISOString().slice(0, 10)}.`;
  try {
    for (let round = 0; round < 5; round++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${state.settings.geminiModel}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: coachHistory, tools: COACH_TOOLS })
      });
      if (!r.ok) throw new Error((await r.text()).slice(0, 150));
      const parts = ((await r.json()).candidates || [{}])[0].content?.parts || [];
      coachHistory.push({ role: 'model', parts });
      const calls = parts.filter(p => p.functionCall);
      const txt = parts.filter(p => p.text).map(p => p.text).join('');
      if (txt) coachBubble(esc(txt).replace(/\n/g, '<br>'), 'bg-zinc-800 mr-8');
      if (!calls.length) return;
      const resp = calls.map(({ functionCall: fc }) => {
        let out; try { out = COACH_FN[fc.name] ? COACH_FN[fc.name](fc.args || {}) : { error: 'unbekannt' }; } catch (e) { out = { error: e.message }; }
        if (fc.name !== 'getOpenTasks') coachBubble(`✅ <b>${esc(fc.name)}</b><br><span class="text-xs text-zinc-400">${esc(JSON.stringify(out))}</span>`, 'bg-emerald-950 border border-emerald-800');
        return { functionResponse: { name: fc.name, response: out } };
      });
      coachHistory.push({ role: 'user', parts: resp });
    }
  } catch (e) { coachBubble('Fehler: ' + esc(e.message), 'bg-red-950'); }
}
$('#fabAI').onclick = () => $('#drawer').classList.toggle('hidden');
$('#aiClose').onclick = () => $('#drawer').classList.add('hidden');
$('#aiForm').onsubmit = e => { e.preventDefault(); const v = $('#aiInput').value.trim(); if (v) { $('#aiInput').value = ''; coachSend(v); } };
$('#aiMic').onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast('Spracheingabe nicht unterstützt');
  const r = new SR(); r.lang = 'de-DE';
  r.onresult = ev => { $('#aiInput').value = ev.results[0][0].transcript; };
  r.start();
};
