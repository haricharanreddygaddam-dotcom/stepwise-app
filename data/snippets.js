// Legitimate boilerplate I/O templates & algorithm typing-drill snippets.

export const TYPING_SNIPPETS = [
  {
    id: 'binary-search',
    title: 'Binary Search Template',
    pattern: 'Divide & Conquer',
    language: 'javascript',
    code: `function binarySearch(nums, target) {\n  let left = 0, right = nums.length - 1;\n  while (left <= right) {\n    const mid = left + ((right - left) >> 1);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) left = mid + 1;\n    else right = mid - 1;\n  }\n  return -1;\n}`
  },
  {
    id: 'sliding-window',
    title: 'Unique Substring Window',
    pattern: 'Sliding Window',
    language: 'javascript',
    code: `function longestUnique(s) {\n  const seen = new Map();\n  let left = 0, best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (seen.has(ch) && seen.get(ch) >= left) {\n      left = seen.get(ch) + 1;\n    }\n    seen.set(ch, right);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}`
  },
  {
    id: 'two-sum-py',
    title: 'Two Sum Hash Map',
    pattern: 'Hash Map',
    language: 'python',
    code: `def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        need = target - x\n        if need in seen:\n            return [seen[need], i]\n        seen[x] = i\n    return []`
  },
  {
    id: 'bfs-cpp',
    title: 'Grid BFS Skeleton',
    pattern: 'Graph / BFS',
    language: 'cpp',
    code: `queue<pair<int, int>> q;\nq.push({0, 0});\nvector<int> dirs = {0, 1, 0, -1, 0};\nwhile (!q.empty()) {\n    auto [r, c] = q.front();\n    q.pop();\n    for (int d = 0; d < 4; d++) {\n        int nr = r + dirs[d], nc = c + dirs[d + 1];\n        if (nr >= 0 && nc >= 0 && nr < m && nc < n) {\n            q.push({nr, nc});\n        }\n    }\n}`
  },
  {
    id: 'stack-parens',
    title: 'Parentheses Stack Check',
    pattern: 'Stack',
    language: 'python',
    code: `def is_valid(s):\n    stack = []\n    pairs = {")": "(", "]": "[", "}": "{"}\n    for ch in s:\n        if ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n        else:\n            stack.append(ch)\n    return len(stack) == 0`
  }
];

export function generateBoilerplate({ language, inputShape, multiTest, platform }) {
  const header = `// Platform: ${platform} | Shape: ${inputShape}${multiTest ? ' (Multiple test cases T)' : ''}`;
  const pyHeader = `# Platform: ${platform} | Shape: ${inputShape}${multiTest ? ' (Multiple test cases T)' : ''}`;

  if (language === 'cpp') {
    const readBody =
      inputShape === 'array'
        ? `    int n;\n    cin >> n;\n    vector<long long> a(n);\n    for (int i = 0; i < n; i++) cin >> a[i];\n    // TODO: solve for array a`
        : inputShape === 'pair-array'
          ? `    int n;\n    long long target;\n    cin >> n >> target;\n    vector<long long> a(n);\n    for (int i = 0; i < n; i++) cin >> a[i];\n    // TODO: solve with array a and target`
          : inputShape === 'string'
            ? `    string s;\n    cin >> s;\n    // TODO: solve for string s`
            : `    int r, c;\n    cin >> r >> c;\n    vector<vector<int>> grid(r, vector<int>(c));\n    for (int i = 0; i < r; i++)\n        for (int j = 0; j < c; j++) cin >> grid[i][j];\n    // TODO: solve for grid`;

    return `${header}
#include <bits/stdc++.h>
using namespace std;

void solve() {
${readBody}
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
${multiTest ? '    int T;\n    cin >> T;\n    while (T--) solve();' : '    solve();'}
    return 0;
}`;
  }

  if (language === 'python') {
    const readBody =
      inputShape === 'array'
        ? `    n = int(next(it))\n    arr = [int(next(it)) for _ in range(n)]\n    # TODO: compute answer for arr`
        : inputShape === 'pair-array'
          ? `    n = int(next(it))\n    target = int(next(it))\n    arr = [int(next(it)) for _ in range(n)]\n    # TODO: compute answer using arr and target`
          : inputShape === 'string'
            ? `    s = next(it)\n    # TODO: compute answer for s`
            : `    r, c = int(next(it)), int(next(it))\n    grid = [[int(next(it)) for _ in range(c)] for _ in range(r)]\n    # TODO: compute answer for grid`;

    return `${pyHeader}
import sys

def main():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    it = iter(tokens)
${multiTest ? `    t = int(next(it))\n    out = []\n    for _ in range(t):\n${readBody.replace(/^/gm, '    ')}\n    # sys.stdout.write("\\n".join(map(str, out)))` : readBody}

if __name__ == "__main__":
    main()`;
  }

  if (language === 'java') {
    const readBody =
      inputShape === 'array'
        ? `        int n = nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = nextInt();\n        // TODO: solve for array a`
        : inputShape === 'pair-array'
          ? `        int n = nextInt();\n        int target = nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = nextInt();\n        // TODO: solve for array a and target`
          : inputShape === 'string'
            ? `        String s = next();\n        // TODO: solve for string s`
            : `        int r = nextInt(), c = nextInt();\n        int[][] grid = new int[r][c];\n        for (int i = 0; i < r; i++)\n            for (int j = 0; j < c; j++) grid[i][j] = nextInt();\n        // TODO: solve for grid`;

    return `${header}
import java.io.*;
import java.util.*;

public class Main {
    static BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
    static StringTokenizer st;

    static String next() throws IOException {
        while (st == null || !st.hasMoreTokens()) {
            String line = br.readLine();
            if (line == null) return null;
            st = new StringTokenizer(line);
        }
        return st.nextToken();
    }

    static int nextInt() throws IOException { return Integer.parseInt(next()); }

    static void solve() throws IOException {
${readBody}
    }

    public static void main(String[] args) throws IOException {
${multiTest ? '        int t = nextInt();\n        while (t-- > 0) solve();' : '        solve();'}
    }
}`;
  }

  // JavaScript (Node.js)
  const readBody =
    inputShape === 'array'
      ? `  const n = Number(tokens[idx++]);\n  const arr = tokens.slice(idx, idx + n).map(Number);\n  idx += n;\n  // TODO: solve for arr`
      : inputShape === 'pair-array'
        ? `  const n = Number(tokens[idx++]);\n  const target = Number(tokens[idx++]);\n  const arr = tokens.slice(idx, idx + n).map(Number);\n  idx += n;\n  // TODO: solve using arr and target`
        : inputShape === 'string'
          ? `  const s = tokens[idx++] || '';\n  // TODO: solve for string s`
          : `  const r = Number(tokens[idx++]), c = Number(tokens[idx++]);\n  const grid = Array.from({ length: r }, () => {\n    const row = tokens.slice(idx, idx + c).map(Number);\n    idx += c;\n    return row;\n  });\n  // TODO: solve for grid`;

  return `${header}
'use strict';
const fs = require('fs');
const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
let idx = 0;

function solve() {
${readBody}
}

${multiTest ? 'const T = Number(tokens[idx++] || 0);\nfor (let tc = 0; tc < T; tc++) solve();' : 'solve();'}`;
}
