import type { LessonDeepDive } from './types'

export const dynamicLessons: Record<'fib' | 'knapsack' | 'lcs', LessonDeepDive> = {
  fib: {
    metaphor: {
      title: '别一遍遍重算昨天做过的题：拿张草稿纸记下答案直接抄！|Stop Redoing Yesterday’s Homework: Jot Down Answers and Reuse Them!',
      story:
        '如果你用朴素递归算 `fib(40)`，计算机要傻算 **3 亿次**——因为 `fib(5)` 被反反复复重新算了上千万遍！**动态规划（DP）**的第一课就是治这个“健忘症”：把算过的 `dp[0], dp[1], dp[2]...` 记在草稿纸上，算 `fib(40)` 直接查前两格相加，**只要 40 次加法**，从几秒钟瞬间提速到纳秒级！|Naive recursion computes `fib(40)` in 300 million calls because it keeps forgetting `fib(5)`. Dynamic Programming cures amnesia: write each result down once and reuse it, turning 300 million calls into just 40 additions!',
    },
    intuition: [
      '斐波那契是理解 DP 最完美的敲门砖：它同时展现了 DP 的两大前提——**最优子结构 / 递推关系**（`f(n) = f(n-1) + f(n-2)`）与**重叠子问题**（算 `f(5)` 和 `f(4)` 都要用到 `f(3)`）。|Fibonacci showcases both DP hallmarks: a recurrence (`f(n) = f(n-1) + f(n-2)`) and overlapping subproblems.',
      '进阶一步看**空间优化（滚动变量）**：算 `f(i)` 时其实只盯着前两个数 `a` 和 `b`，更早的 `f(0)..f(i-3)` 再也用不到了！所以根本不需要 O(n) 数组，只用 **2 个变量**就能做到 **O(1) 空间**！|Notice you only ever look at the last two numbers—drop the array and roll just two variables for **O(1)** space!',
      '现实中“爬楼梯（每次 1 或 2 阶）”“铺 2×n 多米诺骨牌”换了马甲，本质全都是斐波那契数列！|Staircase climbing (1 or 2 steps) and 2×n domino tiling are Fibonacci in disguise.',
    ],
    walkthrough: {
      input: '计算 fib(6)（约定 f(0)=0, f(1)=1）|Compute fib(6) with f(0)=0, f(1)=1',
      steps: [
        { label: '起始状态|Base State', detail: 'a = f(0) = 0, b = f(1) = 1。|a = 0, b = 1.' },
        { label: '推进 i=2, 3, 4|Step i=2..4', detail: 'f(2)=1, f(3)=2, f(4)=3，每次仅一次加法。|f(2)=1, f(3)=2, f(4)=3 — one addition per step.' },
        { label: '推进 i=5, 6|Step i=5..6', detail: 'f(5)=5, f(6)=8，仅 5 步直接出答案！|f(5)=5, f(6)=8 in just 5 additions!' },
      ],
    },
    invariant: '第 `i` 轮循环开始前，`a` 保存 `f(i-2)`、`b` 保存 `f(i-1)`，两者相加以 O(1) 推进到 `f(i)`。|Before iteration `i`, `a = f(i-2)` and `b = f(i-1)`, advancing directly to `f(i)`.',
    pitfalls: [
      {
        wrong: '直接写朴素递归 `return fib(n-1) + fib(n-2)` 去跑 `n = 45`|Using bare recursion for `n = 45`',
        fix: '朴素递归时间复杂度是指数级 **O(2ⁿ)**！必须改用自底向上循环 DP 或带 `@lru_cache` 的记忆化搜索。|Bare recursion is exponential O(2ⁿ); always use bottom-up DP or memoization.',
      },
      {
        wrong: '在 C 语言里用 32 位 `int` 算 `fib(50)`|Using 32-bit `int` for `fib(50)` in C',
        fix: '`fib(47)` 就超过了 32 位有符号 `int` 上限（21 亿）！超过 46 务必改用 `long long`（可算到 `fib(92)`）。|`fib(47)` overflows 32-bit `int`! Use `long long` in C (safe up to `fib(92)`).',
      },
      {
        wrong: '滚动更新时写成 `a = b; b = a + b;` 覆盖掉了旧 `a`|Writing `a = b; b = a + b;` which overwrites old `a` before adding',
        fix: '在 C 中必须先算 `long long c = a + b; a = b; b = c;`（Python 可优雅地写 `a, b = b, a + b`）。|Store `c = a + b` first in C, or use tuple swap `a, b = b, a + b` in Python.',
      },
    ],
    complexityNote:
      '自底向上 DP 时间 **O(n)**；开表写法空间 **O(n)**，滚动两变量优化后空间降至 **O(1)**（远胜朴素递归的 O(2ⁿ)）。|Bottom-up DP takes **O(n)** time and **O(1)** space with rolling variables (vs O(2ⁿ) naive recursion).',
    referenceCode: {
      Python: `def fib(n: int) -> int:
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b
    return b`,
      C: `#include <stdio.h>

long long fib(int n) {
    if (n <= 1) return n;
    long long a = 0, b = 1;
    for (int i = 2; i <= n; i++) {
        long long c = a + b;
        a = b;
        b = c;
    }
    return b;
}`,
      'C++': `long long fib(int n) {
    if (n <= 1) return n;
    long long a = 0, b = 1;
    for (int i = 2; i <= n; i++) {
        long long c = a + b;
        a = b; b = c;
    }
    return b;
}`,
      JavaScript: `function fib(n) {
  if (n <= 1) return n;
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
  return b;
}`,
    },
  },

  knapsack: {
    metaphor: {
      title: '给登机箱挑装备：每件宝贝只有“带”或“不带”两种命运（0 或 1）|Packing a Carry-On Bag: Every Item Is Either Left Behind (0) or Packed (1)',
      story:
        '你的登机箱最多承重 6 kg，桌上摆着 3 件宝贝（各只有 1 件，不能劈开）。怎么装最值钱？别用“优先拿最贵的”贪心（很容易吃大亏！）。动态规划让你逐件面对每个宝贝，只做一次最理性的二选一：**不拿它（抄上一行同样重量的最优解 `dp[i-1][w]`），还是腾出它的重量装下它（`dp[i-1][w - wi] + vi`）？谁大选谁！**|Your carry-on holds 6 kg and each treasure is unique (0 or 1). Greedy by value or ratio fails! DP considers items one by one with a single binary choice: **skip it (`dp[i-1][w]`)** or **make room and pack it (`dp[i-1][w-wi] + vi`)**—take whichever pays more!',
    },
    intuition: [
      '定义状态是 DP 成功的一半：**`dp[i][w]` = 只考虑前 `i` 件物品、背包容量上限为 `w` 时能装出的最大总价值**。表填完后，右下角 `dp[n][W]` 就是最终答案！|Define `dp[i][w]` = max value using the first `i` items within capacity `w`; the answer lands at `dp[n][W]`.',
      '为什么贪心（按性价比 `v/w` 排序）在 0/1 背包里是错的？举个反例：容量 6，A(重4, 价6, 性价比1.5) 与 B(重3, 价4, 性价比1.33)、C(重3, 价4)。贪心拿了 A 就塞不下 B 和 C，总价仅 6；而拿 B+C 刚好 6kg，总价 **8**！|Greedy fails on 0/1 Knapsack: capacity 6 with A(w=4,v=6) and B,C(w=3,v=4) — greedy picks A (value 6), while B+C scores **8**!',
      '超级经典的空间压缩神技：**把二维表压成一维 `dp[w]` 时，内层容量 `w` 必须从大到小**倒序遍历**！这样读取 `dp[w - wi]` 时读到的才保证是“上一行（还没放过当前物品）”的值，防止同一件物品被放进包里两次！|When compressing to 1D `dp[w]`, iterate `w` **downward from `W` to `wi`** so `dp[w - wi]` still reflects the previous row—otherwise an item gets picked multiple times!',
    ],
    walkthrough: {
      input: '容量 W=6，物品：(w=2,v=3), (w=3,v=4), (w=4,v=6)|Capacity W=6, items: (2,3), (3,4), (4,6)',
      steps: [
        { label: '处理物品 1 (2,3)|Item 1 (2,3)', detail: 'dp = [0, 0, 3, 3, 3, 3, 3]（容量 ≥2 均可装入）。|dp = [0, 0, 3, 3, 3, 3, 3].' },
        { label: '处理物品 2 (3,4)|Item 2 (3,4)', detail: '倒序更新：w=5 时 max(3, dp[2]+4=7)=7 → dp = [0, 0, 3, 4, 4, 7, 7]。|Reverse sweep: at w=5, max(3, dp[2]+4)=7 → dp = [0, 0, 3, 4, 4, 7, 7].' },
        { label: '处理物品 3 (4,6)|Item 3 (4,6)', detail: '倒序更新：w=6 时 max(7, dp[2]+6=9)=9 → 最优总价值 9（选物品 1+3）！|Reverse sweep: at w=6, max(7, dp[2]+6)=9 → optimal value 9!' },
      ],
    },
    invariant: '处理完前 `i` 件物品后，对每个容量 `w ∈ [0..W]`，`dp[w]` 精确等于前 `i` 件物品在限重 `w` 下的全局最大价值。|After item `i`, every `dp[w]` holds the exact optimal value for the first `i` items under weight limit `w`.',
    pitfalls: [
      {
        wrong: '一维空间优化时，把内层 `w` 写成**正序** `for (w = wi; w <= W; w++)`|Iterating `w` forward in 1D 0/1 Knapsack',
        fix: '正序遍历会导致刚放入物品 `i` 的新值立刻被后面的 `w` 再次累加——那就变成**完全背包**（物品无限件）了！0/1 背包一维必**倒序**！|Forward loops allow picking the same item repeatedly (Unbounded Knapsack)! 0/1 Knapsack MUST loop `w` backward.',
      },
      {
        wrong: '试图用“按单位重量价值排序”的贪心法做 0/1 背包|Using greedy value-per-weight ratio on 0/1 Knapsack',
        fix: '性价比贪心只适用于可以切碎装的**分数背包**；0/1 背包不可分割，必须用 DP。|Ratio greedy only works for Fractional Knapsack; 0/1 Knapsack requires DP.',
      },
      {
        wrong: '二维写法中当 `w < wi` 时忘了拷贝上一行 `dp[i][w] = dp[i-1][w]`|Forgetting to copy `dp[i-1][w]` when `w < wi` in 2D DP',
        fix: '放不下当前物品不代表背包价值变 0，而是要原封不动继承不放它时的最优值！|When an item doesn’t fit, copy `dp[i-1][w]` instead of leaving 0.',
      },
    ],
    complexityNote:
      '外层遍历 `n` 件物品、内层遍历容量 `0..W`，时间复杂度 **O(nW)**（伪多项式时间）；二维表空间 **O(nW)**，一维倒序滚动数组降至 **O(W)**。|Time **O(nW)** (pseudo-polynomial); space **O(nW)** in 2D or **O(W)** with 1D reverse sweep.',
    referenceCode: {
      Python: `def knapsack_01(weights, values, capacity):
    dp = [0] * (capacity + 1)
    for w_i, v_i in zip(weights, values):
        # 关键：0/1 背包一维必须倒序遍历容量
        for c in range(capacity, w_i - 1, -1):
            dp[c] = max(dp[c], dp[c - w_i] + v_i)
    return dp[capacity]`,
      C: `#include <stdlib.h>

int knapsack_01(const int w[], const int v[], int n, int cap) {
    int *dp = (int *)calloc((size_t)(cap + 1), sizeof(int));
    if (!dp) return 0;

    for (int i = 0; i < n; i++) {
        /* 关键：倒序遍历保证每件物品最多选 1 次 */
        for (int c = cap; c >= w[i]; c--) {
            int take = dp[c - w[i]] + v[i];
            if (take > dp[c]) dp[c] = take;
        }
    }
    int ans = dp[cap];
    free(dp);
    return ans;
}`,
      'C++': `#include <algorithm>
#include <vector>
using namespace std;

int knapsack01(const vector<int>& w, const vector<int>& v, int cap) {
    vector<int> dp(cap + 1, 0);
    for (int i = 0; i < (int)w.size(); i++)
        for (int c = cap; c >= w[i]; c--)
            dp[c] = max(dp[c], dp[c - w[i]] + v[i]);
    return dp[cap];
}`,
      JavaScript: `function knapsack01(w, v, cap) {
  const dp = Array(cap + 1).fill(0);
  for (let i = 0; i < w.length; i++) {
    for (let c = cap; c >= w[i]; c--) {
      dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
    }
  }
  return dp[cap];
}`,
    },
  },

  lcs: {
    metaphor: {
      title: '给两份改过的论文找“没变动的共同骨架”：Git Diff 的幕后英雄|Finding the Shared Backbone Between Two Drafts: The Engine Behind Git Diff',
      story:
        '你把论文改成了第二版，删了几句又插了几句。Git 怎么瞬间标出哪些行是“保留未动”的？靠的就是 **LCS（最长公共子序列）**！注意“子序列”**不需要连续**，只要相对前后顺序不变就行。面对两串末尾字符，逻辑极其优雅：**末尾一样就双双配对 +1（看左上角）；末尾不一样就各让一步试一试（看上方和左方谁更大）！**|How does `git diff` highlight unchanged lines between two versions? **LCS (Longest Common Subsequence)**! Subsequences need not be contiguous—only in the same relative order. Compare the last characters: if they match, add 1 to the diagonal; if they differ, take the max of dropping either character!',
    },
    intuition: [
      '定义状态：**`dp[i][j]` = 字符串 A 前 `i` 个字符与字符串 B 前 `j` 个字符的 LCS 长度**。刻意多留第 0 行和第 0 列全填 `0`（代表空串），这样递推时永远不会碰到 `-1` 越界！|Define `dp[i][j]` for prefixes `A[0..i-1]` and `B[0..j-1]`, padding row 0 and col 0 with 0s so indices never underflow.',
      '转移方程只有两行：① 如果 `A[i-1] == B[j-1]`，两个末尾牵手成功：`dp[i][j] = dp[i-1][j-1] + 1`；② 否则至少有一个末尾没用上：`dp[i][j] = max(dp[i-1][j], dp[i][j-1])`。|Two-line recurrence: match → `dp[i-1][j-1] + 1`; mismatch → `max(dp[i-1][j], dp[i][j-1])`.',
      '不仅能算出长度，从右下角 `dp[n][m]` 倒着往左上角回溯（相等就斜跳并记录字符，否则往更大的一侧走），就能把真正的公共子序列字符串完整拼出来！|Walk backward from `dp[n][m]` to reconstruct the actual common subsequence string.',
    ],
    walkthrough: {
      input: 'A = "ABCD", B = "ACBD"|A = "ABCD", B = "ACBD"',
      steps: [
        { label: '匹配 A|Match A', detail: 'A[0]==B[0]=="A"，dp[1][1] = dp[0][0]+1 = 1。|A matches A → dp[1][1] = 1.' },
        { label: '错位遇 C 与 B|Cross C & B', detail: '"AB" 与 "AC" 末位不等，取 max(上, 左)=1；"AB" 与 "ACB" 匹配 B 得 dp[2][3]=2。|dp[2][2]=1; matching B gives dp[2][3]=2.' },
        { label: '收官匹配 D|Finish with D', detail: '"ABCD" 与 "ACBD" 末位 D 相等，dp[4][4] = dp[3][3]+1 = 3（如 "ABD" 或 "ACD"）！|Final D matches → dp[4][4] = 3 ("ABD" or "ACD")!' },
      ],
    },
    invariant: '填完格子 `(i, j)` 后，`dp[i][j]` 严格等于 `A[0..i-1]` 与 `B[0..j-1]` 的最长公共子序列长度。|Cell `(i, j)` holds the exact LCS length of prefixes `A[0..i-1]` and `B[0..j-1]`.',
    pitfalls: [
      {
        wrong: '混淆**最长公共子序列（LCS）**与**最长公共子串（LCSubstring）**|Confusing Longest Common Subsequence with Longest Common Substring',
        fix: '子序列**可以隔着删字符**（失配时取 `max(上, 左)`）；子串要求**必须连续**（失配时直接清零 `dp[i][j] = 0`）！|Subsequences allow gaps (`max(top, left)` on mismatch); contiguous substrings reset to `0` on mismatch!',
      },
      {
        wrong: '忘了 `dp` 表是 1-based（大小 `(n+1)×(m+1)`），字符串却是 0-based，把比较写成 `A[i] == B[j]`|Comparing `A[i] == B[j]` instead of `A[i-1] == B[j-1]`',
        fix: '填第 `i` 行第 `j` 列时对应的是字符 `A[i - 1]` 和 `B[j - 1]`，写错会漏看第 0 个字符并越界读末位！|Always compare `A[i - 1]` and `B[j - 1]` when filling 1-indexed `dp[i][j]`.',
      },
      {
        wrong: '一维压缩时直接覆写 `dp[j]` 导致下一列读不到原本的左上角 `dp[i-1][j-1]`|Overwriting `dp[j]` in 1D compression without saving the old diagonal `prev_diag`',
        fix: '若做 O(min(n,m)) 空间压缩，必须用临时变量 `prev_diag` 保存修改前的左上角旧值！|Save `prev_diag` before updating `dp[j]` when compressing to 1D.',
      },
    ],
    complexityNote:
      '填满 `(n+1)×(m+1)` 表格，每格 O(1) 转移，时间复杂度 **O(nm)**；标准二维表空间 **O(nm)**（只求长度时可压缩至 **O(min(n, m))**）。|Time **O(nm)**; space **O(nm)** (or **O(min(n, m))** if only length is needed).',
    referenceCode: {
      Python: `def lcs_length(a: str, b: str) -> int:
    n, m = len(a), len(b)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[n][m]`,
      C: `#include <string.h>
#define MAXL 205

int lcs_length(const char *a, const char *b) {
    int n = (int)strlen(a), m = (int)strlen(b);
    static int dp[MAXL][MAXL];
    for (int i = 0; i <= n; i++) dp[i][0] = 0;
    for (int j = 0; j <= m; j++) dp[0][j] = 0;

    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            if (a[i - 1] == b[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1] + 1;
            } else {
                int top = dp[i - 1][j], left = dp[i][j - 1];
                dp[i][j] = (top > left) ? top : left;
            }
        }
    }
    return dp[n][m];
}`,
      'C++': `#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int lcsLength(const string& a, const string& b) {
    int n = a.size(), m = b.size();
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++)
            dp[i][j] = (a[i-1] == b[j-1]) ? dp[i-1][j-1] + 1 : max(dp[i-1][j], dp[i][j-1]);
    return dp[n][m];
}`,
      JavaScript: `function lcsLength(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1] + 1
        : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[n][m];
}`,
    },
  },
}
