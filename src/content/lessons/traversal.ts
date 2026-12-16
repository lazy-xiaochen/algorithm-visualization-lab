import type { LessonDeepDive } from './types'

export const traversalLessons: Record<'bfs' | 'dfs' | 'bidirectional', LessonDeepDive> = {
  bfs: {
    metaphor: {
      title: '往池塘里扔一颗石子：涟漪一圈圈往外扩|Dropping a Pebble in a Pond: Ripples Expanding Ring by Ring',
      story:
        '想象你在平静的水面扔下一颗石子，水波不会先冲到最远再回头，而是先扫过距离 1 步的所有点，再扫过距离 2 步的所有点，再扫过 3 步……BFS（广度优先搜索）就是这样：靠一个“先来先服务”的排队窗口（队列），保证离起点越近的格子越先被叫号，所以你**第一次**碰到终点时，走过的步数一定是最少的。|Imagine dropping a pebble into still water. Ripples never jump straight to the far shore; they sweep every point 1 step away, then 2 steps away, then 3. BFS works the same way using a FIFO queue: closer nodes always get served first, so the very first time you reach the goal, you are guaranteed the fewest hops.',
    },
    intuition: [
      '初学者最容易困惑：“为什么用队列（Queue）就能自动按距离分层？”秘密在于**队列是先进先出的**。假设当前队列里全是距离起点 2 步的节点，你把它们依次出队，它们新发现的邻居距离一定是 3 步，全都被排到了队尾。只有等所有 2 步的节点全处理完，第 3 步的节点才会轮到出队。|Why does a queue automatically visit nodes layer by layer? Because FIFO ensures that while you process layer-2 nodes, all newly discovered layer-3 neighbors wait at the back until every layer-2 node finishes.',
      '每到一个新节点，顺手把“是谁发现我的”（`parent[v] = u`）记在小本子上。等终点出队那一刻，沿着小本子一路往回倒推，就还原出了最短路径。|Each time you discover a node v from u, jot down parent[v] = u. When the goal appears, walk backward through parent pointers to reconstruct the shortest path.',
      '注意 BFS 的“最短”指的是**边数/步数最少**。一旦每条路过路费不一样（比如平地 1 元、山地 10 元），单纯数步数的 BFS 就会踩坑，这时要换成 Dijkstra 或 A*。|BFS minimizes hop count, not weighted cost. If tiles have different terrain costs (e.g. grass vs mountain), switch to Dijkstra or A*.',
    ],
    walkthrough: {
      input: '无向图：A—B, A—C, B—D, C—E, D—E，起点 A，终点 E|Undirected graph: A—B, A—C, B—D, C—E, D—E; start A, goal E',
      steps: [
        { label: '第 0 层|Layer 0', detail: '队列 = [A]，立即标记 A 已发现（距离 0）。|Queue = [A]; mark A seen (dist 0).' },
        { label: '第 1 层|Layer 1', detail: '弹出 A，发现邻居 B、C，立刻标为已发现（距离 1）并入队：队列 = [B, C]。|Pop A; discover B, C (dist 1) and enqueue: Queue = [B, C].' },
        { label: '第 2 层（先 B）|Layer 2 (B)', detail: '弹出 B，邻居 A 已访问跳过，发现 D（距离 2）入队：队列 = [C, D]。|Pop B; skip seen A, discover D (dist 2): Queue = [C, D].' },
        { label: '命中终点！|Goal Hit!', detail: '弹出 C，发现 E（距离 2）正是终点！立刻结束，沿 E←C←A 回溯，共 2 步（比 A→B→D→E 的 3 步更短）。|Pop C; discover goal E (dist 2)! Stop and trace E←C←A (2 hops vs 3 via B→D).' },
      ],
    },
    invariant: '队列中节点的距离始终单调不减，且任意时刻队内最多只包含相邻两层（第 k 层和第 k+1 层）。|Distances in the queue are monotonically non-decreasing and span at most two consecutive layers (k and k+1).',
    pitfalls: [
      {
        wrong: '等节点**出队**时才标记 `visited[u] = 1`|Marking `visited[u] = 1` only when popping from the queue',
        fix: '必须在**入队瞬间**就标记已发现！否则同一节点会被多个邻居重复塞进队列，轻则变慢，重则在网格图里直接爆内存。|Mark nodes visited at **enqueue** time! Otherwise multiple neighbors push the same node repeatedly, blowing up time and memory.',
      },
      {
        wrong: '在带权图（如山地代价 10）里直接用 BFS 求最省钱路线|Using plain BFS on a weighted graph to minimize total cost',
        fix: 'BFS 只保证“步数最少”。只要边权不全相同（且非负），必须改用 Dijkstra / 0-1 BFS。|BFS only minimizes hops. Whenever edge weights differ (and are non-negative), use Dijkstra or 0-1 BFS.',
      },
      {
        wrong: '在 Python 里用 `list.pop(0)` 当队列|Using Python `list.pop(0)` as a queue',
        fix: '`list.pop(0)` 每次要搬移整个数组，是 O(n)！务必用 `collections.deque` 的 `popleft()`，或在 C 中用 `head++` 数组下标队列。|`list.pop(0)` shifts the whole array in O(n)! Always use `collections.deque.popleft()` in Python or a `head++` array queue in C.',
      },
    ],
    complexityNote:
      '每个顶点最多入队、出队各一次（O(V)），出队时顺着它的所有邻边扫一遍，整张图每条边最多被看两次（O(E)），所以总时间是 **O(V + E)**；队列与 `visited` 数组最多存全部顶点，辅助空间 **O(V)**。|Each vertex enters and leaves the queue at most once (O(V)), and each edge is inspected at most twice (O(E)), giving **O(V + E)** time and **O(V)** space.',
    referenceCode: {
      Python: `from collections import deque

def bfs_shortest_path(adj, start, goal):
    # 入队时立即登记前驱，兼作 visited 标记
    parent = {start: None}
    q = deque([start])

    while q:
        u = q.popleft()
        if u == goal:
            # 沿前驱链倒推还原路径
            path = []
            while u is not None:
                path.append(u)
                u = parent[u]
            return path[::-1]

        for v in adj[u]:
            if v not in parent:       # 关键：入队前判重
                parent[v] = u
                q.append(v)
    return None`,
      C: `#include <stdio.h>
#include <string.h>

#define MAXN 1005

int bfs_distance(int n, int adj[MAXN][MAXN], int deg[], int start, int goal) {
    int dist[MAXN];
    int q[MAXN], head = 0, tail = 0;

    for (int i = 0; i < n; i++) dist[i] = -1;
    dist[start] = 0;
    q[tail++] = start;

    while (head < tail) {
        int u = q[head++];            /* O(1) 队首出队 */
        if (u == goal) return dist[u];

        for (int k = 0; k < deg[u]; k++) {
            int v = adj[u][k];
            if (dist[v] == -1) {      /* 关键：入队瞬间标记 */
                dist[v] = dist[u] + 1;
                q[tail++] = v;
            }
        }
    }
    return -1;                        /* 不可达 */
}`,
      'C++': `#include <queue>
#include <vector>
using namespace std;

int bfsDistance(const vector<vector<int>>& adj, int start, int goal) {
    vector<int> dist(adj.size(), -1);
    queue<int> q;
    dist[start] = 0;
    q.push(start);

    while (!q.empty()) {
        int u = q.front(); q.pop();
        if (u == goal) return dist[u];
        for (int v : adj[u]) {
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q.push(v);
            }
        }
    }
    return -1;
}`,
      JavaScript: `function bfsDistance(adj, start, goal) {
  const dist = new Map([[start, 0]]);
  const q = [start];
  for (let head = 0; head < q.length; head++) {
    const u = q[head];
    if (u === goal) return dist.get(u);
    for (const v of adj[u] ?? []) {
      if (!dist.has(v)) {
        dist.set(v, dist.get(u) + 1);
        q.push(v);
      }
    }
  }
  return -1;
}`,
    },
  },

  dfs: {
    metaphor: {
      title: '走迷宫不撞南墙不回头：顺着一条路扎到底|Exploring a Maze Until You Hit a Dead End',
      story:
        '想象你在漆黑的洞穴里探险，手里有一团毛线球。遇到岔路口，你随便挑一条钻进去，一路放线往前冲，直到撞上死胡同，才顺着毛线退回到**最近一个**还有未探分支的岔路口，换另一条继续扎到底。DFS（深度优先搜索）就是“先纵向深挖，撞墙再回溯”，手里那团毛线就是**栈（Stack）**或函数**递归调用栈**。|Imagine exploring a dark cave with a spool of string. At every fork you pick one tunnel and push straight ahead until a dead end, then rewind back to the most recent fork with an untried tunnel. That string is literally a stack (or the recursion call stack).',
    },
    intuition: [
      'BFS 是“齐头并进地铺开”，DFS 是“一条道走到黑”。正因为每次只沿着当前一条路径深入，DFS 在树或稀疏图里极其省内存——只需要记住从起点到当前脚下的这一条链。|While BFS fans out evenly, DFS dives deep along a single branch, storing only the current path from the start.',
      'DFS 特别擅长回答**“能不能走到？”“有几个连通块？”“图里有没有环？”“拓扑排序是什么？”**这类结构性问题；但它**不保证**第一次找到的路是最短的，因为可能一头扎进了绕远路的岔道。|DFS excels at reachability, connected components, cycle detection, and topological sorting—but its first path to the goal is NOT guaranteed to be shortest.',
      '实现 DFS 有两种等价方式：**递归写法**（简洁优雅，适合树和中等深度图）和**显式栈写法**（不怕图太深导致栈溢出 Stack Overflow）。|You can write DFS recursively (concise for trees) or with an explicit stack (safe against stack overflow on deep graphs).',
    ],
    walkthrough: {
      input: '树/图：A 连 B、C；B 连 D、E；C 连 F。从 A 出发找 F|Graph: A→[B,C], B→[D,E], C→[F]; start A, find F',
      steps: [
        { label: '深入左枝|Dive Left', detail: '从 A 出发，优先进 B，再一头扎进 D（此时还没看过 C！）。|From A, enter B, then dive straight into D (C is still untouched).' },
        { label: '撞墙回溯|Dead End', detail: 'D 无路可走，退回 B，继续探 B 的另一支 E，E 也是死胡同。|D has no neighbors; backtrack to B and probe E, also a dead end.' },
        { label: '退回起点|Back to A', detail: 'B 的子树全部探完，退回 A，终于进入右边分支 C。|B is exhausted; rewind to A and finally enter branch C.' },
        { label: '到达 F|Reach F', detail: '从 C 走一步到达 F！访问顺序为 A → B → D → E → C → F。|Step from C to F! Full visit order: A → B → D → E → C → F.' },
      ],
    },
    invariant: '任意时刻，当前递归栈中保存的正好是“从起点到当前正在探索节点”的一条正在展开的简单路径。|At any instant, the active call stack forms a simple path from the start vertex to the currently explored vertex.',
    pitfalls: [
      {
        wrong: '以为 DFS 找到的第一条路径就是最短路径|Assuming the first path DFS finds is the shortest path',
        fix: 'DFS 只能证明“存在路径”，路线往往绕远；求无权图最短步数必须用 BFS。|DFS only proves reachability; use BFS for minimum-hop shortest paths.',
      },
      {
        wrong: '在有环图上忘记维护 `visited` 数组|Forgetting a `visited` array on graphs with cycles',
        fix: '一旦存在 A—B—A 环，没有 `visited` 会无限绕圈直至栈溢出（RecursionError / 段错误）。|Without `visited`, any cycle causes infinite recursion and a stack overflow.',
      },
      {
        wrong: '在 10 万节点的长链图上直接递归（尤其 Python 默认递归深度仅 1000）|Using recursion on a 100k-node chain (Python defaults to 1000 frames)',
        fix: '超深图请改用显式数组/列表栈做迭代 DFS，彻底避免调用栈爆炸。|Use an explicit iterative stack on deep graphs to avoid stack overflow.',
      },
    ],
    complexityNote:
      '每个点最多被访问一次，每条边最多被顺着检查两次，时间复杂度 **O(V + E)**；递归栈或显式栈在最坏情况（图退化成一条长链）下深度可达 V，空间复杂度 **O(V)**（若允许栈内含重复候选则最坏 **O(V + E)**）。|Each vertex is visited once and each edge examined at most twice → **O(V + E)** time; worst-case stack depth on a chain is **O(V)** (or **O(V + E)** if duplicates are pushed lazily).',
    referenceCode: {
      Python: `def dfs_iterative(adj, start):
    visited = set()
    order = []
    stack = [start]

    while stack:
        u = stack.pop()
        if u in visited:
            continue
        visited.add(u)
        order.append(u)
        # 逆序入栈，保证按邻接表正序先访问第一个邻居
        for v in reversed(adj[u]):
            if v not in visited:
                stack.append(v)
    return order`,
      C: `#include <stdio.h>
#define MAXN 1005

int visited[MAXN];

void dfs_rec(int u, int adj[MAXN][MAXN], int deg[]) {
    visited[u] = 1;
    printf("%d ", u);
    for (int k = 0; k < deg[u]; k++) {
        int v = adj[u][k];
        if (!visited[v]) {
            dfs_rec(v, adj, deg);
        }
    }
}`,
      'C++': `#include <vector>
using namespace std;

void dfs(int u, const vector<vector<int>>& adj, vector<int>& vis, vector<int>& order) {
    vis[u] = 1;
    order.push_back(u);
    for (int v : adj[u]) {
        if (!vis[v]) dfs(v, adj, vis, order);
    }
}`,
      JavaScript: `function dfs(adj, start) {
  const seen = new Set();
  const order = [];
  function visit(u) {
    seen.add(u);
    order.push(u);
    for (const v of adj[u] ?? []) {
      if (!seen.has(v)) visit(v);
    }
  }
  visit(start);
  return order;
}`,
    },
  },

  bidirectional: {
    metaphor: {
      title: '牛郎织女双向奔赴：从两头找人比单头快几个数量级|Meeting in the Middle: Searching from Both Ends',
      story:
        '假设你要在人脉网里找“怎么通过 6 个人认识马斯克”。如果只从你出发，每人有 100 个好友，找 6 层要翻看 100⁶ = 1 万亿人！但如果**你从这头找 3 层，对方从那头也找 3 层**，两边各翻 100³ = 100 万人就能在中间撞上——搜索量直接缩小 **50 万倍**！这就是双向 BFS 的魔力。|Finding a 6-step friend chain from one side with branching factor 100 checks 100⁶ = 1 trillion people. Expanding 3 steps from each end checks only 2 × 100³ = 2 million—half a million times smaller!',
    },
    intuition: [
      '单向 BFS 的搜索面积像一个大圆，半径 $d$ 时面积按 $b^d$ 指数爆炸；双向 BFS 变成两个半径只有 $d/2$ 的小圆，总访问节点数降为 $2 \times b^{d/2}$，在单词接龙、魔方求解、社交网络寻路中效果立竿见影。|A single BFS circle grows as b^d, while two half-radius circles grow as 2·b^(d/2)—a dramatic speedup in word ladders, puzzles, and social graphs.',
      '实战里有个经典优化：**每轮优先扩展当前队列更小的那一端**，这样能避免一边分支突然爆炸拖慢整体速度。|Pro tip: always expand the **smaller** frontier queue next to keep the search balanced.',
      '一旦一端刚发现的节点已经出现在另一端的已访问表里，两端就成功握手！把两边的距离相加 `distS[v] + distT[v]` 就是总最短步数。|As soon as one side touches a node already visited by the other, add the two distances (`distS[v] + distT[v]`) to get the shortest path length.',
    ],
    walkthrough: {
      input: '路径长 4 的图：S—A—M—B—T，求 S 到 T 最短步数|Graph with length-4 path S—A—M—B—T',
      steps: [
        { label: '双向初始化|Init Both Ends', detail: '起点队列 qS=[S](d=0)，终点队列 qT=[T](d=0)。|qS=[S](dist 0), qT=[T](dist 0).' },
        { label: 'S 扩展一层|Expand S', detail: 'S 发现 A（dS[A]=1），A 不在 dT 中。|S discovers A (dS[A]=1); not yet in dT.' },
        { label: 'T 扩展一层|Expand T', detail: 'T 发现 B（dT[B]=1），B 不在 dS 中。|T discovers B (dT[B]=1); not yet in dS.' },
        { label: '在 M 相遇！|Meet at M!', detail: 'S 侧 A 扩展出 M（dS[M]=2），T 侧 B 扩展也遇到 M（dT[M]=2），总步数 2+2=4！|A reaches M (dS=2) and B reaches M (dT=2) → total hops = 2 + 2 = 4!' },
      ],
    },
    invariant: '每次扩展完整一层后再检查最优相遇点，保证找到的是两半距离和最小的真实最短路。|Expanding complete layers and checking all crossings in that layer guarantees the minimum combined distance.',
    pitfalls: [
      {
        wrong: '在**有向图**里，从终点反搜时还顺着正向边走|Walking forward edges from the goal on a directed graph',
        fix: '终点侧必须沿**反向邻接表（入边）**往回找，否则方向是反的！|The backward search MUST follow **reversed edges** (incoming edges) on directed graphs.',
      },
      {
        wrong: '一层里刚遇到一个交点就立刻返回，而不检查本层其他可能更短的交点|Returning immediately on the first crossing without finishing the current layer',
        fix: '标准做法是扩展完当前一整层，取所有相遇点中 `distS[v] + distT[v]` 最小的那一个。|Finish the current layer and take the minimum `distS[v] + distT[v]` across all meeting nodes.',
      },
      {
        wrong: '忘记处理 `start == goal` 的特例|Forgetting the `start == goal` base case',
        fix: '入口先判 `if (start == goal) return 0;`，避免白跑一轮还漏判。|Always guard with `if (start == goal) return 0` at the top.',
      },
    ],
    complexityNote:
      '最坏时间复杂度理论上仍记作 **O(V + E)**，但在分支因子为 $b$、距离为 $d$ 的大规模状态图中，实际访问量从 $O(b^d)$ 锐减到 **$O(b^{d/2})$**；空间复杂度 **O(V)**。|Worst-case bound is still **O(V + E)**, but on branching factor b and distance d it cuts explored states from O(b^d) down to **O(b^(d/2))**.',
    referenceCode: {
      Python: `from collections import deque

def bidirectional_bfs(adj, start, goal):
    if start == goal:
        return 0
    q_s, q_t = deque([start]), deque([goal])
    dist_s, dist_t = {start: 0}, {goal: 0}

    def expand(q, my_dist, other_dist):
        for _ in range(len(q)):
            u = q.popleft()
            for v in adj[u]:
                if v in other_dist:
                    return my_dist[u] + 1 + other_dist[v]
                if v not in my_dist:
                    my_dist[v] = my_dist[u] + 1
                    q.append(v)
        return -1

    while q_s and q_t:
        # 优先扩展更小的那一层
        ans = expand(q_s, dist_s, dist_t) if len(q_s) <= len(q_t) else expand(q_t, dist_t, dist_s)
        if ans != -1:
            return ans
    return -1`,
      C: `#include <stdio.h>
#define MAXN 1005

int expand_layer(int adj[MAXN][MAXN], int deg[], int q[], int *h, int *t, int my_d[], int oth_d[]) {
    int end = *t;
    while (*h < end) {
        int u = q[(*h)++];
        for (int k = 0; k < deg[u]; k++) {
            int v = adj[u][k];
            if (oth_d[v] != -1) return my_d[u] + 1 + oth_d[v];
            if (my_d[v] == -1) {
                my_d[v] = my_d[u] + 1;
                q[(*t)++] = v;
            }
        }
    }
    return -1;
}

int bidirectional_bfs(int n, int adj[MAXN][MAXN], int deg[], int s, int g) {
    if (s == g) return 0;
    int qs[MAXN], qt[MAXN], hs = 0, ts = 0, ht = 0, tt = 0;
    int ds[MAXN], dt[MAXN];
    for (int i = 0; i < n; i++) ds[i] = dt[i] = -1;
    ds[s] = 0; qs[ts++] = s;
    dt[g] = 0; qt[tt++] = g;
    while (hs < ts && ht < tt) {
        int ans = (ts - hs <= tt - ht)
            ? expand_layer(adj, deg, qs, &hs, &ts, ds, dt)
            : expand_layer(adj, deg, qt, &ht, &tt, dt, ds);
        if (ans != -1) return ans;
    }
    return -1;
}`,
      'C++': `#include <queue>
#include <vector>
using namespace std;

int bidirectionalBfs(const vector<vector<int>>& adj, int s, int g) {
    if (s == g) return 0;
    int n = adj.size();
    vector<int> ds(n, -1), dt(n, -1);
    queue<int> qs, qt;
    ds[s] = 0; qs.push(s);
    dt[g] = 0; qt.push(g);
    auto step = [&](queue<int>& q, vector<int>& my, const vector<int>& oth) {
        for (int sz = q.size(); sz--;) {
            int u = q.front(); q.pop();
            for (int v : adj[u]) {
                if (oth[v] != -1) return my[u] + 1 + oth[v];
                if (my[v] == -1) { my[v] = my[u] + 1; q.push(v); }
            }
        }
        return -1;
    };
    while (!qs.empty() && !qt.empty()) {
        int ans = qs.size() <= qt.size() ? step(qs, ds, dt) : step(qt, dt, ds);
        if (ans != -1) return ans;
    }
    return -1;
}`,
      JavaScript: `function bidirectionalBfs(adj, start, goal) {
  if (start === goal) return 0;
  const ds = new Map([[start, 0]]), dt = new Map([[goal, 0]]);
  let qs = [start], qt = [goal];
  while (qs.length && qt.length) {
    if (qs.length > qt.length) [qs, qt] = [qt, qs];
    const [my, oth] = ds.has(qs[0]) ? [ds, dt] : [dt, ds];
    const next = [];
    for (const u of qs) {
      for (const v of adj[u] ?? []) {
        if (oth.has(v)) return my.get(u) + 1 + oth.get(v);
        if (!my.has(v)) { my.set(v, my.get(u) + 1); next.push(v); }
      }
    }
    qs = next;
  }
  return -1;
}`,
    },
  },
}
