import type { LessonDeepDive } from './types'

export const backtrackLessons: Record<'queens' | 'sudoku' | 'maze', LessonDeepDive> = {
  queens: {
    metaphor: {
      title: '逐行排座位，发现冲突就“撤回重排”：剪枝让亿级搜索秒出解|Seating Rivals Row by Row: Prune Early and Backtrack on Conflict',
      story:
        '把 N 个“互看一眼就打架”的皇后安排进 N×N 棋盘（同行、同列、同对角线都不行）。如果暴力枚举全棋盘，8 皇后要试 44 亿种放法！回溯算法采用**“按行推进 + 实时剪枝”**：每行只放 1 个皇后，只要这一列或两条斜线上已经有人，直接跳过不往下试；如果某一行彻底没地方下脚，立刻**撤销上一行的选择（回溯）**换一列！搜索量暴降到几千步！|Placing 8 non-attacking queens by brute force tries 4.4 billion boards. Backtracking places one queen per row, skips attacked columns/diagonals immediately (pruning), and undoes the previous row whenever a dead end hits—cutting work to a few thousand checks!',
    },
    intuition: [
      '回溯算法的万能三步模板，背下来通吃所有组合/排列/棋盘题：① **做选择**（放皇后、锁住列和两条斜线）→ ② **递归进下一行** `dfs(row + 1)` → ③ **撤销选择**（拿走皇后、解锁列和两条斜线，完美恢复现场）。|The universal 3-step backtracking template: **Make choice** → **Recurse `row + 1`** → **Undo choice** (restore state cleanly).',
      '超级好用的 O(1) 斜线判重公式：同一条**主对角线（↘）**上所有格子满足 **`r - c` 是同一个常数**（加偏移 `n` 防负数下标）；同一条**副对角线（↙）**上所有格子满足 **`r + c` 是同一个常数**！用三个布尔数组即可 O(1) 秒判冲突！|O(1) diagonal trick: all cells on a main diagonal share constant `r - c` (shift by `+ n` for array indexing), and anti-diagonals share `r + c`!',
      '剪枝越早，效率越恐怖：只要第 2 行发现冲突，就把后面第 3~N 行整整一大棵指数级子树全部一刀剪掉。|The earlier you prune, the larger the exponential subtree you eliminate.',
    ],
    walkthrough: {
      input: '4 皇后问题（4×4 棋盘）|4-Queens puzzle on a 4×4 board',
      steps: [
        { label: '尝试 (0,0)|Try (0,0)', detail: '第 0 行放 (0,0)，第 1 行只能放 (1,2) 或 (1,3)；无论选哪个，第 2 行都会被全部锁死！|Putting Q at (0,0) forces row 2 into a dead end!' },
        { label: '撤销回溯|Backtrack', detail: '退回第 0 行，撤销 (0,0)，改试第 1 列 (0,1)。|Undo (0,0) and try (0,1).' },
        { label: '顺畅落子|Find Solution', detail: '依次安全放 (0,1) → (1,3) → (2,0) → (3,2)，4 行放满，找到完整合法解！|Safely place (0,1) → (1,3) → (2,0) → (3,2) — valid solution!' },
      ],
    },
    invariant: '进入 `dfs(row)` 时，前 `row` 行已经各安全放置了 1 个皇后，且三个占用数组与棋盘状态严格同步。|On entering `dfs(row)`, rows `0..row-1` hold mutually non-attacking queens accurately reflected in the column and diagonal flags.',
    pitfalls: [
      {
        wrong: '递归返回后忘了**撤销标记**（解锁列和对角线）|Forgetting to clear column/diagonal flags after the recursive call returns',
        fix: '回溯的灵魂就是“怎么锁的就怎么解”！漏掉一条解锁语句，后面的分支就会被永久误封。|Every state mutation before recursion MUST have a matching undo immediately after recursion.',
      },
      {
        wrong: '在 C 语言直接用 `diag1[r - c]` 导致负数下标越界|Indexing `diag1[r - c]` directly in C where `r - c` can be negative',
        fix: '`r - c` 范围是 `-(n-1) .. +(n-1)`，务必加上偏移量 `n` 写成 `diag1[r - c + n]`！|Shift by `+ n`: use `diag1[r - c + n]` to keep array indices non-negative.',
      },
      {
        wrong: '记录解时直接把可变数组 `board` 引用 `push` 进结果列表|Pushing a mutable board reference into `solutions` without copying',
        fix: '回溯后续会清空 `board`，导致最后结果列表里全变成空棋盘！保存答案必须做一次拷贝（如 `board[:]`）。|Always clone/snapshot the board when saving a solution.',
      },
    ],
    complexityNote:
      '每行可选列数递减且受斜线大幅剪枝，最坏上界 **O(n!)**（实际访问远小于 `n!`）；递归栈与占用标记数组空间 **O(n)**。|Worst-case upper bound **O(n!)** (heavily pruned in practice); auxiliary space **O(n)**.',
    referenceCode: {
      Python: `def solve_n_queens(n: int) -> int:
    cols = [False] * n
    diag1 = [False] * (2 * n)  # r - c + n
    diag2 = [False] * (2 * n)  # r + c
    count = 0

    def dfs(r: int):
        nonlocal count
        if r == n:
            count += 1
            return
        for c in range(n):
            if cols[c] or diag1[r - c + n] or diag2[r + c]:
                continue
            cols[c] = diag1[r - c + n] = diag2[r + c] = True
            dfs(r + 1)
            cols[c] = diag1[r - c + n] = diag2[r + c] = False  # 撤销现场

    dfs(0)
    return count`,
      C: `#include <stdio.h>

static int cols[20], diag1[40], diag2[40], solutions = 0;

static void dfs_queens(int r, int n) {
    if (r == n) { solutions++; return; }
    for (int c = 0; c < n; c++) {
        int d1 = r - c + n, d2 = r + c;
        if (cols[c] || diag1[d1] || diag2[d2]) continue;
        cols[c] = diag1[d1] = diag2[d2] = 1;
        dfs_queens(r + 1, n);
        cols[c] = diag1[d1] = diag2[d2] = 0; /* 撤销选择 */
    }
}

int solve_n_queens(int n) {
    solutions = 0;
    for (int i = 0; i < 2 * n; i++) diag1[i] = diag2[i] = 0;
    for (int i = 0; i < n; i++) cols[i] = 0;
    dfs_queens(0, n);
    return solutions;
}`,
      'C++': `#include <vector>
using namespace std;

int solveNQueens(int n) {
    vector<int> col(n), d1(2 * n), d2(2 * n);
    int ans = 0;
    auto dfs = [&](auto&& self, int r) -> void {
        if (r == n) { ans++; return; }
        for (int c = 0; c < n; c++) {
            if (col[c] || d1[r - c + n] || d2[r + c]) continue;
            col[c] = d1[r - c + n] = d2[r + c] = 1;
            self(self, r + 1);
            col[c] = d1[r - c + n] = d2[r + c] = 0;
        }
    };
    dfs(dfs, 0);
    return ans;
}`,
      JavaScript: `function solveNQueens(n) {
  const col = Array(n).fill(false), d1 = Array(2 * n).fill(false), d2 = Array(2 * n).fill(false);
  let ans = 0;
  function dfs(r) {
    if (r === n) { ans++; return; }
    for (let c = 0; c < n; c++) {
      if (col[c] || d1[r - c + n] || d2[r + c]) continue;
      col[c] = d1[r - c + n] = d2[r + c] = true;
      dfs(r + 1);
      col[c] = d1[r - c + n] = d2[r + c] = false;
    }
  }
  dfs(0);
  return ans;
}`,
    },
  },

  sudoku: {
    metaphor: {
      title: '用铅笔和橡皮擦做数独：填不下去就擦掉重填，绝不死磕|Solving Sudoku with Pencil & Eraser: Erase and Retry Whenever Stuck',
      story:
        '玩数独时你拿着一支带橡皮的铅笔：碰到空格，先看看这一行、这一列、这个小宫格里还缺哪几个数，用铅笔轻填一个试着往下推；如果推到后面发现某个格子“1 到 4 竟然全冲突”，说明之前某一步猜错了，立刻掏出橡皮擦掉刚填的数字，换下一个候选数继续！这就是回溯算法解**约束满足问题（CSP）**的教科书范本。|Imagine solving Sudoku with a pencil and eraser: pick an empty cell, pencil in a digit allowed by its row, column, and box, and keep going. Hit a contradiction? Erase back to the last branch and try the next candidate!',
    },
    intuition: [
      '数独和 N 皇后的思想一脉相承：每次挑一个空格，枚举 `1..N` 中同时不违反**行、列、小宫格**三大约束的数字填入，递归解下一个空格；只要底层返回 `true`（全盘填满），就一路直接凯旋退出，不要擦掉正确答案！|Just like N-Queens, check row/column/box constraints before placing a digit; when recursion returns `true`, propagate success immediately without undoing the winning board!',
      '定位小宫格的经典公式：对于 4×4 数独（2×2 小宫），左上角起点是 `(r/2)*2, (c/2)*2`；对于标准 9×9 数独（3×3 小宫），宫格编号是 `(r/3)*3 + (c/3)`！|Box indexing formula: `(r / box) * box` for 2D start, or `(r / 3) * 3 + (c / 3)` on a 9×9 board.',
      '进阶提速绝招（MRV 启发式）：每次优先填**候选数字最少**的那个空格，能把搜索树瞬间砍掉 99%！|Pro optimization (MRV heuristic): always pick the empty cell with the **fewest legal candidates** next to slash the search tree dramatically.',
    ],
    walkthrough: {
      input: '4×4 数独局部：第 0 行已有 [1, _, _, 4]，第 1 列已有 2|4×4 Sudoku: row 0 has [1, _, _, 4], col 1 already has 2',
      steps: [
        { label: '筛选候选|Filter Candidates', detail: '(0,1) 所在行已有 1、4，所在列已有 2 → 只剩唯一候选 3！|Row has 1,4 and col has 2 → only 3 is legal at (0,1)!' },
        { label: '推进下一格|Advance', detail: '填入 3 后递归处理 (0,2)，若后续无解再回来把 (0,1) 擦回 0。|Place 3 and recurse on (0,2); erase back to 0 only if downstream fails.' },
        { label: '全盘落成|Solved', detail: '所有空格填完无冲突，逐层返回 true 锁定最终棋盘！|No empty cells left → bubble `true` up to keep the solved board!' },
      ],
    },
    invariant: '在回溯树的每一个节点上，棋盘中所有已填非零数字在行、列与宫格内均完全无冲突。|At every node of the search tree, all non-zero digits currently on the board obey row, column, and box rules.',
    pitfalls: [
      {
        wrong: '找到唯一解返回 `true` 后，仍然执行了撤销语句把解擦空了|Erasing the cell even after the recursive call returned `true`',
        fix: '必须写 `if (solve(...)) return true;` 立即短路返回，**只有返回 `false` 失败时才执行 `board[r][c] = 0;`**！|Short-circuit on `if (solve(...)) return true;`; only clear `board[r][c] = 0` when recursion returns `false`.',
      },
      {
        wrong: '把题目原本给出的初始线索格也误覆盖或擦除了|Overwriting fixed clue cells from the original puzzle',
        fix: '只对初始值为 `0` 的空格做枚举尝试，遇到非零线索格直接跳过进下一格！|Skip any cell that already holds a non-zero initial clue.',
      },
      {
        wrong: '检查宫格时只检查了行和列，漏掉了同宫格斜角位置的重复数字|Checking row and column only, forgetting the sub-box',
        fix: '同宫格的斜角位置既不同行也不同列，必须单独遍历 `box × box` 小宫格校验！|Always scan the entire sub-box in addition to the row and column.',
      },
    ],
    complexityNote:
      '设空格数为 `k`，单格最多 `N` 种尝试，最坏理论上界 **O(Nᵏ)**（但三大约束强力剪枝下，4×4 和普通 9×9 数独几乎瞬间求解）；递归栈深度最多为 `k`，空间 **O(k)**。|Theoretical worst case **O(Nᵏ)** for `k` blanks (massively pruned in practice); stack space **O(k)**.',
    referenceCode: {
      Python: `def solve_sudoku_4x4(board):
    def can_place(r, c, val):
        for i in range(4):
            if board[r][i] == val or board[i][c] == val:
                return False
        br, bc = (r // 2) * 2, (c // 2) * 2
        for dr in range(2):
            for dc in range(2):
                if board[br + dr][bc + dc] == val:
                    return False
        return True

    def dfs(idx):
        if idx == 16:
            return True
        r, c = divmod(idx, 4)
        if board[r][c] != 0:
            return dfs(idx + 1)
        for val in range(1, 5):
            if can_place(r, c, val):
                board[r][c] = val
                if dfs(idx + 1):
                    return True  # 成功立刻保留结果返回
                board[r][c] = 0  # 失败才擦除回溯
        return False

    return dfs(0)`,
      C: `#include <stdbool.h>

static bool can_place(int b[4][4], int r, int c, int val) {
    for (int i = 0; i < 4; i++) {
        if (b[r][i] == val || b[i][c] == val) return false;
    }
    int br = (r / 2) * 2, bc = (c / 2) * 2;
    for (int dr = 0; dr < 2; dr++)
        for (int dc = 0; dc < 2; dc++)
            if (b[br + dr][bc + dc] == val) return false;
    return true;
}

bool solve_sudoku_4x4(int b[4][4], int idx) {
    if (idx == 16) return true;
    int r = idx / 4, c = idx % 4;
    if (b[r][c] != 0) return solve_sudoku_4x4(b, idx + 1);
    for (int val = 1; val <= 4; val++) {
        if (can_place(b, r, c, val)) {
            b[r][c] = val;
            if (solve_sudoku_4x4(b, idx + 1)) return true;
            b[r][c] = 0; /* 回溯擦除 */
        }
    }
    return false;
}`,
      'C++': `#include <vector>
using namespace std;

bool solveSudoku4(vector<vector<int>>& b, int idx = 0) {
    if (idx == 16) return true;
    int r = idx / 4, c = idx % 4;
    if (b[r][c] != 0) return solveSudoku4(b, idx + 1);
    for (int v = 1; v <= 4; v++) {
        bool ok = true;
        for (int i = 0; i < 4; i++) if (b[r][i] == v || b[i][c] == v) ok = false;
        int br = (r / 2) * 2, bc = (c / 2) * 2;
        for (int dr = 0; dr < 2; dr++)
            for (int dc = 0; dc < 2; dc++)
                if (b[br + dr][bc + dc] == v) ok = false;
        if (ok) {
            b[r][c] = v;
            if (solveSudoku4(b, idx + 1)) return true;
            b[r][c] = 0;
        }
    }
    return false;
}`,
      JavaScript: `function solveSudoku4(b, idx = 0) {
  if (idx === 16) return true;
  const r = idx >> 2, c = idx & 3;
  if (b[r][c] !== 0) return solveSudoku4(b, idx + 1);
  for (let v = 1; v <= 4; v++) {
    let ok = true;
    for (let i = 0; i < 4; i++) if (b[r][i] === v || b[i][c] === v) ok = false;
    const br = (r >> 1) << 1, bc = (c >> 1) << 1;
    for (let dr = 0; dr < 2; dr++)
      for (let dc = 0; dc < 2; dc++)
        if (b[br + dr][bc + dc] === v) ok = false;
    if (ok) {
      b[r][c] = v;
      if (solveSudoku4(b, idx + 1)) return true;
      b[r][c] = 0;
    }
  }
  return false;
}`,
    },
  },

  maze: {
    metaphor: {
      title: '在迷宫地上撒面包屑：走到死胡同就顺着脚印退回来，画个叉不再进|Dropping Breadcrumbs in a Maze: Step Back From Dead Ends and Mark Them Closed',
      story:
        '迷宫回溯是最直观的“深度探索 + 撤回路径”：每迈进一个未走过的通道，就在脚下做记号并把这格记进当前路线 `path`；依次试探上、右、下、左四个方向。如果四个方向全是墙或走过的死路，就把这格从 `path` 里弹出（**回溯一步**），并保留“死路标记”提醒自己别再白闯第二次！|Step into an open corridor, add it to `path`, and probe up/right/down/left. If every direction is a wall or dead end, pop the cell from `path` (backtrack) while keeping it marked visited so you never re-enter a proven dead end!',
    },
    intuition: [
      '这里有一个初学者极易迷糊的**黄金区别**：\n• 如果只想**找任意一条出路**，死胡同被退回来后**保留 `visited = true`**（因为已经证明从它出发绝无出路，绝不再进），时间就是优雅的 **O(R·C)**！\n• 如果题目要求**找出所有不同路径**（如单词搜索 / 全路径计数），退回时才需要把 `visited` 恢复成 `false`，好让另一条路线也能借道经过这一格。|Crucial distinction: to find **one exit**, KEEP `visited = true` on dead ends (giving O(R·C) time!). Only reset `visited = false` when enumerating **all distinct paths**.',
      '使用方向数组 `dr = [-1, 0, 1, 0], dc = [0, 1, 0, -1]` 代替四份复制粘贴的 `if`，代码瞬间精简 4 倍且不易写错方向！|Use direction arrays `dr = [-1,0,1,0], dc = [0,1,0,-1]` instead of copy-pasting 4 directional blocks.',
      '记住它和 BFS 的分工：迷宫回溯擅长快速找到**一条可行路径**或枚举**所有可行路径**；如果想找**步数最少的出路**，还是请 BFS 出马。|Maze backtracking finds a feasible route or all routes; use BFS when you need the fewest steps.',
    ],
    walkthrough: {
      input: '3×3 迷宫，起点 (0,0)，终点 (2,2)，(0,1) 与 (1,1) 是墙|3×3 maze from (0,0) to (2,2) with walls at (0,1) and (1,1)',
      steps: [
        { label: '向下试探|Probe Down', detail: '(0,0) 向上越界、向右撞墙 → 向下走 (1,0)，path=[(0,0),(1,0)]。|Up out of bounds, right wall → step down to (1,0).' },
        { label: '拐弯前行|Turn Corner', detail: '(1,0) 向右撞墙 → 继续向下到 (2,0) → 向右到 (2,1)。|(1,0) → (2,0) → (2,1).' },
        { label: '抵达出口|Exit Found', detail: '(2,1) 向右一步到达终点 (2,2)！直接返回 path，无需回溯。|Step right to goal (2,2) → return path immediately!' },
      ],
    },
    invariant: '递归栈中的 `path` 始终是一条从起点到当前坐标的连续无自交合法通道。|`path` always holds a continuous, self-avoiding valid corridor from the start to the current cell.',
    pitfalls: [
      {
        wrong: '找单条出路时，回溯把 `visited[r][c]` 改回 `false`，导致在空旷迷宫里指数级超时|Resetting `visited[r][c] = false` when only one exit path is needed',
        fix: '找**一条**出路时，一个已经试过四面全死胡同的格子，从别的路口走进来依然是死胡同！保留 `visited = true` 才能保证线性时间 O(RC)！|When finding one path, keep dead ends marked `visited = true` to guarantee O(RC) time instead of exponential blowup.',
      },
      {
        wrong: '先读 `maze[r][c]` 再判断 `r >= 0 && r < R && c >= 0 && c < C`|Reading `maze[r][c]` before bounds-checking `r` and `c`',
        fix: '越界检查永远写在 `&&` 最前面！在 C 语言中越界访问会直接崩溃。|Always validate `0 <= r < R && 0 <= c < C` BEFORE indexing `maze[r][c]`.',
      },
      {
        wrong: '忘记在起点 `(sr, sc)` 就先把 `visited[sr][sc] = 1` 标上|Forgetting to mark the start cell visited before recursing',
        fix: '起点不标记的话，第一步迈出去后第二步马上会回头踩回起点！|Mark `(sr, sc)` visited immediately upon entering.',
      },
    ],
    complexityNote:
      '找单条可行路径（保留死路标记）时每格最多访问 1 次，时间 **O(R·C)**，空间 **O(R·C)**；若枚举所有简单路径则最坏指数级。|Finding one exit (keeping dead-end marks) takes **O(R·C)** time and space; enumerating all simple paths is exponential.',
    referenceCode: {
      Python: `def solve_maze(grid, start, goal):
    R, C = len(grid), len(grid[0])
    visited = [[False] * C for _ in range(R)]
    path = []

    def dfs(r, c):
        if not (0 <= r < R and 0 <= c < C) or grid[r][c] == 1 or visited[r][c]:
            return False
        visited[r][c] = True
        path.append((r, c))
        if (r, c) == goal:
            return True
        for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            if dfs(r + dr, c + dc):
                return True
        path.pop()  # 退回路径，但保留 visited=True 不再误入死路
        return False

    return path if dfs(*start) else None`,
      C: `#include <stdbool.h>
#define MAXR 32

static const int DR[4] = {-1, 0, 1, 0};
static const int DC[4] = {0, 1, 0, -1};

bool solve_maze(int R, int C, int grid[MAXR][MAXR], int vis[MAXR][MAXR],
                int r, int c, int gr, int gc, int path_r[], int path_c[], int *len) {
    if (r < 0 || r >= R || c < 0 || c >= C || grid[r][c] == 1 || vis[r][c])
        return false;
    vis[r][c] = 1;
    path_r[*len] = r; path_c[*len] = c; (*len)++;
    if (r == gr && c == gc) return true;

    for (int k = 0; k < 4; k++) {
        if (solve_maze(R, C, grid, vis, r + DR[k], c + DC[k], gr, gc, path_r, path_c, len))
            return true;
    }
    (*len)--; /* 撤销路径，保留 vis 避免重探死路 */
    return false;
}`,
      'C++': `#include <vector>
using namespace std;

bool solveMaze(const vector<vector<int>>& g, vector<vector<int>>& vis,
               int r, int c, int gr, int gc, vector<pair<int,int>>& path) {
    int R = g.size(), C = g[0].size();
    if (r < 0 || r >= R || c < 0 || c >= C || g[r][c] == 1 || vis[r][c]) return false;
    vis[r][c] = 1; path.push_back({r, c});
    if (r == gr && c == gc) return true;
    int dr[] = {-1,0,1,0}, dc[] = {0,1,0,-1};
    for (int k = 0; k < 4; k++)
        if (solveMaze(g, vis, r + dr[k], c + dc[k], gr, gc, path)) return true;
    path.pop_back();
    return false;
}`,
      JavaScript: `function solveMaze(grid, [sr, sc], [gr, gc]) {
  const R = grid.length, C = grid[0].length;
  const vis = Array.from({ length: R }, () => Array(C).fill(false));
  const path = [];
  function dfs(r, c) {
    if (r < 0 || r >= R || c < 0 || c >= C || grid[r][c] === 1 || vis[r][c]) return false;
    vis[r][c] = true; path.push([r, c]);
    if (r === gr && c === gc) return true;
    for (const [dr, dc] of [[-1,0],[0,1],[1,0],[0,-1]]) if (dfs(r + dr, c + dc)) return true;
    path.pop();
    return false;
  }
  return dfs(sr, sc) ? path : null;
}`,
    },
  },
}
