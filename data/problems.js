// Curated interview & DSA practice problems with staged Socratic hints,
// real edge cases, and target complexity expectations.
// Note: NO full solution code is ever stored or revealed here.

export const PROBLEMS = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    pattern: 'Hash Map',
    sourceTag: 'Array · Lookup',
    functionName: 'twoSum',
    params: ['nums', 'target'],
    description:
      'Given an integer array nums and an integer target, return indices of the two distinct numbers such that they add up to target. You may assume each input has exactly one valid pair, and you may return the indices in any order.',
    constraints: [
      '2 <= nums.length <= 10^5',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Only one valid answer exists; cannot use the same element twice.'
    ],
    targetComplexity: {
      time: 'O(n)',
      timeRank: 2,
      space: 'O(n)',
      spaceRank: 2,
      note: 'With n up to 10^5, an O(n^2) nested loop can hit Time Limit Exceeded (~10^10 operations).'
    },
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]', explanation: 'nums[0] + nums[1] == 2 + 7 == 9.' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]', explanation: 'nums[1] + nums[2] == 2 + 4 == 6.' }
    ],
    hints: [
      {
        stage: 1,
        label: 'Key Observation',
        prompt: 'What number are you actually looking for when standing at nums[i]?',
        body: 'For any element x = nums[i], there is only one partner value that can complete the pair: complement = target - x. Instead of scanning the rest of the array repeatedly to ask "does complement exist?", ask how you can answer that question in constant time.',
        checkQuestion: 'Write down the complement formula in your own words before moving on.'
      },
      {
        stage: 2,
        label: 'Data Structure',
        prompt: 'How do you remember values AND their original indices?',
        body: 'A Hash Map (Map / object in JS, dict in Python, unordered_map in C++) maps each value you have already visited to its index. Checking whether complement exists in the map takes O(1) average time.',
        checkQuestion: 'Why is a Hash Map better than a plain Set here?'
      },
      {
        stage: 3,
        label: 'Step-by-Step Approach',
        prompt: 'One pass avoids pairing an element with itself.',
        body: [
          'Create an empty map to store { value -> index } for elements seen so far.',
          'Loop index i from 0 to nums.length - 1.',
          'Compute complement = target - nums[i].',
          'Check if complement is ALREADY in the map BEFORE inserting nums[i]. If so, return [map.get(complement), i].',
          'Otherwise store nums[i] -> i in the map and continue.'
        ],
        checkQuestion: 'What happens to [3, 3] with target = 6 if you insert first vs. check first?'
      },
      {
        stage: 4,
        label: 'Edge Cases & Structure',
        prompt: 'Outline only — fill in the implementation yourself.',
        body: 'Watch out for duplicate values (checking before storing prevents self-pairing), negative numbers and zeros (avoid falsy checks like `if (map[c])` because index 0 is falsy in JS!).',
        pseudocode: [
          'seen = new empty map',
          'for each index i with value x in nums:',
          '    need = target - x',
          '    if seen contains key need:',
          '        return [seen.get(need), i]',
          '    seen.set(x, i)',
          'return []  // fallback if no pair'
        ],
        checkQuestion: 'Double-check: does your lookup handle index 0 safely?'
      }
    ],
    tests: [
      { id: 's1', type: 'sample', name: 'Basic sorted pair', args: [[2, 7, 11, 15], 9], expected: [0, 1], compare: 'unorderedPair', why: 'Standard example with positive ascending numbers.' },
      { id: 's2', type: 'sample', name: 'Pair not at start', args: [[3, 2, 4], 6], expected: [1, 2], compare: 'unorderedPair', why: 'Ensures you do not pair index 0 (3) with itself.' },
      { id: 'e1', type: 'edge', name: 'Duplicate values', args: [[3, 3], 6], expected: [0, 1], compare: 'unorderedPair', why: 'Tests whether checking before inserting preserves both distinct indices.' },
      { id: 'e2', type: 'edge', name: 'Negative & zero sum', args: [[-3, 4, 3, 90], 0], expected: [0, 2], compare: 'unorderedPair', why: 'Catches bugs where negative keys or index 0 are treated as falsy.' },
      { id: 'e3', type: 'edge', name: 'Two zeros', args: [[0, 4, 3, 0], 0], expected: [0, 3], compare: 'unorderedPair', why: 'Combines duplicate values AND value 0 AND index 0.' },
      { id: 'e4', type: 'edge', name: 'All negative numbers', args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4], compare: 'unorderedPair', why: 'Ensures no assumption that values are non-negative or <= target.' },
      { id: 'p1', type: 'stress', name: 'Large input (n = 15,000)', generate: 'twoSumLarge', compare: 'unorderedPair', why: 'Flags O(n^2) solutions that slow down sharply as n grows.' }
    ],
    starter: {
      javascript: `function twoSum(nums, target) {\n  // Think first: what should you store as you scan?\n  \n  return [];\n}`,
      python: `def two_sum(nums, target):\n    # Think first: what should you store as you scan?\n    seen = {}\n    pass`,
      cpp: `vector<int> twoSum(vector<int>& nums, int target) {\n    // Think first: what should you store as you scan?\n    return {};\n}`,
      java: `public int[] twoSum(int[] nums, int target) {\n    // Think first: what should you store as you scan?\n    return new int[]{};\n}`
    }
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    pattern: 'Stack',
    sourceTag: 'String · Matching',
    functionName: 'isValid',
    params: ['s'],
    description:
      "Given a string s containing only the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. Every open bracket must be closed by the same type of bracket, and in the correct nesting order.",
    constraints: [
      '0 <= s.length <= 10^5',
      "s consists of parentheses only: '()[]{}'."
    ],
    targetComplexity: {
      time: 'O(n)',
      timeRank: 2,
      space: 'O(n)',
      spaceRank: 2,
      note: 'Each character is pushed and popped at most once.'
    },
    examples: [
      { input: 's = "()"', output: 'true', explanation: 'Matching round brackets.' },
      { input: 's = "()[]{}"', output: 'true', explanation: 'Sequential valid pairs.' },
      { input: 's = "(]"', output: 'false', explanation: 'Mismatched bracket types.' }
    ],
    hints: [
      {
        stage: 1,
        label: 'Key Observation',
        prompt: 'Why is counting each bracket type not enough?',
        body: 'In "([)]", the counts are balanced, yet it is invalid. The MOST RECENT unmatched opening bracket must always be the FIRST one to get closed (Last-In, First-Out).',
        checkQuestion: 'Give one short example where counts match but nesting is wrong.'
      },
      {
        stage: 2,
        label: 'Data Structure',
        prompt: 'Which structure enforces Last-In, First-Out order?',
        body: 'A Stack (an array using push/pop in JS, list in Python). Pair it with a tiny lookup map linking each closing bracket to its matching opener (or vice versa).',
        checkQuestion: 'What should happen if you see a closing bracket while the stack is empty?'
      },
      {
        stage: 3,
        label: 'Step-by-Step Approach',
        prompt: 'Walk through the string once from left to right.',
        body: [
          'Optional quick win: if s.length is odd, it can never be completely paired — return false.',
          'Initialize an empty stack.',
          'For each character ch in s: if it is an opening bracket, push it onto the stack.',
          'If it is a closing bracket, check that the stack is non-empty AND its top matches ch; pop if it matches, else return false.',
          'After the loop finishes, the string is valid ONLY if the stack is empty.'
        ],
        checkQuestion: 'Why is returning `true` unconditionally at the end a bug?'
      },
      {
        stage: 4,
        label: 'Edge Cases & Structure',
        prompt: 'Outline only — write the code yourself.',
        body: 'Test empty string ("" -> true), single open/close ("(", ")"), closing before opening (")("), and extra unclosed opens left on the stack ("((())").',
        pseudocode: [
          'if length(s) is odd: return false',
          'stack = []',
          'pairs = { ")": "(", "]": "[", "}": "{" }',
          'for each char ch in s:',
          '    if ch is an opener: push ch to stack',
          '    else if stack is empty or pop(stack) != pairs[ch]: return false',
          'return stack is empty'
        ],
        checkQuestion: 'Did you check the stack is empty at the end?'
      }
    ],
    tests: [
      { id: 's1', type: 'sample', name: 'Simple pair', args: ['()'], expected: true, why: 'Minimum valid non-empty pair.' },
      { id: 's2', type: 'sample', name: 'All bracket types', args: ['()[]{}'], expected: true, why: 'Sequential valid pairs of every type.' },
      { id: 's3', type: 'sample', name: 'Mismatched pair', args: ['(]'], expected: false, why: 'Same count of open/close but different types.' },
      { id: 'e1', type: 'edge', name: 'Empty string', args: [''], expected: true, why: 'Zero unmatched brackets is considered valid.' },
      { id: 'e2', type: 'edge', name: 'Single opener', args: ['('], expected: false, why: 'Catches forgetting to check stack emptiness at the end.' },
      { id: 'e3', type: 'edge', name: 'Closing before opening', args: [')('], expected: false, why: 'Catches popping from an empty stack without guarding.' },
      { id: 'e4', type: 'edge', name: 'Interleaved order', args: ['([)]'], expected: false, why: 'Defeats counter-only solutions that ignore nesting order.' },
      { id: 'e5', type: 'edge', name: 'Deeply nested valid', args: ['{[(())]}'], expected: true, why: 'Verifies full LIFO stack unwinding.' },
      { id: 'e6', type: 'edge', name: 'Leftover unclosed opener', args: ['((()))('], expected: false, why: 'Valid prefix followed by a trailing unclosed bracket.' }
    ],
    starter: {
      javascript: `function isValid(s) {\n  // Remember: which opening bracket must close first?\n  \n  return false;\n}`,
      python: `def is_valid(s):\n    # Remember: which opening bracket must close first?\n    stack = []\n    pass`,
      cpp: `bool isValid(string s) {\n    // Remember: which opening bracket must close first?\n    return false;\n}`,
      java: `public boolean isValid(String s) {\n    // Remember: which opening bracket must close first?\n    return false;\n}`
    }
  },
  {
    id: 'best-time-stock',
    title: 'Best Time to Buy & Sell Stock',
    difficulty: 'Easy',
    pattern: 'Greedy / Running Min',
    sourceTag: 'Array · One Pass',
    functionName: 'maxProfit',
    params: ['prices'],
    description:
      'You are given an array prices where prices[i] is the price of a stock on day i. Maximize your profit by choosing a single day to buy and a future day to sell. Return 0 if no profit is possible.',
    constraints: [
      '0 <= prices.length <= 10^5',
      '0 <= prices[i] <= 10^4'
    ],
    targetComplexity: {
      time: 'O(n)',
      timeRank: 2,
      space: 'O(1)',
      spaceRank: 1,
      note: 'Only two scalar variables are needed in a single left-to-right pass.'
    },
    examples: [
      { input: 'prices = [7, 1, 5, 3, 6, 4]', output: '5', explanation: 'Buy on day 2 (price = 1), sell on day 5 (price = 6), profit = 5.' },
      { input: 'prices = [7, 6, 4, 3, 1]', output: '0', explanation: 'Prices only fall; do not make a transaction.' }
    ],
    hints: [
      {
        stage: 1,
        label: 'Key Observation',
        prompt: 'If you decide to sell today, which past day should you have bought on?',
        body: 'To maximize profit when selling on day i, you only ever want to know the LOWEST price strictly before (or up to) day i. You never need to compare against every earlier day individually.',
        checkQuestion: 'Can you sell before you buy? What does that mean for global min vs. running min?'
      },
      {
        stage: 2,
        label: 'State Tracking',
        prompt: 'Which two numbers summarize everything you need from the past?',
        body: 'Track just `minPrice` (lowest price seen so far) and `bestProfit` (largest `price - minPrice` achieved so far). No extra array, stack, or map is required — O(1) space!',
        checkQuestion: 'What happens if you find the global minimum near the end, like [5, 10, 1, 2]?'
      },
      {
        stage: 3,
        label: 'Step-by-Step Approach',
        prompt: 'Update running minimum and best profit in one loop.',
        body: [
          'If prices has fewer than 2 days, return 0.',
          'Set minPrice = Infinity (or prices[0]) and bestProfit = 0.',
          'For each price in prices: if price < minPrice, update minPrice = price; otherwise update bestProfit = max(bestProfit, price - minPrice).',
          'Return bestProfit.'
        ],
        checkQuestion: 'Why is initializing bestProfit to 0 better than -Infinity?'
      },
      {
        stage: 4,
        label: 'Edge Cases & Structure',
        prompt: 'Outline only — fill in the code yourself.',
        body: 'Check empty array [], single day [5], strictly decreasing prices [7,6,4,3,1], flat prices [3,3,3], and cases where the lowest price occurs AFTER the best sell window ([5,10,1,2]).',
        pseudocode: [
          'minPrice = Infinity',
          'bestProfit = 0',
          'for each p in prices:',
          '    minPrice = min(minPrice, p)',
          '    bestProfit = max(bestProfit, p - minPrice)',
          'return bestProfit'
        ],
        checkQuestion: 'Verify: if prices = [2, 10, 1, 4], does updating minPrice overwrite bestProfit?'
      }
    ],
    tests: [
      { id: 's1', type: 'sample', name: 'Typical market swing', args: [[7, 1, 5, 3, 6, 4]], expected: 5, why: 'Best buy is not day 0 and best sell is not the last day.' },
      { id: 's2', type: 'sample', name: 'Strictly decreasing', args: [[7, 6, 4, 3, 1]], expected: 0, why: 'Never return a negative profit; choosing no trade yields 0.' },
      { id: 'e1', type: 'edge', name: 'Empty array', args: [[]], expected: 0, why: 'No days available means zero profit.' },
      { id: 'e2', type: 'edge', name: 'Single day', args: [[5]], expected: 0, why: 'Cannot sell on a future day with only one price.' },
      { id: 'e3', type: 'edge', name: 'Min occurs after best peak', args: [[5, 10, 1, 2]], expected: 5, why: 'Breaks naive "find global min then global max" approaches.' },
      { id: 'e4', type: 'edge', name: 'Flat prices', args: [[3, 3, 3, 3]], expected: 0, why: 'Buy and sell at same price yields 0 profit.' },
      { id: 'e5', type: 'edge', name: 'Late dip, small rebound', args: [[2, 10, 1, 4]], expected: 8, why: 'Updating minPrice must not erase an earlier better profit.' },
      { id: 'p1', type: 'stress', name: 'Large input (n = 20,000)', generate: 'stockLarge', why: 'Catches O(n^2) nested-loop buy/sell pair enumeration.' }
    ],
    starter: {
      javascript: `function maxProfit(prices) {\n  // What two values do you need to track while scanning once?\n  \n  return 0;\n}`,
      python: `def max_profit(prices):\n    # What two values do you need to track while scanning once?\n    pass`,
      cpp: `int maxProfit(vector<int>& prices) {\n    // What two values do you need to track while scanning once?\n    return 0;\n}`,
      java: `public int maxProfit(int[] prices) {\n    // What two values do you need to track while scanning once?\n    return 0;\n}`
    }
  },
  {
    id: 'longest-substring',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    pattern: 'Sliding Window',
    sourceTag: 'String · Two Pointers',
    functionName: 'lengthOfLongestSubstring',
    params: ['s'],
    description:
      'Given a string s, find the length of the longest contiguous substring without repeating characters.',
    constraints: [
      '0 <= s.length <= 5 * 10^4',
      's may contain letters, digits, symbols, and spaces.'
    ],
    targetComplexity: {
      time: 'O(n)',
      timeRank: 2,
      space: 'O(min(n, alphabet))',
      spaceRank: 2,
      note: 'Each index is visited at most twice by left and right pointers (or once when jumping left).'
    },
    examples: [
      { input: 's = "abcabcbb"', output: '3', explanation: 'The longest unique substring is "abc" (length 3).' },
      { input: 's = "pwwkew"', output: '3', explanation: '"wke" has length 3. Note "pwke" is a subsequence, not a substring.' }
    ],
    hints: [
      {
        stage: 1,
        label: 'Key Observation',
        prompt: 'Why is restarting from scratch at every duplicate wasteful?',
        body: 'Because substrings are contiguous, you maintain a valid window [left, right] with all unique characters. When right hits a character already inside the window, you only need to slide left forward past its previous occurrence.',
        checkQuestion: 'What is the difference between a substring and a subsequence?'
      },
      {
        stage: 2,
        label: 'Data Structure',
        prompt: 'How do you know if a character is currently inside your window?',
        body: 'Either a Set representing the active window (shrink left in a while loop until the duplicate leaves), OR a Map storing `{ char -> lastSeenIndex }` so you can jump `left` directly.',
        checkQuestion: 'If using lastSeenIndex, what happens if the previous duplicate is BEFORE left?'
      },
      {
        stage: 3,
        label: 'Step-by-Step Approach',
        prompt: 'Maintain the invariant: no duplicates inside [left, right].',
        body: [
          'Keep `left = 0`, `best = 0`, and a map `lastSeen` of char -> last index.',
          'Advance `right` from 0 to s.length - 1.',
          'If `s[right]` is in `lastSeen` AND `lastSeen.get(s[right]) >= left`, jump `left = lastSeen.get(s[right]) + 1`.',
          'Update `lastSeen.set(s[right], right)`.',
          'Update `best = max(best, right - left + 1)`.'
        ],
        checkQuestion: 'Trace "abba" step by step — why must `left` never move backward?'
      },
      {
        stage: 4,
        label: 'Edge Cases & Structure',
        prompt: 'Outline only — implement it yourself.',
        body: 'Classic bug trap: `"abba"`! When right reaches the second `a`, `lastSeen["a"]` is 0, while `left` is already 2. Without `>= left` (or `Math.max(left, ...)`), `left` jumps backward and falsely counts `"bb"` inside the window.',
        pseudocode: [
          'left = 0, best = 0, lastSeen = map()',
          'for right from 0 to length(s) - 1:',
          '    ch = s[right]',
          '    if ch in lastSeen and lastSeen[ch] >= left:',
          '        left = lastSeen[ch] + 1',
          '    lastSeen[ch] = right',
          '    best = max(best, right - left + 1)',
          'return best'
        ],
        checkQuestion: 'Also check empty string "", single char "a", and spaces/punctuation.'
      }
    ],
    tests: [
      { id: 's1', type: 'sample', name: 'Repeating pattern', args: ['abcabcbb'], expected: 3, why: 'Standard sliding-window rotation.' },
      { id: 's2', type: 'sample', name: 'All identical', args: ['bbbbb'], expected: 1, why: 'Window constantly collapses to size 1.' },
      { id: 's3', type: 'sample', name: 'Substring vs subsequence', args: ['pwwkew'], expected: 3, why: 'Longest valid contiguous block is "wke".' },
      { id: 'e1', type: 'edge', name: 'Empty string', args: [''], expected: 0, why: 'Zero characters -> length 0.' },
      { id: 'e2', type: 'edge', name: 'Single character', args: ['a'], expected: 1, why: 'Off-by-one check on window length formula (right - left + 1).' },
      { id: 'e3', type: 'edge', name: 'Stale duplicate ("abba")', args: ['abba'], expected: 2, why: 'THE classic bug: ensures left pointer never moves backward.' },
      { id: 'e4', type: 'edge', name: 'All unique characters', args: ['abcdef'], expected: 6, why: 'Never triggers shrinking branch; tests final window size.' },
      { id: 'e5', type: 'edge', name: 'Spaces & symbols', args: ['a b!a'], expected: 4, why: 'Ensures you do not strip spaces or assume lowercase a-z only.' }
    ],
    starter: {
      javascript: `function lengthOfLongestSubstring(s) {\n  // Use a sliding window [left, right] with all unique characters.\n  \n  return 0;\n}`,
      python: `def length_of_longest_substring(s):\n    # Use a sliding window [left, right] with all unique characters.\n    pass`,
      cpp: `int lengthOfLongestSubstring(string s) {\n    // Use a sliding window [left, right] with all unique characters.\n    return 0;\n}`,
      java: `public int lengthOfLongestSubstring(String s) {\n    // Use a sliding window [left, right] with all unique characters.\n    return 0;\n}`
    }
  },
  {
    id: 'search-rotated',
    title: 'Search in Rotated Sorted Array',
    difficulty: 'Medium',
    pattern: 'Binary Search',
    sourceTag: 'Array · Divide & Conquer',
    functionName: 'search',
    params: ['nums', 'target'],
    description:
      'An ascending array of distinct integers was rotated at some unknown pivot index. Given nums and target, return the index of target if it exists in nums, or -1 otherwise. You must achieve O(log n) runtime.',
    constraints: [
      '0 <= nums.length <= 10^5',
      'All values of nums are unique.',
      'nums is an ascending array possibly rotated at one pivot.'
    ],
    targetComplexity: {
      time: 'O(log n)',
      timeRank: 1.5,
      space: 'O(1)',
      spaceRank: 1,
      note: 'A linear scan passes correctness but fails the O(log n) interview requirement.'
    },
    examples: [
      { input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0', output: '4', explanation: 'Value 0 sits at index 4.' },
      { input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 3', output: '-1', explanation: '3 is absent.' }
    ],
    hints: [
      {
        stage: 1,
        label: 'Key Observation',
        prompt: 'Split a rotated sorted array at mid. What is ALWAYS true about the two halves?',
        body: 'At least ONE of the two halves — [left..mid] or [mid..right] — is guaranteed to be completely sorted! You can tell which half is sorted by comparing nums[left] with nums[mid].',
        checkQuestion: 'Given [4,5,6,7,0,1,2] and mid=3 (value 7), which half is sorted?'
      },
      {
        stage: 2,
        label: 'Algorithm',
        prompt: 'How do you discard half the array when you know one side is sorted?',
        body: 'Once you identify the sorted half, checking if `target` lies inside its `[low, high]` value range is trivial. If it does, search that half; otherwise discard it and search the other half.',
        checkQuestion: 'If the left half is sorted and target is NOT in [nums[left], nums[mid]], where must target be?'
      },
      {
        stage: 3,
        label: 'Step-by-Step Approach',
        prompt: 'Modified binary search keeps O(log n) time and O(1) space.',
        body: [
          'Set left = 0, right = nums.length - 1.',
          'While left <= right: compute mid = Math.floor((left + right) / 2).',
          'If nums[mid] === target, return mid.',
          'If nums[left] <= nums[mid], left half is sorted: if nums[left] <= target && target < nums[mid], set right = mid - 1; else left = mid + 1.',
          'Else right half is sorted: if nums[mid] < target && target <= nums[right], set left = mid + 1; else right = mid - 1.',
          'Return -1 if loop finishes.'
        ],
        checkQuestion: 'Why use `nums[left] <= nums[mid]` (with `=`) instead of `<`?'
      },
      {
        stage: 4,
        label: 'Edge Cases & Structure',
        prompt: 'Outline only — write the implementation yourself.',
        body: 'The `<=` on `nums[left] <= nums[mid]` matters when the window shrinks to 2 elements (`left === mid`), such as `[3, 1], target = 1`! Also check empty array, single element, and unrotated arrays.',
        pseudocode: [
          'left = 0, right = length(nums) - 1',
          'while left <= right:',
          '    mid = floor((left + right) / 2)',
          '    if nums[mid] == target: return mid',
          '    if nums[left] <= nums[mid]:   // left half sorted',
          '        if nums[left] <= target < nums[mid]: right = mid - 1',
          '        else: left = mid + 1',
          '    else:                         // right half sorted',
          '        if nums[mid] < target <= nums[right]: left = mid + 1',
          '        else: right = mid - 1',
          'return -1'
        ],
        checkQuestion: 'Verify your boundary comparison for `[3, 1]` searching for `1`.'
      }
    ],
    tests: [
      { id: 's1', type: 'sample', name: 'Target in right half', args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4, why: 'Standard pivot rotation case.' },
      { id: 's2', type: 'sample', name: 'Target missing', args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1, why: 'Target falls in the gap between halves.' },
      { id: 'e1', type: 'edge', name: 'Empty array', args: [[], 5], expected: -1, why: 'Loop must not execute or index out of bounds.' },
      { id: 'e2', type: 'edge', name: 'Single element found', args: [[1], 1], expected: 0, why: 'Requires `left <= right` (not `<`).' },
      { id: 'e3', type: 'edge', name: 'Two elements rotated (find 2nd)', args: [[3, 1], 1], expected: 1, why: 'Classic trap when using `<` instead of `<=` for left-half check.' },
      { id: 'e4', type: 'edge', name: 'Two elements rotated (find 1st)', args: [[3, 1], 3], expected: 0, why: 'Target sits at left === mid.' },
      { id: 'e5', type: 'edge', name: 'Not rotated at all', args: [[1, 2, 3, 4, 5], 4], expected: 3, why: 'Zero rotation is still a valid rotated array.' },
      { id: 'e6', type: 'edge', name: 'Target at pivot minimum', args: [[6, 7, 1, 2, 3, 4, 5], 1], expected: 2, why: 'Tests exact transition boundary.' }
    ],
    starter: {
      javascript: `function search(nums, target) {\n  // Goal: O(log n). At any mid, one half is always sorted.\n  \n  return -1;\n}`,
      python: `def search(nums, target):\n    # Goal: O(log n). At any mid, one half is always sorted.\n    pass`,
      cpp: `int search(vector<int>& nums, int target) {\n    // Goal: O(log n). At any mid, one half is always sorted.\n    return -1;\n}`,
      java: `public int search(int[] nums, int target) {\n    // Goal: O(log n). At any mid, one half is always sorted.\n    return -1;\n}`
    }
  },
  {
    id: 'merge-intervals',
    title: 'Merge Intervals',
    difficulty: 'Medium',
    pattern: 'Sorting & Intervals',
    sourceTag: 'Sorting · Greedy',
    functionName: 'merge',
    params: ['intervals'],
    description:
      'Given an array of intervals where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of the non-overlapping intervals that cover all the intervals in the input.',
    constraints: [
      '0 <= intervals.length <= 10^4',
      'intervals[i].length == 2',
      '0 <= start_i <= end_i <= 10^4',
      'Input intervals are NOT guaranteed to be sorted.'
    ],
    targetComplexity: {
      time: 'O(n log n)',
      timeRank: 3,
      space: 'O(n)',
      spaceRank: 2,
      note: 'Sorting dominates the runtime; the merge sweep itself is O(n).'
    },
    examples: [
      { input: '[[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]', explanation: '[1,3] and [2,6] overlap and merge into [1,6].' },
      { input: '[[1,4],[4,5]]', output: '[[1,5]]', explanation: 'Touching endpoints [1,4] and [4,5] count as overlapping.' }
    ],
    hints: [
      {
        stage: 1,
        label: 'Key Observation',
        prompt: 'Why is checking every pair awkward on unsorted intervals?',
        body: 'In arbitrary order, merging two intervals can suddenly make a third earlier interval overlap. Once you sort intervals by start time, any interval that can overlap the current merged interval must appear immediately next to it.',
        checkQuestion: 'When you sort in JS, why is `intervals.sort()` alone dangerous?'
      },
      {
        stage: 2,
        label: 'Sorting & Invariant',
        prompt: 'How do you sort cleanly and decide whether two sorted intervals overlap?',
        body: 'Sort with `(a, b) => a[0] - b[0]` (numeric comparator, not string sort!). Given the last merged interval `last` and next interval `[start, end]`, they overlap if and only if `start <= last[1]`.',
        checkQuestion: 'When they overlap, is the new end always `end`, or could `last[1]` be larger?'
      },
      {
        stage: 3,
        label: 'Step-by-Step Approach',
        prompt: 'Sort first, then sweep once keeping the active merged interval.',
        body: [
          'If intervals.length <= 1, return a copy of intervals.',
          'Sort intervals ascending by start value (`a[0] - b[0]`).',
          'Start `result` with a copy of the first interval.',
          'For each remaining `[start, end]`: if `start <= last[1]`, extend `last[1] = Math.max(last[1], end)`; otherwise push `[start, end]` as a new interval.',
          'Return `result`.'
        ],
        checkQuestion: 'Why use `Math.max(last[1], end)` instead of just assigning `end`?'
      },
      {
        stage: 4,
        label: 'Edge Cases & Structure',
        prompt: 'Outline only — implement it yourself.',
        body: 'Test: unsorted input, touching endpoints `[[1,4],[4,5]]`, fully contained interval `[[1,10],[2,5]]`, empty input `[]`, single interval `[[5,7]]`, and mutating input safely (copy `[...first]`).',
        pseudocode: [
          'if length(intervals) <= 1: return intervals',
          'sort intervals by start ascending',
          'merged = [ copy(intervals[0]) ]',
          'for each [start, end] from index 1 onward:',
          '    last = merged[last index]',
          '    if start <= last[1]:',
          '        last[1] = max(last[1], end)',
          '    else:',
          '        push [start, end] to merged',
          'return merged'
        ],
        checkQuestion: 'Did you use `<=` for touching intervals like [1,4] and [4,5]?'
      }
    ],
    tests: [
      { id: 's1', type: 'sample', name: 'Partial overlap', args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]], why: 'Standard merging of adjacent overlapping ranges.' },
      { id: 's2', type: 'sample', name: 'Touching endpoints', args: [[[1, 4], [4, 5]]], expected: [[1, 5]], why: 'Tests `<=` vs `<` overlap condition.' },
      { id: 'e1', type: 'edge', name: 'Unsorted input', args: [[[8, 10], [1, 3], [2, 6]]], expected: [[1, 6], [8, 10]], why: 'Ensures you sort numerically by start before sweeping.' },
      { id: 'e2', type: 'edge', name: 'Fully contained interval', args: [[[1, 10], [2, 5], [3, 7]]], expected: [[1, 10]], why: 'Catches overwriting last[1] with end instead of max(last[1], end).' },
      { id: 'e3', type: 'edge', name: 'Empty input', args: [[]], expected: [], why: 'Avoids indexing intervals[0] on empty array.' },
      { id: 'e4', type: 'edge', name: 'Single interval', args: [[[5, 7]]], expected: [[5, 7]], why: 'Minimum non-empty input.' },
      { id: 'e5', type: 'edge', name: 'Zero-length & touching', args: [[[1, 1], [1, 1], [1, 2]]], expected: [[1, 2]], why: 'Handles degenerate point intervals cleanly.' },
      { id: 'e6', type: 'edge', name: 'Multi-digit numeric sort', args: [[[2, 3], [10, 12], [1, 4]]], expected: [[1, 4], [10, 12]], why: 'Breaks default lexicographic sort where "10" comes before "2".' }
    ],
    starter: {
      javascript: `function merge(intervals) {\n  // Hint: what order makes overlapping intervals sit next to each other?\n  \n  return [];\n}`,
      python: `def merge(intervals):\n    # Hint: what order makes overlapping intervals sit next to each other?\n    pass`,
      cpp: `vector<vector<int>> merge(vector<vector<int>>& intervals) {\n    // Hint: what order makes overlapping intervals sit next to each other?\n    return {};\n}`,
      java: `public int[][] merge(int[][] intervals) {\n    // Hint: what order makes overlapping intervals sit next to each other?\n    return new int[][]{};\n}`
    }
  }
];
