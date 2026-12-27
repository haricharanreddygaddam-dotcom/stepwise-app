// Heuristic static time & space complexity analyzer for JS, Python, C++, and Java.
// Explains WHY the code hits a given Big-O class and flags common edge-case bugs
// without rewriting or revealing the solution.

function stripCommentsAndStrings(code, lang) {
  let out = code;
  if (lang === 'python') {
    out = out.replace(/'''[\s\S]*?'''|"""[\s\S]*?"""/g, (m) => m.replace(/[^\n]/g, ' '));
    out = out.replace(/#.*$/gm, '');
    out = out.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, '""');
  } else {
    out = out.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    out = out.replace(/\/\/.*$/gm, '');
    out = out.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, '""');
  }
  return out;
}

function detectLoopNesting(cleanCode, lang) {
  const lines = cleanCode.split('\n');
  let maxDepth = 0;
  let loopLines = [];

  if (lang === 'python') {
    const stack = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const indent = raw.search(/\S/);
      while (stack.length && stack[stack.length - 1].indent >= indent) {
        stack.pop();
      }
      if (/^(for|while)\b/.test(trimmed)) {
        stack.push({ indent, line: i + 1, kind: trimmed.startsWith('while') ? 'while' : 'for' });
        maxDepth = Math.max(maxDepth, stack.length);
        loopLines.push({ line: i + 1, depth: stack.length, text: trimmed.slice(0, 48) });
      }
    }
  } else {
    // Token-by-token brace-depth heuristic for JS / C++ / Java (handles single-line nested loops too)
    let braceDepth = 0;
    const loopBraces = [];
    let pendingLoop = false;
    const tokenRegex = /\b(for|while)\s*\(|\.forEach\s*\(|\{|\}|;|\n/g;
    let line = 1;
    let match;

    while ((match = tokenRegex.exec(cleanCode)) !== null) {
      const tok = match[0];
      if (tok === '\n') {
        line++;
        continue;
      }
      if (/^(for|while|\.forEach)/.test(tok)) {
        pendingLoop = true;
        const depth = loopBraces.length + 1;
        maxDepth = Math.max(maxDepth, depth);
        const snippet = cleanCode.slice(match.index, match.index + 48).replace(/\s+/g, ' ').trim();
        loopLines.push({ line, depth, text: snippet });
      } else if (tok === '{') {
        braceDepth++;
        if (pendingLoop) {
          loopBraces.push(braceDepth);
          pendingLoop = false;
        }
      } else if (tok === '}') {
        if (loopBraces.length && loopBraces[loopBraces.length - 1] === braceDepth) {
          loopBraces.pop();
        }
        braceDepth = Math.max(0, braceDepth - 1);
      } else if (tok === ';') {
        // Ignore semicolons inside `for (let i = 0; i < n; i++)` headers
        if (pendingLoop && !/\bfor\s*\([^)]*$/.test(cleanCode.slice(Math.max(0, match.index - 80), match.index))) {
          pendingLoop = false;
        }
      }
    }
  }

  return { maxDepth, loopLines };
}

function detectFunctionName(code, lang) {
  if (lang === 'python') {
    const m = code.match(/def\s+([a-zA-Z_]\w*)\s*\(/);
    return m ? m[1] : null;
  }
  const m = code.match(/function\s+([a-zA-Z_]\w*)\s*\(/);
  if (m) return m[1];
  const arrow = code.match(/(?:const|let|var)\s+([a-zA-Z_]\w*)\s*=\s*(?:\([^)]*\)|[a-zA-Z_]\w*)\s*=>/);
  return arrow ? arrow[1] : null;
}

export function analyzeCode({ code, lang, problem }) {
  const clean = stripCommentsAndStrings(code, lang);
  const { maxDepth, loopLines } = detectLoopNesting(clean, lang);
  const evidence = [];
  const pitfalls = [];

  // Check if user only has starter code / empty body (don't falsely flag compact single-line solutions!)
  const trimmedNonEmpty = clean.split('\n').map(l => l.trim()).filter(Boolean).join(' ');
  const hasRealConstructs =
    loopLines.length > 0 ||
    /\.(sort|toSorted)\s*\(|sorted\s*\(|std::sort|Arrays\.sort/.test(clean) ||
    /\bnew\s+(Map|Set)\s*\(|\bunordered_(map|set)\b|\bHash(Map|Set)\b/.test(clean) ||
    /\bpass\b/.test(clean) === false && trimmedNonEmpty.length > 90;
  const isStarterOnly =
    /\bpass\b/.test(clean) && loopLines.length === 0 ||
    (!hasRealConstructs && /^(?:function|def|public|int|bool|vector).*\{\s*(?:return\s+(?:\[\]|0|-1|false|true|new\s+int\[\]\{\}|\{\});?)?\s*\}$/.test(trimmedNonEmpty));

  const hasSort = /\.(sort|toSorted)\s*\(|sorted\s*\(|std::sort\s*\(|Arrays\.sort\s*\(|Collections\.sort\s*\(/.test(clean);
  const hasBinaryHalving = /\bmid\b/.test(clean) && (/\/\s*2|>>\s*1|\/\/\s*2/.test(clean));
  const hasSlidingShrink =
    loopLines.length >= 2 &&
    /\bwhile\b/.test(clean) &&
    /(left|l|start|low)\s*(\+\+|(\+=\s*1)|(=\s*(left|l|start|low)\s*\+\s*1))/.test(clean);
  const hasHashStructure = /\bnew\s+(Map|Set)\s*\(|\bunordered_(map|set)\b|\bHash(Map|Set)\b|\bdict\s*\(|\bset\s*\(|\{\s*\}/.test(clean);
  const hasIndexOfInLoop = maxDepth >= 1 && /\.(indexOf|lastIndexOf|includes|find|findIndex|splice)\s*\(/.test(clean);
  const hasStackOrQueue = /\b(stack|queue|deque|stk)\b|\.(push|pop|shift|append)\s*\(/.test(clean);
  const hasAuxArray = /\bnew\s+Array\s*\(|\[\s*\]|\bvector<|\bArrayList<|\bresult\b|\bmerged\b|\bans\b/.test(clean);

  // Recursion detection
  const fnName = detectFunctionName(clean, lang);
  let hasRecursion = false;
  let recursiveCalls = 0;
  if (fnName) {
    const callRegex = new RegExp(`\\b${fnName}\\s*\\(`, 'g');
    const matches = clean.match(callRegex) || [];
    recursiveCalls = Math.max(0, matches.length - 1);
    hasRecursion = recursiveCalls >= 1;
  }
  const hasMemo = /\bmemo\b|\bcache\b|@lru_cache|@cache|\bdp\b/.test(clean);

  // Estimate Time Complexity
  let time = 'O(1)';
  let timeRank = 1;
  let timeReason = 'No loops, sorting, or recursive calls detected — executes in constant steps.';

  if (hasRecursion && recursiveCalls >= 2 && !hasMemo) {
    time = 'O(2^n)';
    timeRank = 5;
    timeReason = `Function "${fnName}" makes ${recursiveCalls} recursive calls without obvious memoization — exponential branching.`;
    evidence.push(`Branching recursion detected in ${fnName}()`);
  } else if (maxDepth >= 3) {
    time = 'O(n^3)';
    timeRank = 4.5;
    timeReason = `Detected ${maxDepth} nested loops (deepest at line ${loopLines.find(l => l.depth === maxDepth)?.line}).`;
  } else if (maxDepth === 2 && hasSlidingShrink && !hasSort) {
    time = 'O(n)';
    timeRank = 2;
    timeReason = 'Detected an inner while-loop advancing a left/start pointer monotonically — amortized O(n) sliding window!';
    evidence.push('Monotonic inner shrinking pointer detected');
  } else if (maxDepth === 2 || hasIndexOfInLoop) {
    time = 'O(n^2)';
    timeRank = 4;
    if (maxDepth === 2) {
      timeReason = `Detected 2 nested loops (e.g. line ${loopLines[0]?.line} containing line ${loopLines.find(l => l.depth === 2)?.line}). Each outer step scans linearly inside.`;
    } else {
      timeReason = 'Detected a linear scan helper (indexOf/includes/splice) called inside a loop, giving quadratic O(n^2) work.';
      evidence.push('Hidden linear method inside loop (.indexOf / .includes / .splice)');
    }
  } else if (hasSort) {
    time = 'O(n log n)';
    timeRank = 3;
    timeReason = 'Sorting dominates runtime at O(n log n); any single sweep after sorting is O(n).';
    evidence.push('Sorting call detected');
  } else if (hasBinaryHalving && maxDepth === 1) {
    time = 'O(log n)';
    timeRank = 1.5;
    timeReason = 'Single loop halving the search space via `mid` each step gives logarithmic O(log n) time.';
    evidence.push('Binary search halving pattern (`mid` / 2) detected');
  } else if (maxDepth === 1 || (hasRecursion && recursiveCalls === 1)) {
    time = 'O(n)';
    timeRank = 2;
    timeReason = maxDepth === 1
      ? `Single loop at line ${loopLines[0]?.line} makes one linear pass over the input.`
      : `Single recursive call per step in ${fnName}() yields linear stack depth.`;
  }

  for (const lp of loopLines.slice(0, 4)) {
    evidence.push(`Line ${lp.line} (depth ${lp.depth}): ${lp.text}`);
  }
  if (hasHashStructure) evidence.push('Hash map / set lookup structure detected (avg O(1) per lookup)');

  // Estimate Space Complexity
  let space = 'O(1)';
  let spaceRank = 1;
  let spaceReason = 'Only a few scalar variables appear to be used regardless of input size.';

  if (hasRecursion) {
    space = hasMemo ? 'O(n)' : 'O(n) stack';
    spaceRank = 2;
    spaceReason = 'Recursive call stack grows with input/tree depth' + (hasMemo ? ' plus memo table storage.' : '.');
  } else if (hasHashStructure || hasStackOrQueue || (hasAuxArray && /push|append|push_back|add\(/.test(clean))) {
    space = 'O(n)';
    spaceRank = 2;
    const parts = [];
    if (hasHashStructure) parts.push('hash map/set');
    if (hasStackOrQueue) parts.push('stack/queue');
    if (hasAuxArray && parts.length === 0) parts.push('auxiliary output/array');
    spaceReason = `Allocates ${parts.join(' and ')} that can grow proportionally with n.`;
  } else if (hasSort) {
    space = 'O(log n)–O(n)';
    spaceRank = 1.5;
    spaceReason = 'Sorting typically uses O(log n) recursion stack or O(n) buffer space depending on runtime.';
  }

  // Common bug / edge-case static checks
  if (lang === 'javascript') {
    if (/\.sort\s*\(\s*\)/.test(clean)) {
      pitfalls.push({
        severity: 'warn',
        title: 'Default `.sort()` sorts alphabetically',
        detail: 'In JavaScript, `[2, 10, 1].sort()` gives `[1, 10, 2]`. Pass a numeric comparator like `(a, b) => a - b` (or `(a, b) => a[0] - b[0]` for intervals).'
      });
    }
    if (/if\s*\(\s*[a-zA-Z_]\w*\s*\[[^\]]+\]\s*\)/.test(clean) && problem?.id === 'two-sum') {
      pitfalls.push({
        severity: 'warn',
        title: 'Falsy index 0 hazard',
        detail: 'If index 0 is stored in an object map, `if (map[key])` evaluates to false! Use `Map.has()` or `!== undefined` instead.'
      });
    }
    if (problem?.id === 'valid-parentheses' && /return\s+true\s*;/.test(clean) && !/\.length\s*===?\s*0|!\s*[a-zA-Z_]\w*\.length/.test(clean)) {
      pitfalls.push({
        severity: 'info',
        title: 'Remember leftover opening brackets',
        detail: 'At the end of your loop, verify the stack is empty before returning true — otherwise inputs like "(" wrongly pass.'
      });
    }
    if (problem?.id === 'longest-substring' && /left\s*=\s*\w+\.get\(|left\s*=\s*\w+\[/.test(clean) && !/Math\.max|>=?\s*left|>=\s*l\b/.test(clean)) {
      pitfalls.push({
        severity: 'warn',
        title: 'Left pointer might move backward',
        detail: 'Try tracing `"abba"`. Without `Math.max(left, lastSeen + 1)` or checking `>= left`, stale duplicates can pull `left` backward.'
      });
    }
  }

  if (problem?.id === 'search-rotated' && timeRank > 1.6 && !isStarterOnly) {
    pitfalls.push({
      severity: 'warn',
      title: 'Target is O(log n), not linear',
      detail: 'A linear scan may pass correctness tests, but interviews expect Binary Search halving one sorted side each iteration.'
    });
  }

  if (problem?.id === 'merge-intervals' && hasSort && !/Math\.max|\bmax\s*\(/.test(clean) && !isStarterOnly) {
    pitfalls.push({
      severity: 'warn',
      title: 'Nested interval overwrite risk',
      detail: 'When merging `[1,10]` with `[2,5]`, overwriting the end with `5` shrinks the interval! Think about keeping the larger end.'
    });
  }

  // Empty input check nudge for non-JS static reviews
  if (!isStarterOnly && lang !== 'javascript' && !/empty|\.size\(\)|\.length|len\(|not\s+\w+|if\s+!/.test(clean)) {
    pitfalls.push({
      severity: 'info',
      title: 'Verify empty / single-element guard',
      detail: 'Make sure your code safely handles an empty array/string or a single element before indexing `[0]`.'
    });
  }

  // Compare with target complexity
  const target = problem?.targetComplexity || { time: 'O(n)', timeRank: 2, space: 'O(n)', spaceRank: 2 };
  let verdict = 'optimal';
  let nudge = 'Your estimated complexity aligns with the target for these constraints.';

  if (isStarterOnly) {
    verdict = 'incomplete';
    nudge = 'Write an initial attempt in the editor first — even a brute-force draft gives great feedback!';
  } else if (timeRank > target.timeRank + 0.5) {
    verdict = 'slow';
    nudge = `Estimated ${time} is slower than the target ${target.time}. Try checking Stage 1 or Stage 2 hints to remove the extra factor of n.`;
  } else if (timeRank < target.timeRank && problem?.id !== 'two-sum') {
    verdict = 'incomplete';
    nudge = 'Looks very fast — double-check that you are actually scanning the input and handling all cases.';
  } else if (spaceRank > target.spaceRank + 0.5) {
    verdict = 'suboptimal-space';
    nudge = `Time looks great (${time}), though extra space (${space}) is higher than target ${target.space}. Can scalar variables replace the container?`;
  }

  return {
    isStarterOnly,
    time,
    timeRank,
    timeReason,
    space,
    spaceRank,
    spaceReason,
    target,
    verdict,
    nudge,
    evidence,
    pitfalls
  };
}
