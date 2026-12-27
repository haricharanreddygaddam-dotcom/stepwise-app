// Parses any pasted problem statement (from LeetCode, CodeChef, Codeforces,
// SmartInterviews, or plain text), extracts constraints and pattern signals,
// and generates staged Socratic hints + edge cases — WITHOUT writing a solution.

const PATTERN_RULES = [
  {
    id: 'sliding-window',
    name: 'Sliding Window / Two Pointers',
    keywords: ['substring', 'subarray', 'contiguous', 'window', 'consecutive', 'at most k', 'without repeating', 'minimum length'],
    time: 'O(n)',
    timeRank: 2,
    space: 'O(n) or O(1)',
    spaceRank: 2,
    stage1: 'Notice the problem asks about a contiguous range (subarray/substring). Ask yourself: when you expand the right boundary by one step, how can you update the state incrementally instead of recounting from scratch?',
    stage2: 'Maintain a window [left, right] backed by a running sum, frequency map, or set. Move `right` to grow the window and `left` to restore validity.',
    stage3: [
      'Initialize left = 0 and an empty tracker (sum/map/set) for the current window.',
      'Expand `right` across the input one element at a time, updating your tracker.',
      'While the window violates (or satisfies) the condition, update the best answer if applicable and shrink from `left`.',
      'Return the accumulated best value.'
    ],
    edges: ['Empty input or k = 0', 'Single element', 'All elements identical', 'Stale duplicate left behind the left pointer', 'Entire array forms one valid window']
  },
  {
    id: 'binary-search',
    name: 'Binary Search',
    keywords: ['sorted', 'log n', 'o(log n)', 'minimum possible', 'maximum possible', 'rotated', 'peak', 'threshold', 'monotonic', 'search'],
    time: 'O(log n)',
    timeRank: 1.5,
    space: 'O(1)',
    spaceRank: 1,
    stage1: 'Look for monotonicity: either the array itself is sorted, or a Yes/No check ("can we achieve answer X?") flips from false to true exactly once.',
    stage2: 'Use Binary Search (`low`, `high`, `mid`) to halve the search space each iteration. Decide carefully whether to keep `mid` (`high = mid`) or exclude it (`high = mid - 1`).',
    stage3: [
      'Define the exact search space [low, high] and loop invariant.',
      'Compute `mid = low + Math.floor((high - low) / 2)` to avoid overflow.',
      'Test the condition at `mid` and discard the half that cannot hold the answer.',
      'Double-check termination on a 2-element range to prevent infinite loops.'
    ],
    edges: ['Empty array', 'Single element', 'Two-element boundary (`left === mid`)', 'Target smaller than min or larger than max', 'Duplicates / first vs last occurrence']
  },
  {
    id: 'stack',
    name: 'Stack / Monotonic Stack',
    keywords: ['parenthes', 'bracket', 'valid', 'nested', 'next greater', 'next smaller', 'histogram', 'undo', 'backspace', 'lifo', 'matching'],
    time: 'O(n)',
    timeRank: 2,
    space: 'O(n)',
    spaceRank: 2,
    stage1: 'Ask which pending element gets resolved FIRST. If the most recently seen unresolved item always matches or gets popped first, you have LIFO behavior.',
    stage2: 'Use a Stack (or Monotonic Stack storing indices) so each element is pushed once and popped at most once.',
    stage3: [
      'Initialize an empty stack.',
      'Scan left to right; resolve/pop incompatible or matched items at the top of the stack.',
      'Push the current item (or its index if you need distances).',
      'Check what remains on the stack after the loop ends.'
    ],
    edges: ['Empty input', 'Single opening or closing item', 'Closing before opening (empty stack pop)', 'Leftover unresolved elements at the end']
  },
  {
    id: 'hash-map',
    name: 'Hash Map / Frequency Count',
    keywords: ['pair', 'sum', 'duplicate', 'frequency', 'count', 'anagram', 'distinct', 'unique', 'two sum', 'lookup', 'occurrence'],
    time: 'O(n)',
    timeRank: 2,
    space: 'O(n)',
    spaceRank: 2,
    stage1: 'If you catch yourself writing an inner loop just to ask "have I seen X before?" or "how many times does X appear?", you can trade O(n) memory to answer that in O(1) average time.',
    stage2: 'A Hash Map (`Map`/dict/unordered_map) or Hash Set records values, frequencies, or earliest/latest indices as you scan.',
    stage3: [
      'Decide what key -> value mapping answers your inner question (e.g. value -> index, value -> count).',
      'Scan the input once; query the map before updating it if self-pairing is forbidden.',
      'Update the map entry cleanly (avoid falsy checks for index 0 or count 0).'
    ],
    edges: ['Duplicate values', 'Index 0 or value 0 (falsy check bug)', 'Negative values', 'No valid pair / empty result']
  },
  {
    id: 'dp',
    name: 'Dynamic Programming',
    keywords: ['maximum', 'minimum', 'number of ways', 'count ways', 'longest', 'subsequence', 'knapsack', 'dp', 'climb', 'coins', 'partition'],
    time: 'O(n) or O(n * m)',
    timeRank: 2.5,
    space: 'O(n) or O(1)',
    spaceRank: 2,
    stage1: 'Check if a big problem splits into overlapping smaller subproblems where the best answer for size `i` only depends on a few smaller states (like `i - 1`, `i - 2`, or remaining capacity).',
    stage2: 'Define your DP state in one clear sentence ("dp[i] = ..."). Only after the state is crystal clear, write the recurrence transition and base cases.',
    stage3: [
      'Write down the exact meaning of dp[i] (or dp[i][j]).',
      'Set the smallest base cases (n = 0, n = 1).',
      'Express dp[i] using already-computed smaller states.',
      'Iterate in topological order and check whether you can compress space to O(1) variables.'
    ],
    edges: ['Base case n = 0 or n = 1', 'Impossible state / sentinel overflow', 'Order of iteration (forward vs backward for 0/1)', 'Modulo 10^9 + 7 if counting ways']
  },
  {
    id: 'graph',
    name: 'Graph / BFS / DFS',
    keywords: ['graph', 'tree', 'node', 'edge', 'grid', 'island', 'shortest path', 'connected', 'cycle', 'bfs', 'dfs', 'level'],
    time: 'O(V + E)',
    timeRank: 2,
    space: 'O(V)',
    spaceRank: 2,
    stage1: 'Identify what acts as a node (cells, states, indices) and what acts as an edge (valid moves/connections). For unweighted shortest paths, BFS explores layer by layer.',
    stage2: 'Use a Queue for BFS (shortest path / levels) or Recursion/Stack for DFS (reachability, components, backtracking) plus a `visited` set.',
    stage3: [
      'Build adjacency list (or 4/8 direction deltas for grids).',
      'Mark nodes as visited WHEN ENQUEUING (not only when dequeuing) to avoid duplicates.',
      'Handle disconnected components with an outer loop over all nodes if required.'
    ],
    edges: ['Disconnected graph / zero edges', 'Cycles (infinite loop without visited set)', 'Single node or empty grid', 'Out-of-bounds grid coordinates']
  },
  {
    id: 'intervals',
    name: 'Sorting & Greedy Intervals',
    keywords: ['interval', 'merge', 'overlap', 'schedule', 'meeting', 'range', 'sort', 'greedy', 'non-overlapping'],
    time: 'O(n log n)',
    timeRank: 3,
    space: 'O(n)',
    spaceRank: 2,
    stage1: 'When input ranges are unsorted, check whether sorting by start time or end time puts related items adjacent to each other so a single greedy pass works.',
    stage2: 'Sort with an explicit numeric comparator (never default string sort in JS!), then track the active merged or earliest-ending interval.',
    stage3: [
      'Handle empty / single-element input early.',
      'Sort by start (for merging) or end (for maximizing non-overlapping picks).',
      'Sweep once, deciding whether to extend the current interval or start a new one.'
    ],
    edges: ['Unsorted input', 'Touching endpoints ([1,4] and [4,5])', 'One interval fully inside another', 'Multi-digit numbers in JS sort']
  }
];

export function extractConstraintHint(text) {
  const lower = text.toLowerCase();
  const powMatch = lower.match(/(?:n|len|length|size)\s*(?:<=|≤|<)\s*10\^?(\d+)/);
  if (powMatch) {
    const exp = Number(powMatch[1]);
    if (exp >= 6) return { maxN: `10^${exp}`, suggestedTime: 'O(n) or O(log n)', warning: 'Even O(n log n) may be tight if constants are large.' };
    if (exp === 5) return { maxN: '10^5', suggestedTime: 'O(n) or O(n log n)', warning: 'O(n^2) will likely TLE (~10^10 operations).' };
    if (exp === 4) return { maxN: '10^4', suggestedTime: 'O(n log n) or O(n)', warning: 'O(n^2) is borderline and slow in practice.' };
    if (exp === 3) return { maxN: '10^3', suggestedTime: 'O(n^2) or better', warning: 'Avoid O(n^3) solutions.' };
    if (exp <= 2) return { maxN: `10^${exp}`, suggestedTime: 'O(n^2) or backtracking may fit', warning: 'Small constraints allow careful brute force or DP.' };
  }
  const bigNum = lower.match(/(?:n|length|size)\s*(?:<=|≤|<)\s*(\d[\d,]*)/);
  if (bigNum) {
    const val = Number(bigNum[1].replace(/,/g, ''));
    if (val >= 100000) return { maxN: val.toLocaleString(), suggestedTime: 'O(n) or O(n log n)', warning: 'Avoid nested loops.' };
    if (val >= 5000) return { maxN: val.toLocaleString(), suggestedTime: 'O(n log n) or O(n)', warning: 'O(n^2) will be sluggish.' };
  }
  return { maxN: 'Not specified', suggestedTime: 'Aim for O(n) or O(n log n)', warning: 'Check problem constraints on the source platform.' };
}

export function buildCustomProblem(rawText, customTitle = '') {
  const cleaned = rawText.trim();
  const lines = cleaned.split('\n').map(l => l.trim()).filter(Boolean);
  const rawFirst = lines[0] || '';
  const autoTitle = rawFirst.length <= 52
    ? rawFirst
    : rawFirst.slice(0, 52).replace(/\s+\S*$/, '') + '…';
  const title = customTitle.trim() || autoTitle || 'Custom Problem';
  const lower = cleaned.toLowerCase();

  let bestRule = PATTERN_RULES[3]; // default hash-map / general analysis
  let bestScore = 0;

  for (const rule of PATTERN_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) score += kw.includes(' ') ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  const constraintInfo = extractConstraintHint(cleaned);
  const constraints = [
    `Detected max size: ${constraintInfo.maxN}`,
    `Suggested runtime target: ${constraintInfo.suggestedTime}`,
    constraintInfo.warning
  ];

  // Auto-detect extra edge cases from phrasing
  const extraEdges = [];
  if (lower.includes('negative')) extraEdges.push('Negative numbers in input');
  if (lower.includes('duplicate') || lower.includes('same')) extraEdges.push('Duplicate values');
  if (lower.includes('empty') || lower.includes('0 <=')) extraEdges.push('Empty input / zero length');
  if (lower.includes('modulo') || lower.includes('10^9 + 7')) extraEdges.push('Integer overflow / apply modulo at each step');
  if (lower.includes('string')) extraEdges.push('Spaces, mixed case, or single-character string');

  const combinedEdges = Array.from(new Set([...bestRule.edges, ...extraEdges])).slice(0, 6);

  const explicitLogN = /o\(\s*log\s*n\s*\)/.test(lower);
  const targetTimeLabel = explicitLogN
    ? 'O(log n)'
    : bestRule.id === 'binary-search' && bestScore > 0
      ? 'O(log n)'
      : constraintInfo.suggestedTime.split(' or ')[0] || bestRule.time;

  return {
    id: `custom-${Date.now()}`,
    isCustom: true,
    title,
    difficulty: 'Custom',
    pattern: bestScore > 0 ? bestRule.name : 'General Decomposition',
    sourceTag: 'Pasted Problem',
    functionName: 'solve',
    params: ['input'],
    description: cleaned,
    constraints,
    targetComplexity: {
      time: targetTimeLabel,
      timeRank: explicitLogN ? 1.5 : bestRule.timeRank,
      space: bestRule.space,
      spaceRank: bestRule.spaceRank,
      note: constraintInfo.warning
    },
    examples: [],
    hints: [
      {
        stage: 1,
        label: 'Key Observation',
        prompt: 'Break the problem statement into input, invariant, and output.',
        body: bestScore > 0
          ? bestRule.stage1
          : 'Restate the problem in one sentence and solve a tiny 3-element example by hand. Pay attention to what information you repeatedly re-check during your manual trace.',
        checkQuestion: 'What is the simplest brute-force approach, and which step repeats unnecessary work?'
      },
      {
        stage: 2,
        label: 'Data Structure / Technique',
        prompt: `Likely pattern detected: ${bestScore > 0 ? bestRule.name : 'Try Hash Map / Sorting / Two Pointers'}.`,
        body: bestScore > 0
          ? bestRule.stage2
          : `Given target complexity ${constraintInfo.suggestedTime}, think about whether sorting (O(n log n)), a hash map (O(n) time, O(n) space), or two pointers (O(n) time, O(1) space) removes the repeated inner scan.`,
        checkQuestion: 'Why does this structure fit the problem constraints?'
      },
      {
        stage: 3,
        label: 'Step-by-Step Approach',
        prompt: 'Sketch the algorithm in plain English before coding.',
        body: bestRule.stage3,
        checkQuestion: 'Trace your steps on one normal case AND one tricky edge case by hand.'
      },
      {
        stage: 4,
        label: 'Edge-Case Checklist',
        prompt: 'Stress-test your thinking before submitting (no full code provided).',
        body: `Check these high-risk cases for your solution: ${combinedEdges.join(' · ')}.`,
        pseudocode: [
          '// Outline only — write the implementation in your own words',
          '1. Handle trivial/empty boundary cases first',
          `2. Set up state for ${bestScore > 0 ? bestRule.name : 'your chosen pattern'}`,
          '3. Loop while maintaining your invariant cleanly',
          '4. Verify return value on edge cases & constraints'
        ],
        checkQuestion: 'Which edge case above is most likely to break your first draft?'
      }
    ],
    tests: [],
    suggestedEdges: combinedEdges,
    starter: {
      javascript: `function solve(input) {\n  // Paste your attempt here for complexity & edge-case review.\n  // Tip: write a test case below to run it live.\n  \n}`,
      python: `def solve(input_data):\n    # Paste your attempt here for complexity & edge-case review.\n    pass`,
      cpp: `// Paste your C++ attempt here for complexity & edge-case review.\n`,
      java: `// Paste your Java attempt here for complexity & edge-case review.\n`
    }
  };
}
