// Isolated Web Worker sandbox for executing student JavaScript code safely.
// Uses a strict timeout so infinite loops never freeze the interface.

const WORKER_SOURCE = `
function deepEqual(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== typeof b) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === 'object') {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}

function compareResult(actual, expected, mode) {
  if (mode === 'unorderedPair') {
    if (!Array.isArray(actual) || actual.length !== 2) return false;
    const sa = [...actual].sort((x, y) => x - y);
    const se = [...expected].sort((x, y) => x - y);
    return sa[0] === se[0] && sa[1] === se[1];
  }
  return deepEqual(actual, expected);
}

function buildGeneratedTest(kind) {
  if (kind === 'twoSumLarge') {
    const n = 15000;
    const nums = new Array(n);
    for (let i = 0; i < n; i++) nums[i] = i + 1;
    // Place the matching pair at the very end so O(n^2) does worst-case scans
    const target = (n - 1) + n;
    return { args: [nums, target], expected: [n - 2, n - 1] };
  }
  if (kind === 'stockLarge') {
    const n = 20000;
    const prices = new Array(n);
    for (let i = 0; i < n; i++) prices[i] = (i * 17) % 1000 + (i === n - 1 ? 5000 : 0);
    // Min price is 0 (at i=0), max price at n-1 is 5000 + ((n-1)*17)%1000
    const expected = prices[n - 1] - 0;
    return { args: [prices], expected };
  }
  return null;
}

function cloneArg(v) {
  if (v === undefined) return undefined;
  return JSON.parse(JSON.stringify(v));
}

self.onmessage = function(event) {
  const { code, functionName, tests } = event.data;
  let userFn;

  try {
    const factory = new Function(code + '\\nreturn (typeof ' + functionName + ' === "function" ? ' + functionName + ' : null);');
    userFn = factory();
  } catch (err) {
    self.postMessage({ ok: false, error: 'Syntax / Load Error: ' + err.message, results: [] });
    return;
  }

  if (typeof userFn !== 'function') {
    self.postMessage({
      ok: false,
      error: 'Could not find function "' + functionName + '". Make sure you kept the function name unchanged.',
      results: []
    });
    return;
  }

  const results = [];
  for (const t of tests) {
    const logs = [];
    const origLog = console.log;
    console.log = (...items) => {
      if (logs.length < 10) {
        logs.push(items.map(item => {
          try { return typeof item === 'string' ? item : JSON.stringify(item); }
          catch { return String(item); }
        }).join(' '));
      }
    };

    let args = t.args;
    let expected = t.expected;
    if (t.generate) {
      const gen = buildGeneratedTest(t.generate);
      if (gen) {
        args = gen.args;
        expected = gen.expected;
      }
    }

    const inputDisplay = t.generate
      ? '[large input generated — ' + (args[0]?.length?.toLocaleString() || '') + ' items]'
      : JSON.stringify(args.length === 1 ? args[0] : args);

    const safeArgs = cloneArg(args);
    const start = performance.now();
    try {
      const actual = userFn.apply(null, safeArgs);
      const elapsedMs = Number((performance.now() - start).toFixed(2));
      const passed = t.skipCompare ? true : compareResult(actual, expected, t.compare);
      results.push({
        id: t.id,
        type: t.type,
        name: t.name,
        why: t.why || '',
        inputDisplay,
        expectedDisplay: t.skipCompare ? '(no expected set)' : JSON.stringify(expected),
        actualDisplay: actual === undefined ? 'undefined' : JSON.stringify(actual),
        passed,
        elapsedMs,
        slowWarning: t.type === 'stress' && elapsedMs > 45,
        logs,
        error: null
      });
    } catch (err) {
      const elapsedMs = Number((performance.now() - start).toFixed(2));
      results.push({
        id: t.id,
        type: t.type,
        name: t.name,
        why: t.why || '',
        inputDisplay,
        expectedDisplay: t.skipCompare ? '(no expected set)' : JSON.stringify(expected),
        actualDisplay: 'Error',
        passed: false,
        elapsedMs,
        slowWarning: false,
        logs,
        error: err.message
      });
    } finally {
      console.log = origLog;
    }
  }

  self.postMessage({ ok: true, error: null, results });
};
`;

export function runJavaScriptTests({ code, functionName, tests, timeoutMs = 1500 }) {
  return new Promise((resolve) => {
    const blob = new Blob([WORKER_SOURCE], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    let settled = false;
    let worker;

    const finish = (payload) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (worker) worker.terminate();
      URL.revokeObjectURL(url);
      resolve(payload);
    };

    const timer = setTimeout(() => {
      finish({
        ok: false,
        timedOut: true,
        error: `Execution timed out after ${timeoutMs}ms. Check for an infinite loop (e.g., forgetting to move left/right/mid pointers) or an O(n^2) bottleneck on the large test.`,
        results: []
      });
    }, timeoutMs);

    try {
      worker = new Worker(url);
      worker.onmessage = (e) => finish({ ...e.data, timedOut: false });
      worker.onerror = (e) => finish({ ok: false, timedOut: false, error: e.message || 'Runtime error in worker', results: [] });
      worker.postMessage({ code, functionName, tests });
    } catch (err) {
      finish({ ok: false, timedOut: false, error: 'Could not launch sandbox worker: ' + err.message, results: [] });
    }
  });
}
