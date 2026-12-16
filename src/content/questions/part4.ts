import type { PracticeQuestion } from './types'

export const questionsPart4: PracticeQuestion[] = [
  // ===================== Fibonacci DP (4) =====================
  {
    id: 'fib-1',
    topic: 'fib',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '你正在爬一座有 30 级台阶的楼梯，每次只能迈 1 级或 2 级。问“走到第 30 级共有多少种不同走法”，这个问题的本质模型是？|You are climbing 30 stairs taking 1 or 2 steps at a time. Counting distinct ways to reach step 30 reduces directly to which model?',
    options: [
      '斐波那契动态规划：`dp[i] = dp[i-1] + dp[i-2]`|Fibonacci DP: `dp[i] = dp[i-1] + dp[i-2]`',
      '二分查找|Binary search',
      'Dijkstra 最短路|Dijkstra’s algorithm',
      '归并排序|Merge sort',
    ],
    answerIndex: 0,
    explanation: '到达第 `i` 级的最后一步要么从第 `i-1` 级迈 1 步上来，要么从第 `i-2` 级迈 2 步上来，两种走法互斥相加正是斐波那契递推！|You arrive at step `i` from either `i-1` or `i-2`, giving the exact Fibonacci recurrence.',
  },
  {
    id: 'fib-2',
    topic: 'fib',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '约定 `f(0) = 0, f(1) = 1`，则 `f(7)` 等于多少？|With `f(0) = 0` and `f(1) = 1`, what is `f(7)`?',
    options: ['8', '13', '21', '34'],
    answerIndex: 1,
    explanation: '依次写出：f(0)=0, f(1)=1, f(2)=1, f(3)=2, f(4)=3, f(5)=5, f(6)=8, f(7)=13！|0, 1, 1, 2, 3, 5, 8, 13 → f(7) = 13.',
  },
  {
    id: 'fib-3',
    topic: 'fib',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 C 语言 O(1) 空间斐波那契算 `fib(5)` 居然输出了 `16`（正确是 `5`），bug 出在哪两行？|This C O(1)-space Fibonacci outputs `16` instead of `5` for `fib(5)`! What went wrong?',
    code: {
      language: 'C',
      snippet: `int a = 0, b = 1;
for (int i = 2; i <= n; i++) {
    a = b;
    b = a + b;   // Bug!
}
return b;`,
    },
    options: [
      '先写了 `a = b` 把旧的 `a` 覆盖了，下一行 `b = a + b` 变成了 `b = 2 * b`（求 2 的幂）！必须先算 `int c = a + b;`|`a = b` overwrote old `a`, turning `b = a + b` into doubling `2*b`! Compute `int c = a + b;` first',
      '循环应该从 `i = 0` 开始|Loop should start at 0',
      '初始值应该是 `a = 1, b = 1`|Initial values should be 1, 1',
      '应该返回 `a` 而不是 `b`|Should return `a`',
    ],
    answerIndex: 0,
    explanation: '`a = b` 之后 `a` 和 `b` 相等了，再加就是翻倍！必须引入临时变量 `c = a + b; a = b; b = c;`。|Overwriting `a` first turns the loop into powers of 2; always compute `c = a + b` before shifting.',
  },
  {
    id: 'fib-4',
    topic: 'fib',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '把斐波那契从“朴素递归”升级成“滚动变量自底向上 DP”，时间和空间复杂度分别发生了怎样的飞跃？|How do time and space improve when upgrading Fibonacci from naive recursion to rolling-variable bottom-up DP?',
    options: [
      '时间从 O(2ⁿ) 降到 O(n)，空间从 O(n) 调用栈降到 O(1)|Time drops from O(2ⁿ) to O(n), and space drops from O(n) call stack to O(1)',
      '时间从 O(n²) 降到 O(log n)，空间不变|Time O(n²) → O(log n), same space',
      '时间不变，只有空间减少|Same time, less space',
      '时间变成 O(n log n)，空间 O(n)|Time O(n log n), space O(n)',
    ],
    answerIndex: 0,
    explanation: '消除重叠子问题让时间从指数 O(2ⁿ) 暴降为线性 O(n)；只保留最近两项让空间降至 O(1)！|Eliminating redundant recursion drops time from O(2ⁿ) to O(n), and rolling two variables cuts space to O(1).',
  },

  // ===================== 0/1 Knapsack (4) =====================
  {
    id: 'knapsack-1',
    topic: 'knapsack',
    kind: 'scenario',
    difficulty: 'medium',
    prompt: '你的云主机有 8 GB 内存预算，有 5 个不可拆分的微服务插件（各有内存占用与业务收益，每个最多装 1 个）。想选出总收益最高的组合，为什么不能用“按性价比贪心”？|You have an 8 GB RAM cap and 5 indivisible plugins (max 1 each). Why can’t greedy by value-per-GB solve this?',
    options: [
      '插件不可拆分，拿了性价比最高的可能留下装不下任何插件的碎片空间，必须用 0/1 背包 DP|Plugins are indivisible — taking the highest ratio can waste leftover RAM that another pair fills better; requires 0/1 Knapsack DP',
      '因为贪心算法不支持加法|Greedy doesn’t support addition',
      '因为内存必须是 2 的幂|RAM must be a power of 2',
      '因为只有 5 个插件太少了|5 plugins is too few',
    ],
    answerIndex: 0,
    explanation: '0/1 物品不可切割，局部性价比最高的单件可能卡死剩余容量，导致不如两件略低性价比但严丝合缝塞满容量的组合！|Indivisible items can leave wasted slack capacity, breaking greedy choice; 0/1 Knapsack DP evaluates all capacity subproblems.',
  },
  {
    id: 'knapsack-2',
    topic: 'knapsack',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '0/1 背包容量 W = 5，物品列表：(w=2, v=3), (w=3, v=4), (w=4, v=6)。最大能装出多少总价值？|0/1 Knapsack with capacity W = 5 and items (w=2,v=3), (w=3,v=4), (w=4,v=6). What is the maximum total value?',
    options: ['6', '7', '9', '10'],
    answerIndex: 1,
    explanation: '选 (2,3) + (3,4) 刚好重 5、价值 **7**；如果选最贵的 (4,6) 剩容量 1 装不下其他任何物品，价值仅 6！|Items (2,3)+(3,4) weigh 5 for value **7**, beating the single (4,6) item (value 6).',
  },
  {
    id: 'knapsack-3',
    topic: 'knapsack',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段一维空间优化的 C 语言 0/1 背包，面对仅 1 件物品 `(w=2, v=5)`、容量 `cap=6` 时居然算出了 `15`（把同一件物品塞了 3 次）！错在哪？|This 1D C 0/1 Knapsack returns `15` for ONE item `(w=2, v=5)` in capacity `6` (picking it 3 times!). Why?',
    code: {
      language: 'C',
      snippet: `for (int i = 0; i < n; i++) {
    for (int c = w[i]; c <= cap; c++) {   // Bug!
        if (dp[c - w[i]] + v[i] > dp[c])
            dp[c] = dp[c - w[i]] + v[i];
    }
}`,
    },
    options: [
      '内层容量 `c` 写成了正序遍历！0/1 背包一维滚动数组必须**倒序 `for (c = cap; c >= w[i]; c--)`**|Inner loop iterates `c` forward! 1D 0/1 Knapsack MUST loop `c` backward (`cap` down to `w[i]`)',
      '外层循环应该倒序|Outer loop should be reversed',
      'dp 数组应该初始化为 -1|dp should initialize to -1',
      '应该写成 `dp[c + w[i]]`|Should index `c + w[i]`',
    ],
    answerIndex: 0,
    explanation: '正序遍历时，`dp[2]=5` 刚被当前物品更新完，紧接着 `c=4` 又读了新改过的 `dp[2]+5=10`，导致变成无限件的**完全背包**！倒序才能保证读到的永远是上一行旧状态！|Forward sweeps reuse updated values from the SAME item (Unbounded Knapsack); reverse sweeps ensure each item is used at most once!',
  },
  {
    id: 'knapsack-4',
    topic: 'knapsack',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '0/1 背包采用一维滚动数组优化后，时间复杂度与辅助空间复杂度分别是？|With 1D rolling-array optimization, what are the time and space complexities of 0/1 Knapsack?',
    options: [
      '时间 O(nW)，空间 O(W)|Time O(nW), Space O(W)',
      '时间 O(n log W)，空间 O(1)|Time O(n log W), Space O(1)',
      '时间 O(nW)，空间 O(nW)|Time O(nW), Space O(nW)',
      '时间 O(n + W)，空间 O(n)|Time O(n + W), Space O(n)',
    ],
    answerIndex: 0,
    explanation: '计算量仍是 n×W 次状态转移（O(nW)），但空间从二维 O(nW) 压缩为仅一维 O(W)！|Time stays O(nW), while space drops from O(nW) down to O(W).',
  },

  // ===================== LCS (4) =====================
  {
    id: 'lcs-1',
    topic: 'lcs',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: 'Git 比较同一份代码文件的旧版与新版，想找出最多有多少行内容“保持相对顺序未改动”，以便高亮增删行。核心算法是？|Git compares two versions of a file to find the maximum number of unchanged lines in relative order. Which algorithm powers this?',
    options: [
      '最长公共子序列（LCS）|Longest Common Subsequence (LCS)',
      '二分查找|Binary search',
      '堆排序|Heap sort',
      'Prim 最小生成树|Prim’s MST',
    ],
    answerIndex: 0,
    explanation: '把每一行代码看作一个“字符”，两份文件的 LCS 就是未改动的共同骨架，不在 LCS 里的行即为删除（旧版）或新增（新版）！|Treating each line as a symbol, LCS finds the unchanged skeleton while remaining lines become diff +/- edits.',
  },
  {
    id: 'lcs-2',
    topic: 'lcs',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '字符串 A = `"ABCBDAB"` 与 B = `"BDCAB"` 的最长公共子序列（LCS）长度是多少？|What is the LCS length of A = `"ABCBDAB"` and B = `"BDCAB"`?',
    options: ['2', '3', '4', '5'],
    answerIndex: 2,
    explanation: '例如 `"BCAB"` 或 `"BDAB"`（长度均为 4）同时按顺序出现在 A 和 B 中，且不存在长度为 5 的公共子序列（B 本身长 5，但 A 中不含 `"BDCAB"`）。|`"BCAB"` and `"BDAB"` both have length 4, and no length-5 common subsequence exists.',
  },
  {
    id: 'lcs-3',
    topic: 'lcs',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 Python LCS 代码对 `"ACE"` 和 `"ABCDE"` 返回了 `1` 而不是 `3`！同学不小心把它写成了另一个算法，错在哪一行？|This Python LCS returns `1` instead of `3` for `"ACE"` and `"ABCDE"`. What did the author accidentally implement?',
    code: {
      language: 'Python',
      snippet: `for i in range(1, n + 1):
    for j in range(1, m + 1):
        if a[i - 1] == b[j - 1]:
            dp[i][j] = dp[i - 1][j - 1] + 1
        else:
            dp[i][j] = 0     # Bug!`,
    },
    options: [
      '失配时直接清零成了“最长公共**子串**（必须连续）”！子序列失配必须写 `dp[i][j] = max(dp[i-1][j], dp[i][j-1])`|Resetting to 0 on mismatch computes Longest Common **Substring**! Subsequence needs `max(dp[i-1][j], dp[i][j-1])`',
      '相等时应该加 2 而不是加 1|Should add 2 on match',
      '循环应该从 0 开始|Loops should start at 0',
      '应该比较 `a[i] == b[j]`|Should compare `a[i] == b[j]`',
    ],
    answerIndex: 0,
    explanation: '子序列允许跳过不匹配的字符，因此失配时必须继承上方和左方的较优结果 `max(dp[i-1][j], dp[i][j-1])`，绝不能清零！|Subsequences allow skipping mismatched chars, so inherit `max(top, left)` instead of resetting to 0.',
  },
  {
    id: 'lcs-4',
    topic: 'lcs',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '在填满 LCS 的 `(n+1)×(m+1)` 二维表格后，从右下角 `dp[n][m]` 往回倒推还原出具体公共子序列字符串，这一步回溯需要多少时间？|After filling the `(n+1)×(m+1)` LCS table, how long does walking back from `dp[n][m]` to reconstruct the actual LCS string take?',
    options: ['O(1)', 'O(n + m)', 'O(nm)', 'O(2^(n+m))'],
    answerIndex: 1,
    explanation: '每回溯一步，要么 `i` 减 1，要么 `j` 减 1，要么同时减 1，最多走 `n + m` 步就回到左上角！因此路径还原只需线性 **O(n + m)**！|Each backtrack step decrements `i`, `j`, or both — reaching `(0,0)` in at most `n + m` steps = **O(n + m)**!',
  },

  // ===================== N-Queens (4) =====================
  {
    id: 'queens-1',
    topic: 'queens',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '学校排课表时，要给 10 门课安排时间槽，且满足多项“不能同教室、同老师不同时上课”的互斥约束，遇冲突立刻撤销重排。其底层思想与哪类算法一致？|Scheduling 10 classes under mutual-exclusion constraints, undoing conflicting choices immediately, mirrors which algorithm?',
    options: [
      '回溯与剪枝（如 N 皇后）|Backtracking & constraint pruning (like N-Queens)',
      '冒泡排序|Bubble sort',
      '二分查找|Binary search',
      '线性查找|Linear search',
    ],
    answerIndex: 0,
    explanation: '逐项做选择 + 提前用互斥约束剪枝 + 冲突即撤销回溯，正是 N 皇后所代表的约束满足回溯框架！|Step-by-step assignment with early constraint pruning and undo is the backtracking framework.',
  },
  {
    id: 'queens-2',
    topic: 'queens',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '在 N 皇后棋盘中，两个皇后分别放在 `(1, 3)` 和 `(4, 0)`，它们会不会互相攻击？|Do two queens at `(1, 3)` and `(4, 0)` attack each other on an N-Queens board?',
    options: [
      '会！它们在同一条副对角线上（r + c 均等于 4）|Yes! They lie on the same anti-diagonal (r + c = 4 for both)',
      '会！它们在同一条主对角线上|Yes! Same main diagonal',
      '不会，它们行列都不相同|No, different rows and columns',
      '只在 4×4 棋盘上攻击，8×8 上不攻击|Only on 4×4, not 8×8',
    ],
    answerIndex: 0,
    explanation: '`1 + 3 = 4` 且 `4 + 0 = 4`，`r + c` 相等意味着精准落在同一条 ↙ 副对角线上，必然互相攻击！|Both satisfy `r + c == 4`, placing them on the exact same anti-diagonal!',
  },
  {
    id: 'queens-3',
    topic: 'queens',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段 C 语言 N 皇后在找到第一条分支死路回溯后，再也找不到任何合法解了（结果总是 0）！漏了什么关键操作？|This C N-Queens always returns 0 after hitting the first dead end! What crucial step is missing?',
    code: {
      language: 'C',
      snippet: `void dfs(int r, int n) {
    if (r == n) { ans++; return; }
    for (int c = 0; c < n; c++) {
        if (col[c] || d1[r - c + n] || d2[r + c]) continue;
        col[c] = d1[r - c + n] = d2[r + c] = 1;
        dfs(r + 1, n);
        /* 缺少一行代码！ */
    }
}`,
    },
    options: [
      '递归返回后漏了撤销现场：`col[c] = d1[r - c + n] = d2[r + c] = 0;`！|Missing state undo after recursion: `col[c] = d1[r - c + n] = d2[r + c] = 0;`!',
      '循环应该写 `c <= n`|Loop should be `c <= n`',
      '应该在 `r == n - 1` 时就 `ans++`|Should increment at `r == n - 1`',
      'C 数组不能作为全局变量|C arrays cannot be global',
    ],
    answerIndex: 0,
    explanation: '没有把占用标记清回 `0`，第一次试错锁死的列和对角线就永远解不开，后面所有合法分支全被误杀！|Without clearing the flags back to 0 on backtrack, tried columns and diagonals remain permanently locked.',
  },
  {
    id: 'queens-4',
    topic: 'queens',
    kind: 'complexity',
    difficulty: 'easy',
    prompt: '为什么按“每行放 1 个皇后”+ 列/对角线标记数组来解 N 皇后，比在 N² 个格子里暴力选 N 个格子快了无数倍？|Why is row-by-row backtracking with O(1) column/diagonal arrays vastly faster than choosing N cells out of N²?',
    options: [
      '天然消除同行冲突且每步 O(1) 提前剪掉整棵冲突子树|Eliminates row conflicts by construction and prunes entire invalid subtrees in O(1)',
      '把时间复杂度降到了 O(n)|Reduces time to O(n)',
      '不需要使用递归|Eliminates recursion',
      '利用了二分查找|Uses binary search',
    ],
    answerIndex: 0,
    explanation: '按行推进直接把候选从 C(n², n) 砍到 n!，再叠加列与双对角线 O(1) 早剪枝，把 8 皇后从 44 亿压缩到几千步！|Row-by-row placement shrinks search from C(n², n) to ≤ n!, and O(1) diagonal pruning slashes it further.',
  },

  // ===================== Sudoku (4) =====================
  {
    id: 'sudoku-1',
    topic: 'sudoku',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '一款益智游戏关卡编辑器想自动验证“玩家设计的数独谜题有没有合法解”，且要迅速填出完整答案。最经典的方法是？|A puzzle editor wants to verify whether a user-designed Sudoku has a valid solution and fill it automatically. What is the classic approach?',
    options: [
      '带行/列/宫格约束检查的回溯搜索|Backtracking with row/column/box constraint checking',
      '快速排序|QuickSort',
      '广度优先搜索求最短路|BFS shortest path',
      'Kruskal 算法|Kruskal’s algorithm',
    ],
    answerIndex: 0,
    explanation: '数独是典型的约束满足问题（CSP），回溯配合行/列/宫格剪枝（及最少候选优先优化）可毫秒级求解！|Sudoku is a textbook Constraint Satisfaction Problem solved in milliseconds via backtracking + pruning.',
  },
  {
    id: 'sudoku-2',
    topic: 'sudoku',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '在 4×4 数独（含 4 个 2×2 小宫格）中，坐标为 `(r=2, c=3)` 的格子，它所属 2×2 小宫格的左上角起点坐标是？|On a 4×4 Sudoku (with 2×2 boxes), what is the top-left corner `(br, bc)` of the 2×2 box containing `(r=2, c=3)`?',
    options: ['(0, 0)', '(0, 2)', '(2, 0)', '(2, 2)'],
    answerIndex: 3,
    explanation: '小宫格起点公式：`br = (r // 2) * 2 = (2 // 2) * 2 = 2`，`bc = (c // 2) * 2 = (3 // 2) * 2 = 2` → `(2, 2)`（右下小宫格）！|`br = (2 // 2) * 2 = 2`, `bc = (3 // 2) * 2 = 2` → `(2, 2)`.',
  },
  {
    id: 'sudoku-3',
    topic: 'sudoku',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段 Python 数独求解器明明找到了正确解，但函数执行完打印 `board` 却发现所有空格又变回 `0` 了！为什么？|This Python Sudoku solver finds a valid solution yet leaves every blank cell as `0` when it returns! Why?',
    code: {
      language: 'Python',
      snippet: `for val in range(1, 5):
    if can_place(r, c, val):
        board[r][c] = val
        dfs(idx + 1)          # Bug: 没接返回值！
        board[r][c] = 0`,
    },
    options: [
      '没判断 `if dfs(idx + 1): return True`，导致哪怕找到解也被下一行 `board[r][c] = 0` 给擦空了！|Didn’t short-circuit on `if dfs(idx + 1): return True`, so the winning board got erased back to `0`!',
      'val 应该从 0 到 3|val should range 0..3',
      '不应该写 `board[r][c] = 0`|Should never clear `board[r][c]`',
      '应该先 `board[r][c] = 0` 再 `dfs`|Should clear before recursing',
    ],
    answerIndex: 0,
    explanation: '回溯“找一个解就停”的标准写法是 `if dfs(next): return True`，只有递归返回 `False`（此路不通）时才执行擦除恢复！|Only undo `board[r][c] = 0` when recursion fails (`false`); return `true` immediately upon success!',
  },
  {
    id: 'sudoku-4',
    topic: 'sudoku',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '解复杂 9×9 数独时，如果每次不按从左到右顺序，而是优先挑选**当前合法候选数最少的空格**（MRV 启发式），主要效果是？|When solving hard 9×9 Sudoku, picking the empty cell with the FEWEST legal candidates first (MRV heuristic) achieves what?',
    options: [
      '让搜索树在浅层就以极小分支因子展开或尽早发现冲突，搜索步数锐减几个数量级|Shrinks branching near the root and exposes contradictions early, slashing search steps dramatically',
      '保证不需要任何回溯|Guarantees zero backtracking',
      '把空间复杂度变成 O(1)|Reduces space to O(1)',
      '会漏掉某些合法解|Misses valid solutions',
    ],
    answerIndex: 0,
    explanation: '如果某空格只剩 1 个候选数，填它完全零分叉；如果剩 0 个候选数，立刻剪枝回溯！MRV 不改变解的完备性，却极大提速。|Picking 0- or 1-candidate cells first prunes dead ends immediately without losing completeness.',
  },

  // ===================== Maze Backtracking (4) =====================
  {
    id: 'maze-1',
    topic: 'maze',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '扫地机器人要在未知房间里沿通道深度探路直到找到充电桩（只要求**尽快找到一条可行路线**，不要求最短），碰到死胡同就退回上一个路口。最直接的算法是？|A robot explores corridors until it finds a charger (any feasible path, not necessarily shortest), backing out of dead ends. What fits directly?',
    options: [
      '迷宫回溯（DFS + 死路标记）|Maze backtracking (DFS + visited dead-end marking)',
      '归并排序|Merge sort',
      'Floyd–Warshall',
      '二分查找|Binary search',
    ],
    answerIndex: 0,
    explanation: '迷宫回溯顺着一条通道深探，撞死胡同标记已访并退回路径栈，实现简洁直观。|Maze backtracking probes deep along corridors, pops dead ends off the path, and marks them visited.',
  },
  {
    id: 'maze-2',
    topic: 'maze',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '迷宫回溯按“上、右、下、左”顺序探路。当前站在 `(1, 1)`，上方 `(0, 1)` 是墙，右方 `(1, 2)` 是已经走过的格子，下方 `(2, 1)` 和左方 `(1, 0)` 都是未访问空地。下一步会迈进哪一格？|Probing Up, Right, Down, Left from `(1,1)`: Up is wall, Right is visited, Down `(2,1)` and Left `(1,0)` are open. Where does it step next?',
    options: ['(0, 1)', '(1, 2)', '(2, 1)', '(1, 0)'],
    answerIndex: 2,
    explanation: '按顺序检查：上（墙，跳过）→ 右（已访，跳过）→ 下 `(2, 1)`（合法空地，立刻迈入）！|Up blocked, Right visited → Down `(2, 1)` is checked before Left and entered immediately.',
  },
  {
    id: 'maze-3',
    topic: 'maze',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段 C 迷宫回溯只想**找任意一条出路**，但在一个 20×20 的空旷无解迷宫里竟然跑了半小时还没停！删掉哪一行就能瞬间变成 0.1 毫秒？|This C maze solver only needs ONE path, yet hangs forever on a 20×20 unsolvable open grid! Deleting which line makes it finish in 0.1 ms?',
    code: {
      language: 'C',
      snippet: `vis[r][c] = 1;
path[len++] = cell;
for (int k = 0; k < 4; k++)
    if (dfs(r + DR[k], c + DC[k])) return true;
len--;
vis[r][c] = 0;   // Line X: 罪魁祸首！
return false;`,
    },
    options: [
      '删掉 Line X (`vis[r][c] = 0`)！找单条路时，已证实走不通的死路格绝不需要再踩第二次，否则会指数级重走所有排列|Delete Line X (`vis[r][c] = 0`)! For finding ONE exit, proven dead ends stay visited — resetting causes exponential re-exploration',
      '删掉 `len--`|Delete `len--`',
      '删掉 `vis[r][c] = 1`|Delete `vis[r][c] = 1`',
      '把 4 个方向改成 2 个方向|Use only 2 directions',
    ],
    answerIndex: 0,
    explanation: '只找一条可行路时，若从格子 X 出发四面八方都到不了终点，不管以后从哪条路再绕回 X，依然到不了终点！保留 `vis[r][c] = 1` 保证每格最多进 1 次（O(RC)）！|Keeping `vis[r][c] = 1` guarantees every cell is explored at most once (O(RC)); only reset `vis` when counting ALL paths.',
  },
  {
    id: 'maze-4',
    topic: 'maze',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '在一张 R 行 C 列的迷宫里，分别用“保留死路标记的迷宫回溯”和“BFS”寻找从 S 到 G 的路径，以下对比哪项正确？|Comparing Maze Backtracking (keeping dead-end marks) vs BFS on an R×C maze, which comparison is accurate?',
    options: [
      '两者最坏时间都是 O(RC)，但 BFS 保证步数最少，回溯只保证找到一条可行路径|Both take O(RC) worst-case time, but BFS guarantees fewest steps while backtracking finds any feasible path',
      '回溯保证步数最少，BFS 不保证|Backtracking guarantees shortest path, BFS doesn’t',
      '回溯时间是 O(1)，BFS 是 O(RC)|Backtracking is O(1), BFS is O(RC)',
      'BFS 无法处理带环迷宫|BFS cannot handle cycles in mazes',
    ],
    answerIndex: 0,
    explanation: '保留死路标记后，回溯和 BFS 都最多访问每个格子 1 次（O(RC)），核心区别在于 BFS 按层扩散必得最短步数，回溯先扎到底只保证可行！|Both visit each cell at most once in O(RC), but only BFS guarantees minimum hops.',
  },
]
