import { PROBLEMS } from './data/problems.js';
import { TYPING_SNIPPETS, generateBoilerplate } from './data/snippets.js';
import { buildCustomProblem } from './engine/hintParser.js';
import { runJavaScriptTests } from './engine/sandbox.js';
import { analyzeCode } from './engine/analyzer.js';

const STORAGE_KEY = 'stepwise_platform_state_v1';
const TRIAL_DAILY_LIMIT = 5;

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

const DEMO_HINTS = [
  '<strong>Stage 1 — Key Observation:</strong> At value <code>x</code>, you only ever look for one partner: <code>target - x</code>.',
  '<strong>Stage 2 — Data Structure:</strong> Store visited values mapped to indices in a Hash Map so each lookup runs in <code>O(1)</code> average time.',
  '<strong>Stage 3 — Edge Cases:</strong> Check for <code>target - x</code> <em>before</em> inserting <code>x</code> so duplicates like <code>[3, 3]</code> never pair an index with itself.'
];

const defaultState = {
  view: 'landing',     // landing | app
  appTool: 'tutor',    // tutor | boilerplate | typing
  plan: 'trial',       // trial | pro
  importDate: todayKey(),
  importsToday: 0,
  activeProblemId: PROBLEMS[0].id,
  language: 'javascript',
  leftTab: 'problem',
  rightTab: 'tests',
  mobilePane: 'left',
  customProblems: [],
  perProblem: {},
  typingBestWpm: {}
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    const merged = { ...structuredClone(defaultState), ...parsed };
    if (merged.importDate !== todayKey()) {
      merged.importDate = todayKey();
      merged.importsToday = 0;
    }
    return merged;
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();
let demoStage = 0;
let lastRunResults = {};
let lastAnalysis = {};
let expandedTests = new Set();

// Typing drill runtime state
let typingSnippetId = TYPING_SNIPPETS[0].id;
let typingStartTime = null;
let typingTimer = null;

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

function allProblems() {
  return [...PROBLEMS, ...state.customProblems];
}

function getActiveProblem() {
  return allProblems().find(p => p.id === state.activeProblemId) || PROBLEMS[0];
}

function getProblemData(p) {
  if (!state.perProblem[p.id]) {
    state.perProblem[p.id] = {
      code: { ...p.starter },
      unlockedHints: 0,
      notes: '',
      reflections: {},
      customTests: [],
      status: 'unstarted'
    };
  }
  return state.perProblem[p.id];
}

function remainingTrialImports() {
  return Math.max(0, TRIAL_DAILY_LIMIT - state.importsToday);
}

// ---------- Navigation & Plan ----------

function renderShell() {
  const isApp = state.view === 'app';
  document.body.classList.toggle('view-landing', !isApp);
  document.body.classList.toggle('view-app', isApp);
  document.getElementById('landingView').classList.toggle('hidden', isApp);
  document.getElementById('appView').classList.toggle('hidden', !isApp);

  document.querySelectorAll('[data-app-tool]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.appTool === state.appTool);
  });
  document.getElementById('toolTutor').classList.toggle('active', state.appTool === 'tutor');
  document.getElementById('toolBoilerplate').classList.toggle('active', state.appTool === 'boilerplate');
  document.getElementById('toolTyping').classList.toggle('active', state.appTool === 'typing');

  const chipText = document.getElementById('planChipText');
  chipText.textContent = state.plan === 'pro'
    ? 'Pro Preview · Unlimited'
    : `Trial · ${remainingTrialImports()}/${TRIAL_DAILY_LIMIT} imports left`;

  document.getElementById('optTrial')?.classList.toggle('selected', state.plan === 'trial');
  document.getElementById('optPro')?.classList.toggle('selected', state.plan === 'pro');

  const quotaNote = document.getElementById('pasteQuotaNote');
  if (quotaNote) {
    quotaNote.textContent = state.plan === 'pro'
      ? 'Pro Preview active — unlimited daily problem imports.'
      : `Trial mode: ${remainingTrialImports()} of ${TRIAL_DAILY_LIMIT} imported problems remaining today.`;
  }
}

// ---------- Tutor Rendering ----------

function renderProblemStrip() {
  const strip = document.getElementById('problemStrip');
  const activeId = getActiveProblem().id;
  strip.innerHTML = allProblems().map(p => {
    const st = state.perProblem[p.id]?.status || 'unstarted';
    return `<button type="button" class="problem-chip ${p.id === activeId ? 'active' : ''}" data-pid="${escapeHtml(p.id)}">
      <span class="status-dot ${st}"></span>
      <span>${escapeHtml(p.title)}</span>
      <span class="chip-diff">${escapeHtml(p.difficulty)}</span>
    </button>`;
  }).join('');

  strip.querySelectorAll('[data-pid]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeProblemId = btn.dataset.pid;
      saveState();
      renderTutor();
    });
  });
  strip.querySelector('.problem-chip.active')?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
}

function renderProblemPanel(p, pd) {
  const diffClass = p.difficulty === 'Easy' ? 'badge-easy' : p.difficulty === 'Medium' ? 'badge-medium' : 'badge-custom';
  const examplesHtml = p.examples?.length
    ? `<div class="section-label">Examples</div>${p.examples.map(ex => `
      <div class="example-card">
        <div class="ex-line"><span class="ex-key">Input</span><span>${escapeHtml(ex.input)}</span></div>
        <div class="ex-line"><span class="ex-key">Output</span><span>${escapeHtml(ex.output)}</span></div>
        ${ex.explanation ? `<div class="ex-note">${escapeHtml(ex.explanation)}</div>` : ''}
      </div>`).join('')}`
    : '';
  const edgesHtml = p.suggestedEdges?.length
    ? `<div class="section-label">High-Risk Edge Cases</div><ul class="constraints-list">${p.suggestedEdges.map(e => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`
    : '';

  document.getElementById('panelProblem').innerHTML = `
    <div class="problem-header">
      <h1>${escapeHtml(p.title)}</h1>
      <div class="meta-row">
        <span class="badge ${diffClass}">${escapeHtml(p.difficulty)}</span>
        <span class="badge">${escapeHtml(p.pattern)}</span>
        <span class="badge">${escapeHtml(p.sourceTag)}</span>
        ${pd.status === 'solved' ? '<span class="badge badge-easy">Solved</span>' : ''}
      </div>
    </div>
    <p class="problem-desc">${escapeHtml(p.description)}</p>
    ${examplesHtml}
    <div class="section-label">Constraints</div>
    <ul class="constraints-list">${(p.constraints || []).map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
    ${edgesHtml}
    <div class="target-box">
      <div class="target-box-head">
        <span>Target Complexity</span>
        <span style="font-family:var(--font-mono);font-size:12px;">Time ${escapeHtml(p.targetComplexity.time)} · Space ${escapeHtml(p.targetComplexity.space)}</span>
      </div>
      <p>${escapeHtml(p.targetComplexity.note)}</p>
    </div>
    <div class="inline-cta-row">
      <button type="button" class="btn btn-secondary btn-sm" id="jumpHintsBtn">${pd.unlockedHints > 0 ? `Review Hints (${pd.unlockedHints}/4)` : 'Stuck? Open Stage 1 Hint'}</button>
      ${p.isCustom ? '<button type="button" class="btn btn-ghost btn-sm" id="delCustomProbBtn">Remove</button>' : ''}
    </div>
  `;
  document.getElementById('jumpHintsBtn').onclick = () => { state.leftTab = 'hints'; saveState(); renderTabs(); };
  document.getElementById('delCustomProbBtn')?.addEventListener('click', () => {
    state.customProblems = state.customProblems.filter(x => x.id !== p.id);
    delete state.perProblem[p.id];
    state.activeProblemId = PROBLEMS[0].id;
    saveState();
    renderTutor();
    showToast('Custom problem removed');
  });
}

function disciplineLabel(n) {
  return n === 0 ? 'Solo · 0 hints' : n <= 2 ? `Guided · ${n}/4 hints` : `Coached · ${n}/4 hints`;
}

function renderHintsPanel(p, pd) {
  document.getElementById('hintsCountBadge').textContent = `${pd.unlockedHints}/${p.hints.length}`;
  const pills = p.hints.map((_, i) => `<span class="stage-pill ${i < pd.unlockedHints ? 'used' : ''}"></span>`).join('');
  document.getElementById('panelHints').innerHTML = `
    <div class="discipline-bar">
      <span>Mode: <strong>${disciplineLabel(pd.unlockedHints)}</strong></span>
      <div class="stage-dots">${pills}</div>
    </div>
    ${p.hints.map((h, i) => {
      const open = i < pd.unlockedHints, next = i === pd.unlockedHints;
      const body = Array.isArray(h.body)
        ? `<ol class="hint-steps">${h.body.map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ol>`
        : `<p style="margin:0;">${escapeHtml(h.body)}</p>`;
      const pseudo = h.pseudocode
        ? `<div class="pseudocode-label">Outline only — write the code yourself</div><pre class="pseudocode-block">${escapeHtml(h.pseudocode.join('\n'))}</pre>`
        : '';
      return `<article class="hint-card ${open ? 'unlocked' : ''}">
        <div class="hint-head">
          <div class="hint-title"><span class="hint-num">${h.stage}</span><span>Stage ${h.stage}: ${escapeHtml(h.label)}</span></div>
          ${open ? '<span class="badge badge-easy">Unlocked</span>' : next ? `<button type="button" class="btn btn-primary btn-sm" data-unlock="${h.stage}">Unlock Hint</button>` : '<span class="badge">Locked</span>'}
        </div>
        ${open ? `<div class="hint-body">
          <div class="hint-prompt">${escapeHtml(h.prompt)}</div>
          ${body}${pseudo}
          ${h.checkQuestion ? `<div class="check-question"><strong>Self-check:</strong> ${escapeHtml(h.checkQuestion)}<textarea data-refl="${h.stage}" placeholder="Jot a quick line...">${escapeHtml(pd.reflections[h.stage] || '')}</textarea></div>` : ''}
        </div>` : `<div class="hint-locked-msg">${next ? 'Try thinking first, then reveal this stage.' : `Unlock Stage ${h.stage - 1} first.`}</div>`}
      </article>`;
    }).join('')}
    ${pd.unlockedHints > 0 ? '<button type="button" class="btn btn-ghost btn-sm" id="resetHintsBtn">Reset Hint Stages</button>' : ''}
  `;
  document.querySelectorAll('[data-unlock]').forEach(btn => btn.onclick = () => {
    pd.unlockedHints = Number(btn.dataset.unlock);
    if (pd.status === 'unstarted') pd.status = 'attempted';
    saveState();
    renderHintsPanel(p, pd);
    renderProblemStrip();
  });
  document.querySelectorAll('[data-refl]').forEach(ta => ta.oninput = () => {
    pd.reflections[ta.dataset.refl] = ta.value;
    saveState();
  });
  document.getElementById('resetHintsBtn')?.addEventListener('click', () => {
    pd.unlockedHints = 0; saveState(); renderHintsPanel(p, pd);
  });
}

function renderNotesPanel(p, pd) {
  document.getElementById('panelNotes').innerHTML = `
    <p style="margin:0 0 8px;font-size:13px;color:var(--text-secondary);">Trace inputs and invariants for <strong>${escapeHtml(p.title)}</strong>:</p>
    <textarea class="notes-textarea" id="scratchpadInput" placeholder="Trace your approach here...">${escapeHtml(pd.notes || '')}</textarea>
  `;
  document.getElementById('scratchpadInput').oninput = e => { pd.notes = e.target.value; saveState(); };
}

function updateLineNumbers() {
  const ed = document.getElementById('codeEditor');
  const n = ed.value.split('\n').length;
  document.getElementById('lineNumbers').textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
  document.getElementById('editorLinesText').textContent = `${n} ${n === 1 ? 'line' : 'lines'}`;
}

function renderEditor(p, pd) {
  const sel = document.getElementById('langSelect');
  sel.value = state.language;
  const ed = document.getElementById('codeEditor');
  const code = pd.code[state.language] ?? p.starter[state.language] ?? '';
  if (ed.value !== code) ed.value = code;
  updateLineNumbers();
  const isJs = state.language === 'javascript';
  document.getElementById('editorModeText').textContent = isJs
    ? 'Live JS sandbox · 1.5s timeout · Ctrl+Enter to check'
    : `${state.language.toUpperCase()} · Complexity & pitfall review`;
  document.getElementById('runBtn').textContent = isJs ? '▶ Run & Check' : 'Review Code';
}

function renderTestsPanel(p, pd) {
  const panel = document.getElementById('panelTests');
  const badge = document.getElementById('testsCountBadge');
  const res = lastRunResults[p.id];
  if (state.language !== 'javascript') {
    badge.textContent = 'Static'; badge.className = 'tab-count';
    panel.innerHTML = `<div class="empty-state"><strong>Static Review Mode</strong>Switch to JavaScript to run live test cases, or click <em>Review Code</em> for complexity &amp; pitfalls.</div>`;
    return;
  }
  if (!res) {
    const total = p.tests.length + pd.customTests.length;
    badge.textContent = total ? `0/${total}` : '—'; badge.className = 'tab-count';
    panel.innerHTML = `<div class="empty-state"><strong>Ready to check</strong>Click <em>Run &amp; Check</em> (or <code>Ctrl+Enter</code>) to test sample, edge, and stress cases.</div>`;
    return;
  }
  if (!res.ok) {
    badge.textContent = 'ERR'; badge.className = 'tab-count fail';
    panel.innerHTML = `<div class="error-box">${escapeHtml(res.error)}</div>`;
    return;
  }
  const passed = res.results.filter(r => r.passed).length;
  const slow = res.results.filter(r => r.slowWarning).length;
  const all = passed === res.results.length;
  const ms = res.results.reduce((s, r) => s + r.elapsedMs, 0).toFixed(2);
  badge.textContent = `${passed}/${res.results.length}`;
  badge.className = `tab-count ${all ? (slow ? 'warn' : 'pass') : 'fail'}`;
  panel.innerHTML = `
    <div class="summary-banner ${all ? (slow ? 'has-warn' : 'all-pass') : 'has-fail'}">
      <strong>${all ? (slow ? `All ${res.results.length} passed, stress test slow (${ms} ms)` : `All ${res.results.length} checks passed in ${ms} ms · ${disciplineLabel(pd.unlockedHints)}`) : `${passed}/${res.results.length} passed`}</strong>
    </div>
    ${res.results.map(r => {
      const open = expandedTests.has(r.id) || !r.passed || r.slowWarning;
      const cls = !r.passed ? 'fail' : r.slowWarning ? 'slow' : 'pass';
      return `<div class="test-row">
        <button type="button" class="test-row-head" data-toggle-test="${escapeHtml(r.id)}">
          <span class="test-row-left"><span class="test-pill ${cls}">${cls}</span><strong>${escapeHtml(r.name)}</strong><span class="test-type-tag">${escapeHtml(r.type)}</span></span>
          <span class="test-time">${r.elapsedMs} ms</span>
        </button>
        ${open ? `<div class="test-detail">
          <div class="kv-grid">
            <span class="kv-key">Input</span><span>${escapeHtml(r.inputDisplay)}</span>
            <span class="kv-key">Expected</span><span>${escapeHtml(r.expectedDisplay)}</span>
            <span class="kv-key">Actual</span><span style="color:${r.passed ? 'var(--accent)' : 'var(--red)'};font-weight:600;">${escapeHtml(r.error ? 'Error: ' + r.error : r.actualDisplay)}</span>
          </div>
          ${r.why ? `<div class="test-why"><strong>Why this matters:</strong> ${escapeHtml(r.why)}</div>` : ''}
        </div>` : ''}
      </div>`;
    }).join('')}
  `;
  panel.querySelectorAll('[data-toggle-test]').forEach(btn => btn.onclick = () => {
    const id = btn.dataset.toggleTest;
    expandedTests.has(id) ? expandedTests.delete(id) : expandedTests.add(id);
    renderTestsPanel(p, pd);
  });
}

function growthSvg(yr, tr) {
  const w = 400, h = 104, pL = 24, pR = 12, pT = 10, pB = 20, pw = w - pL - pR, ph = h - pT - pB;
  const val = (r, t) => { const n = 1 + t * 99; return r <= 1 ? 1 : r <= 1.6 ? Math.log2(n + 1) : r <= 2.2 ? n : r <= 3.2 ? n * Math.log2(n + 1) / 4 : n * n / 22; };
  const maxV = Math.max(val(yr, 1), val(tr, 1), 10);
  const path = r => Array.from({ length: 24 }, (_, i) => {
    const t = i / 23;
    return `${i ? 'L' : 'M'}${(pL + t * pw).toFixed(1)},${(pT + ph - (Math.min(maxV, val(r, t)) / maxV) * ph).toFixed(1)}`;
  }).join(' ');
  const col = yr > tr + 0.5 ? '#b2382e' : '#1a6a4e';
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;max-height:115px;">
    <line x1="${pL}" y1="${pT + ph}" x2="${w - pR}" y2="${pT + ph}" stroke="#cfcbbd" stroke-width="1"/>
    <line x1="${pL}" y1="${pT}" x2="${pL}" y2="${pT + ph}" stroke="#cfcbbd" stroke-width="1"/>
    <path d="${path(tr)}" fill="none" stroke="#1a6a4e" stroke-width="2" stroke-dasharray="5,4" opacity="0.65"/>
    <path d="${path(yr)}" fill="none" stroke="${col}" stroke-width="2.5"/>
    <text x="${pL + pw / 2}" y="${h - 4}" text-anchor="middle" font-size="10" fill="#757a71">Input size (n →)</text>
  </svg>`;
}

function renderComplexityPanel(p) {
  const panel = document.getElementById('panelComplexity');
  const badge = document.getElementById('complexityBadge');
  const a = lastAnalysis[p.id];
  if (!a) {
    badge.textContent = '—'; badge.className = 'tab-count';
    panel.innerHTML = `<div class="empty-state"><strong>No complexity report yet</strong>Click <em>Analyze</em> or <em>Run &amp; Check</em> to inspect loops, Big-O growth, and pitfalls.</div>`;
    return;
  }
  badge.textContent = a.isStarterOnly ? 'Draft' : a.time;
  badge.className = `tab-count ${a.verdict === 'optimal' ? 'pass' : a.verdict === 'slow' ? 'fail' : 'warn'}`;
  panel.innerHTML = `
    <div class="metric-grid">
      <div class="metric-card ${a.isStarterOnly ? '' : a.timeRank > a.target.timeRank + 0.5 ? 'bad' : 'good'}">
        <div class="metric-label">Estimated Time</div>
        <div class="metric-value">${escapeHtml(a.time)}</div>
        <div class="metric-target">Target: ${escapeHtml(a.target.time)}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Estimated Space</div>
        <div class="metric-value">${escapeHtml(a.space)}</div>
        <div class="metric-target">Target: ${escapeHtml(a.target.space)}</div>
      </div>
    </div>
    <div class="growth-card">
      <div class="growth-card-head"><span>Growth vs. Target</span><span style="font-weight:400;color:var(--text-muted);font-size:11px;">Solid: yours · Dashed: target</span></div>
      ${growthSvg(a.timeRank, a.target.timeRank)}
    </div>
    <div style="font-size:12.5px;margin-bottom:6px;"><strong>Coach note:</strong> ${escapeHtml(a.nudge)}</div>
    <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(a.timeReason)} ${escapeHtml(a.spaceReason)}</div>
    ${a.evidence.length ? `<ul class="evidence-list">${a.evidence.map(e => `<li>${escapeHtml(e)}</li>`).join('')}</ul>` : ''}
    ${a.pitfalls.map(pf => `<div class="pitfall-card"><strong>${escapeHtml(pf.title)}:</strong> ${escapeHtml(pf.detail)}</div>`).join('')}
  `;
}

function renderCustomTestPanel(p, pd) {
  const panel = document.getElementById('panelCustom');
  panel.innerHTML = `
    <form class="custom-form" id="addCtForm">
      <label class="field-label" for="ctArgs" style="margin-top:0;">Args JSON array for <code>${escapeHtml(p.functionName)}(${escapeHtml(p.params.join(', '))})</code></label>
      <input id="ctArgs" class="text-input" type="text" required placeholder='${p.params.length === 2 ? '[[1, 5, 3], 4]' : '["{[()]"]'}' />
      <input id="ctExp" class="text-input" type="text" placeholder="Expected output JSON (optional)" />
      <div><button type="submit" class="btn btn-secondary btn-sm">Add Test Case</button></div>
    </form>
    <div class="custom-list">
      ${pd.customTests.map((t, i) => `<div class="custom-item"><span>${escapeHtml(JSON.stringify(t.args))} → ${t.skipCompare ? '(inspect)' : escapeHtml(JSON.stringify(t.expected))}</span><button type="button" class="btn btn-ghost btn-sm" data-del-ct="${i}">✕</button></div>`).join('')}
    </div>
  `;
  document.getElementById('addCtForm').onsubmit = e => {
    e.preventDefault();
    try {
      const args = JSON.parse(document.getElementById('ctArgs').value.trim());
      if (!Array.isArray(args)) throw new Error('Wrap arguments in a JSON array [...]');
      const er = document.getElementById('ctExp').value.trim();
      pd.customTests.push({ id: `ct-${Date.now()}`, type: 'custom', name: `Custom #${pd.customTests.length + 1}`, args, ...(er === '' ? { skipCompare: true } : { expected: JSON.parse(er) }), why: 'Custom case.' });
      saveState();
      renderCustomTestPanel(p, pd);
      showToast('Custom test added');
    } catch (err) { showToast('Invalid JSON: ' + err.message); }
  };
  panel.querySelectorAll('[data-del-ct]').forEach(btn => btn.onclick = () => {
    pd.customTests.splice(Number(btn.dataset.delCt), 1); saveState(); renderCustomTestPanel(p, pd);
  });
}

function renderTabs() {
  document.querySelectorAll('[data-left-tab]').forEach(b => b.classList.toggle('active', b.dataset.leftTab === state.leftTab));
  document.getElementById('panelProblem').classList.toggle('active', state.leftTab === 'problem');
  document.getElementById('panelHints').classList.toggle('active', state.leftTab === 'hints');
  document.getElementById('panelNotes').classList.toggle('active', state.leftTab === 'notes');
  document.querySelectorAll('[data-right-tab]').forEach(b => b.classList.toggle('active', b.dataset.rightTab === state.rightTab));
  document.getElementById('panelTests').classList.toggle('active', state.rightTab === 'tests');
  document.getElementById('panelComplexity').classList.toggle('active', state.rightTab === 'complexity');
  document.getElementById('panelCustom').classList.toggle('active', state.rightTab === 'custom');
  document.body.classList.toggle('mobile-pane-left', state.mobilePane === 'left');
  document.body.classList.toggle('mobile-pane-right', state.mobilePane === 'right');
  document.querySelectorAll('[data-mobile-pane]').forEach(b => b.classList.toggle('active', b.dataset.mobilePane === state.mobilePane));
}

function renderTutor() {
  const p = getActiveProblem(), pd = getProblemData(p);
  renderProblemStrip();
  renderProblemPanel(p, pd);
  renderHintsPanel(p, pd);
  renderNotesPanel(p, pd);
  renderEditor(p, pd);
  renderTestsPanel(p, pd);
  renderComplexityPanel(p);
  renderCustomTestPanel(p, pd);
  renderTabs();
}

// ---------- Boilerplate Studio ----------

function renderBoilerplate() {
  const platform = document.getElementById('bpPlatform').value;
  const language = document.getElementById('bpLang').value;
  const inputShape = document.getElementById('bpShape').value;
  const multiTest = document.getElementById('bpMulti').checked;
  const code = generateBoilerplate({ language, inputShape, multiTest, platform });
  document.getElementById('bpMetaLabel').textContent = `${language.toUpperCase()} · ${platform} · ${multiTest ? 'Multiple test cases' : 'Single case'}`;
  document.getElementById('bpOutput').textContent = code;
}

// ---------- Typing Drill ----------

function activeSnippet() {
  return TYPING_SNIPPETS.find(s => s.id === typingSnippetId) || TYPING_SNIPPETS[0];
}

function renderTypingSnippetOptions() {
  const sel = document.getElementById('typingSnippetSelect');
  sel.innerHTML = TYPING_SNIPPETS.map(s =>
    `<option value="${s.id}" ${s.id === typingSnippetId ? 'selected' : ''}>${escapeHtml(s.title)} (${s.language})</option>`
  ).join('');
}

function updateTypingView() {
  const snip = activeSnippet();
  const target = snip.code;
  const typed = document.getElementById('typingInput').value;
  let errors = 0;
  let html = '';

  for (let i = 0; i < target.length; i++) {
    const ch = target[i];
    const disp = ch === '\n' ? '↵\n' : escapeHtml(ch);
    if (i < typed.length) {
      if (typed[i] === ch) html += `<span class="ch-ok">${disp}</span>`;
      else { errors++; html += `<span class="ch-err">${disp}</span>`; }
    } else if (i === typed.length) {
      html += `<span class="ch-cur">${disp}</span>`;
    } else {
      html += disp;
    }
  }

  document.getElementById('typingTarget').innerHTML = html;
  document.getElementById('typeErr').textContent = String(errors);
  const acc = typed.length ? Math.max(0, Math.round(((typed.length - errors) / typed.length) * 100)) : 100;
  document.getElementById('typeAcc').textContent = `${acc}%`;
  document.getElementById('typingProgress').textContent = `${typed.length} / ${target.length} chars`;

  const elapsedMin = typingStartTime ? Math.max(0.01, (Date.now() - typingStartTime) / 60000) : 0;
  const wpm = typingStartTime ? Math.round(((typed.length - errors) / 5) / elapsedMin) : 0;
  document.getElementById('typeWpm').textContent = String(Math.max(0, wpm));

  const best = state.typingBestWpm[snip.id];
  document.getElementById('typeBest').textContent = best ? `${best} WPM` : '—';

  if (typed.length >= target.length && typed.length > 0) {
    clearInterval(typingTimer);
    typingTimer = null;
    if (errors === 0 && (!best || wpm > best)) {
      state.typingBestWpm[snip.id] = wpm;
      saveState();
      document.getElementById('typeBest').textContent = `${wpm} WPM`;
    }
    document.getElementById('typingStatus').textContent = errors === 0
      ? `Completed cleanly at ${wpm} WPM!`
      : `Finished with ${errors} error${errors === 1 ? '' : 's'} — hit Restart to go cleaner.`;
  }
}

function resetTypingDrill() {
  clearInterval(typingTimer);
  typingTimer = null;
  typingStartTime = null;
  document.getElementById('typingInput').value = '';
  document.getElementById('typingStatus').textContent = 'Timer starts on your first keystroke.';
  updateTypingView();
}

// ---------- Actions ----------

async function handleRun() {
  const p = getActiveProblem(), pd = getProblemData(p);
  const code = document.getElementById('codeEditor').value;
  pd.code[state.language] = code;
  lastAnalysis[p.id] = analyzeCode({ code, lang: state.language, problem: p });
  renderComplexityPanel(p);

  if (state.language !== 'javascript') {
    if (pd.status === 'unstarted') pd.status = 'attempted';
    saveState(); state.rightTab = 'complexity'; renderTabs(); renderProblemStrip();
    showToast('Static complexity review updated'); return;
  }

  const tests = [...p.tests, ...pd.customTests];
  if (!tests.length) { state.rightTab = 'custom'; renderTabs(); showToast('Add a custom test first'); return; }
  const btn = document.getElementById('runBtn');
  btn.disabled = true; btn.textContent = 'Running...';
  const res = await runJavaScriptTests({ code, functionName: p.functionName, tests });
  btn.disabled = false; renderEditor(p, pd);
  lastRunResults[p.id] = res;
  if (res.ok && res.results.length && res.results.every(r => r.passed)) {
    pd.status = 'solved';
    showToast(`Solved! · ${disciplineLabel(pd.unlockedHints)}`);
  } else if (pd.status !== 'solved') pd.status = 'attempted';
  saveState();
  state.rightTab = 'tests';
  renderProblemStrip(); renderProblemPanel(p, pd); renderTestsPanel(p, pd); renderTabs();
}

// ---------- Events ----------

function bindEvents() {
  document.querySelectorAll('[data-nav-view]').forEach(btn => btn.onclick = () => {
    state.view = btn.dataset.navView; saveState(); renderShell();
  });
  document.querySelectorAll('[data-open-tool]').forEach(btn => btn.onclick = () => {
    state.view = 'app'; state.appTool = btn.dataset.openTool; saveState(); renderShell();
    if (state.appTool === 'tutor') renderTutor();
    if (state.appTool === 'boilerplate') renderBoilerplate();
    if (state.appTool === 'typing') { renderTypingSnippetOptions(); updateTypingView(); }
  });
  document.querySelectorAll('[data-app-tool]').forEach(btn => btn.onclick = () => {
    state.appTool = btn.dataset.appTool; saveState(); renderShell();
    if (state.appTool === 'tutor') renderTutor();
    if (state.appTool === 'boilerplate') renderBoilerplate();
    if (state.appTool === 'typing') { renderTypingSnippetOptions(); updateTypingView(); }
  });

  // Hero Demo
  document.getElementById('demoNextHintBtn').onclick = () => {
    demoStage = (demoStage + 1) % DEMO_HINTS.length;
    document.getElementById('demoStageNum').textContent = String(demoStage + 1);
    document.getElementById('demoHintBox').innerHTML = DEMO_HINTS[demoStage];
  };

  // Plan selector
  document.querySelectorAll('[data-select-plan]').forEach(btn => btn.onclick = () => {
    state.plan = btn.dataset.selectPlan; saveState(); renderShell();
    showToast(state.plan === 'pro' ? 'Pro Preview enabled (unlimited imports)' : 'Trial Mode enabled (5 imports/day)');
  });
  document.getElementById('planChipBtn').onclick = () => { renderShell(); document.getElementById('planModal').classList.remove('hidden'); };
  document.getElementById('closePlanBtn').onclick = document.getElementById('donePlanBtn').onclick = () => document.getElementById('planModal').classList.add('hidden');
  document.getElementById('resetQuotaBtn').onclick = () => { state.importsToday = 0; saveState(); renderShell(); showToast('Daily import count reset'); };

  // Tutor tabs & editor
  document.querySelectorAll('[data-left-tab]').forEach(b => b.onclick = () => { state.leftTab = b.dataset.leftTab; saveState(); renderTabs(); });
  document.querySelectorAll('[data-right-tab]').forEach(b => b.onclick = () => { state.rightTab = b.dataset.rightTab; saveState(); renderTabs(); });
  document.querySelectorAll('[data-mobile-pane]').forEach(b => b.onclick = () => { state.mobilePane = b.dataset.mobilePane; renderTabs(); });
  document.getElementById('langSelect').onchange = e => { state.language = e.target.value; saveState(); const p = getActiveProblem(), pd = getProblemData(p); renderEditor(p, pd); renderTestsPanel(p, pd); };
  document.getElementById('resetCodeBtn').onclick = () => { const p = getActiveProblem(), pd = getProblemData(p); pd.code[state.language] = p.starter[state.language] || ''; saveState(); renderEditor(p, pd); showToast('Reset to starter'); };
  document.getElementById('runBtn').onclick = handleRun;
  document.getElementById('analyzeBtn').onclick = () => { const p = getActiveProblem(), pd = getProblemData(p); pd.code[state.language] = document.getElementById('codeEditor').value; lastAnalysis[p.id] = analyzeCode({ code: pd.code[state.language], lang: state.language, problem: p }); saveState(); state.rightTab = 'complexity'; renderComplexityPanel(p); renderTabs(); };

  const ed = document.getElementById('codeEditor');
  ed.oninput = () => { getProblemData(getActiveProblem()).code[state.language] = ed.value; updateLineNumbers(); saveState(); };
  ed.onscroll = () => { document.getElementById('lineNumbers').scrollTop = ed.scrollTop; };
  ed.onkeydown = e => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); handleRun(); }
    else if (e.key === 'Tab') { e.preventDefault(); const s = ed.selectionStart, end = ed.selectionEnd; ed.value = ed.value.slice(0, s) + '  ' + ed.value.slice(end); ed.selectionStart = ed.selectionEnd = s + 2; ed.oninput(); }
  };

  // Paste modal
  const pm = document.getElementById('pasteModal');
  document.getElementById('openPasteModalBtn').onclick = () => { renderShell(); pm.classList.remove('hidden'); };
  document.getElementById('closePasteBtn').onclick = document.getElementById('cancelPasteBtn').onclick = () => pm.classList.add('hidden');
  document.getElementById('pasteForm').onsubmit = e => {
    e.preventDefault();
    if (state.plan === 'trial' && remainingTrialImports() <= 0) {
      pm.classList.add('hidden');
      document.getElementById('planModal').classList.remove('hidden');
      showToast('Daily trial limit (5/5) reached — switch to Pro Preview to continue.');
      return;
    }
    const text = document.getElementById('customProblemInput').value.trim();
    if (text.length < 15) return showToast('Paste a bit more of the problem statement.');
    const platform = document.getElementById('pastePlatform').value;
    const custom = buildCustomProblem(text, document.getElementById('customTitleInput').value);
    custom.sourceTag = `${platform} · Imported`;
    state.customProblems.unshift(custom);
    state.activeProblemId = custom.id;
    state.importsToday += 1;
    state.view = 'app';
    state.appTool = 'tutor';
    state.leftTab = 'hints';
    saveState();
    document.getElementById('pasteForm').reset();
    pm.classList.add('hidden');
    renderShell();
    renderTutor();
    showToast(`Imported from ${platform} · ${custom.pattern}`);
  };

  // Boilerplate
  ['bpPlatform', 'bpLang', 'bpShape', 'bpMulti'].forEach(id => {
    document.getElementById(id).addEventListener('change', renderBoilerplate);
  });
  document.getElementById('copyBpBtn').onclick = async () => {
    const code = document.getElementById('bpOutput').textContent;
    try { await navigator.clipboard.writeText(code); showToast('Boilerplate copied to clipboard'); }
    catch { showToast('Copy blocked — select and copy manually'); }
  };

  // Typing drill
  document.getElementById('typingSnippetSelect').onchange = e => { typingSnippetId = e.target.value; resetTypingDrill(); };
  document.getElementById('typingRestartBtn').onclick = resetTypingDrill;
  const ti = document.getElementById('typingInput');
  ti.oninput = () => {
    if (!typingStartTime && ti.value.length > 0) {
      typingStartTime = Date.now();
      document.getElementById('typingStatus').textContent = 'Keep going — aim for 100% accuracy.';
      typingTimer = setInterval(updateTypingView, 400);
    }
    updateTypingView();
  };
  ti.onkeydown = e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ti.selectionStart, end = ti.selectionEnd;
      ti.value = ti.value.slice(0, s) + '  ' + ti.value.slice(end);
      ti.selectionStart = ti.selectionEnd = s + 2;
      ti.oninput();
    }
  };
}

bindEvents();
renderShell();
renderBoilerplate();
renderTypingSnippetOptions();
updateTypingView();
if (state.view === 'app' && state.appTool === 'tutor') renderTutor();
