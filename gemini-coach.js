/* Forge – AI Coach (Gemini Function Calling) */
const coachHistory = []; // Gemini "contents", nur im Arbeitsspeicher
const COACH_TOOLS = [{ functionDeclarations: [
  { name: 'getOpenTasks', description: 'Liefert Tickets (standardmäßig nicht erledigte), optional gefiltert.', parameters: { type: 'OBJECT', properties: { app_tag: { type: 'STRING', enum: APP_TAGS }, issue_type: { type: 'STRING', enum: ISSUE_TYPES }, priority: { type: 'STRING', enum: PRIOS }, status: { type: 'STRING', enum: STATUSES } } } },
  { name: 'getTicketDetails', description: 'Liefert alle Details eines Tickets inkl. Beschreibung, Akzeptanzkriterien, Handover-Spec, Umsetzungsnotiz und Anwenderanleitung.', parameters: { type: 'OBJECT', properties: { id: { type: 'STRING' } }, required: ['id'] } },
  { name: 'addBacklogItem', description: 'Legt ein neues Ticket an; ID wird automatisch vergeben.', parameters: { type: 'OBJECT', properties: { app_tag: { type: 'STRING', enum: APP_TAGS }, issue_type: { type: 'STRING', enum: ISSUE_TYPES }, area: { type: 'STRING' }, title: { type: 'STRING' }, description: { type: 'STRING' }, priority: { type: 'STRING', enum: PRIOS }, parent_id: { type: 'STRING' }, depends_on: { type: 'ARRAY', items: { type: 'STRING' } }, handover_spec: { type: 'STRING' } }, required: ['app_tag', 'title', 'priority'] } },
  { name: 'updateStatus', description: 'Ändert Status, Priorität, Issue-Typ, Abhängigkeiten, Fertigstellungskommentar und/oder Anwenderanleitung eines Tickets.', parameters: { type: 'OBJECT', properties: { id: { type: 'STRING' }, status: { type: 'STRING', enum: STATUSES }, priority: { type: 'STRING', enum: PRIOS }, issue_type: { type: 'STRING', enum: ISSUE_TYPES }, parent_id: { type: 'STRING' }, depends_on: { type: 'ARRAY', items: { type: 'STRING' } }, completion_note: { type: 'STRING' }, user_guide: { type: 'STRING' } }, required: ['id'] } }
] }];
const COACH_FN = {
  getOpenTasks: a => ({ tasks: getOpenTasks(a) }),
  getTicketDetails: ({ id }) => {
    const t = state.items.find(i => i.id === String(id || '').trim().toUpperCase() && !i.deleted_at);
    return t ? { ticket: t } : { error: 'Ticket nicht gefunden' };
  },
  addBacklogItem: a => { const it = addBacklogItem(a); return { ok: true, id: it.id, title: it.title }; },
  updateStatus: a => {
    const t = state.items.find(i => i.id === a.id && !i.deleted_at);
    if (!t) return { ok: false, error: 'Ticket nicht gefunden' };
    if (a.parent_id !== undefined) t.parent_id = a.parent_id ? String(a.parent_id).trim().toUpperCase() : null;
    if (Array.isArray(a.depends_on)) t.depends_on = a.depends_on.map(s => String(s).trim().toUpperCase()).filter(Boolean);
    const it = updateStatus(a);
    return { ok: true, id: it.id, status: it.status, priority: it.priority, issue_type: it.issue_type };
  }
};
function coachBubble(html, cls = '') { const l = $('#aiLog'); const d = document.createElement('div'); d.className = 'rounded p-2 ' + cls; d.innerHTML = html; l.appendChild(d); l.scrollTop = l.scrollHeight; }
async function coachSend(text) {
  const key = geminiKey();
  if (!key) return coachBubble('Kein Gemini-API-Key in den Einstellungen.', 'bg-red-950');
  coachBubble(esc(text), 'bg-bg ml-8');
  coachHistory.push({ role: 'user', parts: [{ text }] });
  const sys = `Du bist der Forge AI Coach für ein Backlog der Apps ember (Health/Ernährung/Lager), Stash (Buchhaltung) und Forge. Antworte knapp auf Deutsch. Nutze die Tools für Ticket-Aktionen; erfinde keine IDs. Bei Fragen zu Testfällen lade das Ticket über getTicketDetails und leite konkrete Positiv-, Negativ- und Randfälle aus Anwenderanleitung, Akzeptanzkriterien und Handover-Spec ab. Heute: ${new Date().toISOString().slice(0, 10)}.`;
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
        if (fc.name !== 'getOpenTasks' && fc.name !== 'getTicketDetails') coachBubble(`<span class="inline-flex items-center gap-1.5">${typeof icon === 'function' ? icon('check', 'w-3.5 h-3.5 text-emerald-400') : '✓'}<b>${esc(fc.name)}</b></span><br><span class="text-xs text-zinc-400">${esc(JSON.stringify(out))}</span>`, 'bg-emerald-950 border border-emerald-800');
        return { functionResponse: { name: fc.name, response: out } };
      });
      coachHistory.push({ role: 'user', parts: resp });
    }
  } catch (e) { coachBubble('Fehler: ' + esc(e.message), 'bg-red-950'); }
}
let activeRecognition = null;
let mediaRecorder = null;
let micBusy = false;

function setMicUi(mode) {
  const btn = $('#aiMic');
  if (!btn) return;
  const ic = (name, cls) => (typeof icon === 'function' ? icon(name, cls) : '');
  if (mode === 'listening') {
    btn.innerHTML = ic('square', 'w-4 h-4') || '■';
    btn.disabled = false;
    btn.className = 'px-2 inline-flex items-center justify-center rounded bg-red-600 text-white animate-pulse';
    btn.title = 'Aufnahme stoppen';
  } else if (mode === 'transcribing') {
    btn.innerHTML = ic('loader', 'w-4 h-4 animate-spin') || '…';
    btn.disabled = true;
    btn.className = 'px-2 inline-flex items-center justify-center rounded opacity-60';
    btn.title = 'Transkribiere…';
  } else {
    btn.innerHTML = ic('mic', 'w-4 h-4') || '🎤';
    btn.disabled = false;
    btn.className = 'px-2 inline-flex items-center justify-center rounded text-zinc-300 hover:text-zinc-100';
    btn.title = 'Spracheingabe starten';
  }
}

function stopActiveMic() {
  if (activeRecognition) { try { activeRecognition.stop(); } catch (e) {} }
  if (mediaRecorder && mediaRecorder.state === 'recording') { try { mediaRecorder.stop(); } catch (e) {} }
}

function appendTranscript(txt) {
  const inp = $('#aiInput');
  const clean = (txt || '').trim();
  if (!clean) return;
  const cur = inp.value.trim();
  inp.value = cur ? `${cur} ${clean}` : clean;
  inp.focus();
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(',')[1] || '');
    fr.onerror = () => reject(fr.error || new Error('Audio-Konvertierung fehlgeschlagen'));
    fr.readAsDataURL(blob);
  });
}

async function transcribeWithGemini(blob) {
  const key = geminiKey();
  if (!key) throw new Error('Kein Gemini-API-Key in den Einstellungen.');
  const data = await blobToBase64(blob);
  const mimeType = (blob.type || 'audio/webm').split(';')[0];
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${state.settings.geminiModel}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType, data } },
          { text: 'Transkribiere diese Sprachnachricht wortgetreu auf Deutsch. Gib nur den reinen Text ohne Anführungszeichen oder Kommentare zurück.' }
        ]
      }]
    })
  });
  if (!r.ok) throw new Error((await r.text()).slice(0, 150));
  const parts = ((await r.json()).candidates || [{}])[0].content?.parts || [];
  return parts.filter(p => p.text).map(p => p.text).join('').trim();
}

async function startMediaRecorder() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    return toast('Spracheingabe nicht unterstützt (HTTPS oder Browser-Berechtigung erforderlich).');
  }
  if (!geminiKey()) {
    return toast('Spracheingabe im Browser nicht verfügbar – bitte Gemini-API-Key hinterlegen.');
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    const msg = (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError')
      ? 'Mikrofon-Zugriff verweigert – bitte im Browser erlauben.'
      : 'Mikrofon-Fehler: ' + e.message;
    return toast(msg);
  }
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  const chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
  rec.onstop = async () => {
    stream.getTracks().forEach(t => t.stop());
    mediaRecorder = null;
    const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
    if (!blob.size) { setMicUi('idle'); return; }
    micBusy = true;
    setMicUi('transcribing');
    try {
      const text = await transcribeWithGemini(blob);
      if (!text) toast('Keine Sprache erkannt.');
      else appendTranscript(text);
    } catch (e) {
      toast('Transkription fehlgeschlagen: ' + e.message);
    } finally {
      micBusy = false;
      setMicUi('idle');
    }
  };
  mediaRecorder = rec;
  setMicUi('listening');
  rec.start();
}

function startSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return startMediaRecorder();
  const r = new SR();
  r.lang = 'de-DE';
  r.interimResults = true;
  const base = $('#aiInput').value.trim();
  let fallbackTriggered = false;
  r.onstart = () => { activeRecognition = r; setMicUi('listening'); };
  r.onresult = ev => {
    const txt = Array.from(ev.results).map(res => res[0].transcript).join('').trim();
    $('#aiInput').value = base ? `${base} ${txt}`.trim() : txt;
  };
  r.onerror = ev => {
    activeRecognition = null;
    setMicUi('idle');
    if (ev.error === 'aborted') return;
    if ((ev.error === 'network' || ev.error === 'service-not-allowed') && navigator.mediaDevices?.getUserMedia && window.MediaRecorder && geminiKey()) {
      fallbackTriggered = true;
      $('#aiInput').value = base;
      startMediaRecorder();
      return;
    }
    const msgs = {
      'not-allowed': 'Mikrofon-Zugriff verweigert – bitte im Browser erlauben.',
      'permission-denied': 'Mikrofon-Zugriff verweigert – bitte im Browser erlauben.',
      'audio-capture': 'Kein Mikrofon gefunden.',
      'no-speech': 'Keine Sprache erkannt.',
      'network': 'Spracherkennung nicht erreichbar (Browser blockiert ggf. den Dienst).',
      'service-not-allowed': 'Spracherkennung vom Browser blockiert.'
    };
    toast(msgs[ev.error] || ('Spracheingabe-Fehler: ' + ev.error));
  };
  r.onend = () => {
    activeRecognition = null;
    if (!fallbackTriggered && !mediaRecorder && !micBusy) setMicUi('idle');
    if ($('#aiInput').value) $('#aiInput').focus();
  };
  try {
    activeRecognition = r;
    setMicUi('listening');
    r.start();
  } catch (e) {
    activeRecognition = null;
    setMicUi('idle');
    toast('Spracheingabe konnte nicht gestartet werden: ' + e.message);
  }
}

$('#fabAI').onclick = () => $('#drawer').classList.toggle('hidden');
$('#aiClose').onclick = () => { stopActiveMic(); $('#drawer').classList.add('hidden'); };
$('#aiForm').onsubmit = e => { e.preventDefault(); stopActiveMic(); const v = $('#aiInput').value.trim(); if (v) { $('#aiInput').value = ''; coachSend(v); } };
$('#aiMic').onclick = () => {
  if (micBusy) return;
  if (activeRecognition || (mediaRecorder && mediaRecorder.state === 'recording')) {
    stopActiveMic();
    return;
  }
  startSpeechRecognition();
};

async function generateTestCasesWithGemini(it) {
  const key = geminiKey();
  if (!key) throw new Error('Kein Gemini-API-Key in den Einstellungen.');
  const prompt = [
    'Leite aus dem folgenden Ticket praxisnahe, direkt ausführbare Testfälle auf Deutsch ab.',
    'Nutze besonders die Anwenderanleitung (konkreter Bedienpfad), die Akzeptanzkriterien und die Handover-Spec (Rand-/Fehlerfälle).',
    'Antworte ausschließlich als valides JSON-Array ohne Markdown-Text drumherum.',
    'Jedes Element hat exakt diese Felder:',
    '{"category":"Anleitung|Akzeptanz|Randfall|Negativ","title":"...","precondition":"...","steps":["Schritt 1","Schritt 2"],"expected":"..."}',
    '',
    buildTicketMarkdown(it, { includeNote: true })
  ].join('\n');
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${state.settings.geminiModel}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] })
  });
  if (!r.ok) throw new Error((await r.text()).slice(0, 150));
  const raw = (((await r.json()).candidates || [{}])[0].content?.parts || []).filter(p => p.text).map(p => p.text).join('').trim();
  const jsonText = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) throw new Error('Unerwartetes Antwortformat');
  const allowedCat = new Set(['Anleitung', 'Akzeptanz', 'Randfall', 'Negativ']);
  return parsed.map((c, idx) => ({
    id: 'TC-' + String(idx + 1).padStart(2, '0'),
    category: allowedCat.has(c.category) ? c.category : 'Anleitung',
    title: String(c.title || `Testfall ${idx + 1}`).trim(),
    precondition: String(c.precondition || '').trim(),
    steps: Array.isArray(c.steps) ? c.steps.map(s => String(s).trim()).filter(Boolean) : [],
    expected: String(c.expected || '').trim(),
    done: false
  })).filter(c => c.title);
}
