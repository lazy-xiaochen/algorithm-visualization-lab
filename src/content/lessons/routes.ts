import type { LessonDeepDive } from './types'

export const routesLessons: Record<'dijkstra' | 'astar' | 'bellman' | 'floyd', LessonDeepDive> = {
  dijkstra: {
    metaphor: {
      title: '给每条路通上水流，水流最先淹没的一定是耗时最短的路口|Pouring Water Into Pipes: First Arrival Means Shortest Time',
      story:
        '把城市道路想象成不同长度的水管（堵车的路管子更长）。你在起点拧开水龙头，水流匀速前进。**谁最先被水淹到，说明从起点到它的最短耗时就彻底拍板了**——因为其他还在路上的水流耗时已经比它长，且没有“时光倒流（负权边）”，绝对不可能反超它！Dijkstra 每次用最小堆挑出“当前累计耗时最小”的路口定型，再顺手刷新它邻居的最短记录（这个刷新动作叫**松弛 Relaxation**）。|Picture roads as water pipes whose lengths equal travel times. Turn on the tap at the start: whichever junction gets wet first has its shortest time locked forever—because all other water fronts are already behind and cannot move backward (no negative weights). Dijkstra mimics this with a min-heap, settling the cheapest frontier node and relaxing its neighbors.',
    },
    intuition: [
      '初学者常问：“为什么叫‘松弛’（Relax）？”原本你以为到 B 至少要花 7 分钟（绷得很紧），后来发现绕道 A 到 B 只要 2+3=5 分钟，把上界从 7 降到 5，就像把紧绷的橡皮筋**放松**了一点。|Why is it called "relaxation"? You tighten an upper-bound estimate `dist[v]` whenever `dist[u] + w < dist[v]` reveals a cheaper detour.',
      '核心秘密在于**贪心定型**：因为所有边权 ≥ 0，所以当前堆顶距离最小的节点 `u` 绝不可能再被任何未定型节点绕道缩短。这就是为什么 Dijkstra **不能处理负权边**。|Because every edge weight is ≥ 0, the min-heap top `u` can never be improved by any future path. One negative edge breaks this guarantee!',
      '堆里可能会存同一个节点的多个历史报价（比如 B 先以 7 入堆，后以 5 入堆）。不用费劲去堆里删旧的 7，只需要在出堆时加一句 `if (d > dist[u]) continue;` 丢掉过期报价即可，又快又不容易写错。|Instead of modifying heap entries in place, simply push the improved `(newDist, v)` and ignore stale pops with `if (d > dist[u]) continue`.',
    ],
    walkthrough: {
      input: '有向带权图：S→A(2), S→B(7), A→B(3), B→T(2)，求 S 到 T 最小代价|Directed weighted graph: S→A(2), S→B(7), A→B(3), B→T(2)',
      steps: [
        { label: '初始化|Init', detail: 'dist = {S:0, A:∞, B:∞, T:∞}，最小堆 = [(0, S)]。|dist[S]=0, others ∞; heap = [(0, S)].' },
        { label: '定型 S (0)|Settle S', detail: '弹出 (0, S)，松弛 A→2、B→7。堆 = [(2, A), (7, B)]。|Pop S(0); relax A=2, B=7. Heap = [(2,A), (7,B)].' },
        { label: '定型 A (2)|Settle A', detail: '弹出 (2, A)，经 A→B 仅需 2+3=5 < 7！刷新 dist[B]=5，堆 = [(5, B), (7, B)]。|Pop A(2); 2+3=5 < 7! Update dist[B]=5. Heap = [(5,B), (7,B)].' },
        { label: '定型 B→T|Settle B & T', detail: '弹出 (5, B) 松弛 T=7；旧条目 (7, B) 因 7 > 5 被跳过；弹出 (7, T) 结束，最短代价 7！|Pop B(5) → relax T=7; skip stale (7,B); pop T(7) → optimal cost 7!' },
      ],
    },
    invariant: '只要边权全部非负，每次从最小堆弹出的最小距离节点 `u`（跳过过期条目后）其 `dist[u]` 必已达到全局最优。|With non-negative weights, every non-stale node popped from the min-heap has achieved its true globally optimal shortest distance.',
    pitfalls: [
      {
        wrong: '在包含负权边的图里硬用 Dijkstra|Running Dijkstra on graphs containing negative edge weights',
        fix: '一旦存在负权边，已定型的节点可能被后来更便宜的负边“反超”！含负权边请用 Bellman–Ford 或 SPFA。|A negative edge can later beat an already-settled node! Use Bellman–Ford when weights can be negative.',
      },
      {
        wrong: '忘记写 `if (d > dist[u]) continue;` 过滤过期堆条目|Forgetting `if (d > dist[u]) continue;` to skip stale heap entries',
        fix: '不跳过过期条目会导致同一个点被反复松弛多次，稠密图下性能直接退化！|Skipping stale pops keeps each vertex settled once and prevents quadratic blowups.',
      },
      {
        wrong: '用 BFS 的“入队就标 visited”套在 Dijkstra 上|Marking nodes settled upon push (like BFS) instead of upon pop',
        fix: 'Dijkstra 第一次入堆的报价往往不是最优（如上例 B 先报价 7，后被刷新为 5），只能在**出堆时**定型！|A node’s first discovery cost may not be optimal; finalize only when popped from the min-heap.',
      },
    ],
    complexityNote:
      '使用二叉最小堆时，每条边最多触发一次松弛入堆（每次 `log V`），每个点出堆定型一次，总时间 **O((V + E) log V)**；邻接表与堆占用 **O(V + E)** 空间。|With a binary min-heap, up to E relaxations each cost O(log V), yielding **O((V + E) log V)** time and **O(V + E)** space.',
    referenceCode: {
      Python: `import heapq

def dijkstra(adj, start):
    dist = {start: 0}
    pq = [(0, start)]

    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, float('inf')):
            continue  # 丢弃过期的旧报价
        for v, w in adj[u]:
            nd = d + w
            if nd < dist.get(v, float('inf')):
                dist[v] = nd
                heapq.heappush(pq, (nd, v))
    return dist`,
      C: `#include <stdio.h>
#include <limits.h>

#define MAXN 505
#define INF 1000000000

/* 清晰版 Dijkstra（适合初学，时间 O(V^2)；稀疏大图可换手写最小堆） */
void dijkstra(int n, int cost[MAXN][MAXN], int start, int dist[]) {
    int settled[MAXN] = {0};
    for (int i = 0; i < n; i++) dist[i] = INF;
    dist[start] = 0;

    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int i = 0; i < n; i++) {
            if (!settled[i] && (u == -1 || dist[i] < dist[u])) u = i;
        }
        if (u == -1 || dist[u] == INF) break;
        settled[u] = 1;

        for (int v = 0; v < n; v++) {
            if (cost[u][v] < INF && dist[u] + cost[u][v] < dist[v]) {
                dist[v] = dist[u] + cost[u][v];
            }
        }
    }
}`,
      'C++': `#include <queue>
#include <vector>
using namespace std;

vector<int> dijkstra(int n, const vector<vector<pair<int,int>>>& adj, int s) {
    const int INF = 1e9;
    vector<int> dist(n, INF);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
    dist[s] = 0; pq.push({0, s});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`,
      JavaScript: `function dijkstra(adj, start) {
  const dist = new Map([[start, 0]]);
  const visited = new Set();
  while (true) {
    let u = null, best = Infinity;
    for (const [node, d] of dist) {
      if (!visited.has(node) && d < best) { best = d; u = node; }
    }
    if (u === null) break;
    visited.add(u);
    for (const [v, w] of adj[u] ?? []) {
      if (best + w < (dist.get(v) ?? Infinity)) dist.set(v, best + w);
    }
  }
  return dist;
}`,
    },
  },

  astar: {
    metaphor: {
      title: '给 Dijkstra 装上指南针：不仅看走了多远，还瞄一眼离终点还剩多远|Giving Dijkstra a Compass: Cost So Far + Estimated Cost Left',
      story:
        'Dijkstra 像个蒙眼的水波，虽然能找到最优路，但会往**背离终点**的方向也白白探一大片。A*（A-Star）给探路员发了一块指南针：每个路口按 `f = g + h` 打分——`g` 是已经花的真实代价，`h` 是用直尺量出来的“离终点至少还要走多少”。往终点方向走 `h` 变小、总分更低，探路员自然直奔终点而去，少走 80% 冤枉路！|Dijkstra spreads blindly in every direction—even away from the goal. A* hands it a compass by scoring every node `f = g + h`: real cost spent (`g`) plus a lower-bound estimate to the goal (`h`). Moving toward the goal shrinks `h`, pulling the search straight toward the target.',
    },
    intuition: [
      '把公式 `f(n) = g(n) + h(n)` 拆开看，你会瞬间悟透它和所有搜索的关系：当 `h(n) = 0`（关掉指南针），A* 立刻退化成 **Dijkstra**；当 `g(n) = 0`（只顾冲向终点不管已经绕多远），变成贪心最佳优先搜索（快但可能绕远）。A* 恰好把两者完美结合！|Look at `f = g + h`: set `h = 0` and A* becomes pure **Dijkstra**; set `g = 0` and it becomes greedy best-first search. A* balances both.',
      '指南针 `h(n)` 有一条铁律叫**可采纳性（Admissible）**：估算值 `h(n)` **绝不能高估**真实剩余代价（宁可乐观估小，不能悲观估大）。在四方向网格里，最小单格代价为 1，所以曼哈顿距离 `abs(dx) + abs(dy)` 绝对不会高估。|The golden rule for `h(n)` is **admissibility**: never overestimate the true remaining cost. On a 4-way grid with min tile cost 1, Manhattan distance `abs(dx) + abs(dy)` is guaranteed admissible.',
      '如果遇到山地（代价 10），A* 会实时把山地的真实代价算进 `g` 里，发现穿山总分暴涨，自然优雅地绕开山地！|When hitting a mountain (cost 10), its real cost raises `g`, causing A* to smoothly detour around expensive terrain.',
    ],
    walkthrough: {
      input: '四方向网格，起点 (0,0)，终点 (0,4)，中间 (0,2) 是山地(cost=10)|4-way grid from (0,0) to (0,4) with mountain (cost=10) at (0,2)',
      steps: [
        { label: '评估起点|Score Start', detail: '(0,0) 的 g=0, h=4, f=4。往右走 (0,1) 得 g=1, h=3, f=4；往下走 (1,0) 得 g=1, h=5, f=6。|Right (0,1) has f=1+3=4; down (1,0) has f=1+5=6 → expand right first!' },
        { label: '遇山地报警|Hit Mountain', detail: '从 (0,1) 试探山地 (0,2)：g=1+10=11, h=2, f=13！分数瞬间爆表，被挤到堆底。|Stepping onto mountain (0,2) gives f=11+2=13 — pushed deep into the heap!' },
        { label: '优雅绕行|Detour Around', detail: '堆顶换成绕行路线 (1,1) (f=2+4=6) → (1,2) → (1,3) → (0,3) → (0,4)，总代价仅 6，远胜穿山的 13！|Heap pops detour (1,1) (f=6) → (1,2) → (1,3) → (0,3) → (0,4), total cost 6 vs 13!' },
      ],
    },
    invariant: '只要启发函数 `h` 满足一致性（三角不等式 `h(u) ≤ w(u,v) + h(v)`），任意节点出堆时的 `g` 必为最优，且访问数不多于 Dijkstra。|With a consistent heuristic (`h(u) ≤ w(u,v) + h(v)`), popped nodes are optimal and A* never expands more states than Dijkstra.',
    pitfalls: [
      {
        wrong: '在四方向网格里，把 `h` 乘以 2 或用了大于最小步长的估价|Multiplying `h` by 2 (or overestimating step costs) while expecting optimal paths',
        fix: '高估 `h` 会让 A* 变得“盲目乐观”，可能错过真正的最优路（加权 A* 只在牺牲最优性换极致速度时才刻意使用）。|Overestimating `h` breaks optimality; keep `h(n) ≤ actual remaining cost`.',
      },
      {
        wrong: '在含代价 0.5 的高速路网格里还用整数曼哈顿距离|Using raw Manhattan distance when some tiles cost < 1',
        fix: '最小单步代价若为 `c_min`，启发式必须乘以 `c_min` 才能保证不高估！|Always scale geometric distance by the minimum edge/tile cost `c_min`.',
      },
      {
        wrong: '在优先队列平局（`f` 相同）时不比较 `h`|Ignoring `h` when breaking ties on equal `f`',
        fix: '`f` 相同时优先选 **`h` 更小**（离终点更近）的节点，可以大幅减少同分平原上的无效探索！|Break equal-`f` ties in favor of smaller `h` to slice straight across flat plateaus.',
      },
    ],
    complexityNote:
      '最坏情况（如被 U 形墙彻底挡住，指南针失效）退化到与 Dijkstra 相同的 **O((V + E) log V)**；但在开阔或普通障碍地图上，实际探索节点数通常只有 Dijkstra 的一小部分。空间复杂度 **O(V + E)**。|Worst case matches Dijkstra at **O((V + E) log V)** time and **O(V + E)** space, but practical explored states drop dramatically with a good heuristic.',
    referenceCode: {
      Python: `import heapq

def astar(rows, cols, walls, start, goal):
    def h(r, c):
        return abs(r - goal[0]) + abs(c - goal[1])

    g = {start: 0}
    # 堆元素：(f, h, 节点) —— f 相同时优先 h 更小
    pq = [(h(*start), h(*start), start)]

    while pq:
        f, _, (r, c) = heapq.heappop(pq)
        cur_g = g[(r, c)]
        if (r, c) == goal:
            return cur_g
        if f > cur_g + h(r, c):
            continue
        for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in walls:
                ng = cur_g + 1
                if ng < g.get((nr, nc), 10**9):
                    g[(nr, nc)] = ng
                    nh = h(nr, nc)
                    heapq.heappush(pq, (ng + nh, nh, (nr, nc)))
    return -1`,
      C: `#include <stdlib.h>

typedef struct { int f, h, g, r, c; } Node;

int manhattan(int r, int c, int gr, int gc) {
    return abs(r - gr) + abs(c - gc);
}

/* 比较函数：先比 f = g + h，平局再比 h 更小 */
int better(Node a, Node b) {
    return a.f != b.f ? a.f < b.f : a.h < b.h;
}

/* 核心松弛逻辑（搭配最小堆弹出最优 Node） */
void relax_neighbor(int nr, int nc, int ng, int gr, int gc,
                    int dist[][64], Node heap[], int *sz) {
    if (ng < dist[nr][nc]) {
        dist[nr][nc] = ng;
        int nh = manhattan(nr, nc, gr, gc);
        heap[(*sz)++] = (Node){ ng + nh, nh, ng, nr, nc };
        /* 上浮维护最小堆（略） */
    }
}`,
      'C++': `#include <cmath>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

int astarGrid(int R, int C, const vector<vector<int>>& wall, pair<int,int> s, pair<int,int> t) {
    auto h = [&](int r, int c) { return abs(r - t.first) + abs(c - t.second); };
    vector<vector<int>> g(R, vector<int>(C, 1e9));
    using Item = tuple<int,int,int,int>;
    priority_queue<Item, vector<Item>, greater<>> pq;
    g[s.first][s.second] = 0;
    pq.push({h(s.first, s.second), h(s.first, s.second), s.first, s.second});
    int dr[] = {-1,0,1,0}, dc[] = {0,1,0,-1};
    while (!pq.empty()) {
        auto [f, _, r, c] = pq.top(); pq.pop();
        if (make_pair(r, c) == t) return g[r][c];
        for (int k = 0; k < 4; k++) {
            int nr = r + dr[k], nc = c + dc[k];
            if (nr >= 0 && nr < R && nc >= 0 && nc < C && !wall[nr][nc] && g[r][c] + 1 < g[nr][nc]) {
                g[nr][nc] = g[r][c] + 1;
                int nh = h(nr, nc);
                pq.push({g[nr][nc] + nh, nh, nr, nc});
            }
        }
    }
    return -1;
}`,
      JavaScript: `function astar(rows, cols, walls, start, goal) {
  const h = (r, c) => Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
  const key = (r, c) => r * cols + c;
  const g = new Map([[key(...start), 0]]);
  const open = [[h(...start), h(...start), ...start]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const [, , r, c] = open.shift();
    const curG = g.get(key(r, c));
    if (r === goal[0] && c === goal[1]) return curG;
    for (const [dr, dc] of [[-1,0],[0,1],[1,0],[0,-1]]) {
      const nr = r + dr, nc = c + dc, nk = key(nr, nc);
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !walls.has(nk) && curG + 1 < (g.get(nk) ?? Infinity)) {
        g.set(nk, curG + 1);
        const nh = h(nr, nc);
        open.push([curG + 1 + nh, nh, nr, nc]);
      }
    }
  }
  return -1;
}`,
    },
  },

  bellman: {
    metaphor: {
      title: '全村广播传话 V−1 轮：就算有“倒贴钱的返利路”也绝不出错|Village-Wide Rumor Broadcast for V−1 Rounds (Handles Cashback Roads!)',
      story:
        '假设城里有些奇葩路线走完不仅不收费，还倒贴你 3 块钱（负权边），Dijkstra 会被直接骗懵。Bellman–Ford 用了一个极其稳重的笨办法：**不搞聪明贪心，而是把所有边拿出来整整扫 V−1 轮**。第 1 轮确保“走 1 步能到的最省钱路线”全算对，第 2 轮确保“走 2 步”全算对……因为不含环的路径最多只经过 V−1 条边，扫完 V−1 轮必然全都尘埃落定！如果第 V 轮还能更便宜，那一定发现了能无限刷钱的**负权环**！|When some roads pay you cashback (negative weights), Dijkstra fails. Bellman–Ford takes a rock-solid approach: sweep and relax EVERY edge for V−1 full rounds. Round k guarantees all shortest paths of ≤ k edges are settled. If round V still improves any distance, you just caught an infinite-money **negative cycle**!',
    },
    intuition: [
      '为什么刚好是 **V − 1 轮**？想象一张有 V 个城市的地图，一条不重复经过任何城市的路线，最多只能连起 V − 1 条边。每多扫一轮，最短路信息至少向前推进 1 条边，所以 V − 1 轮足够传遍全图。|Why exactly V − 1 rounds? A simple path among V vertices has at most V − 1 edges, and each pass propagates shortest-path info by at least one more edge.',
      '实战提速技巧：如果某一轮扫完所有边，**没有任何一个 `dist[v]` 发生更新**，说明已经提前收敛，直接 `break` 提前结束！|Early exit optimization: if a full pass updates zero distances, break immediately.',
      '负环检测非常有用：例如在汇率套利问题中，把汇率取负对数后，一旦 Bellman–Ford 第 V 轮仍能松弛，就意味着存在稳赚不赔的套利闭环！|Negative-cycle detection powers real applications like currency arbitrage detection.',
    ],
    walkthrough: {
      input: '4 点图：0→1(4), 0→2(5), 2→1(-3), 1→3(2)，起点 0|4-vertex graph: 0→1(4), 0→2(5), 2→1(-3), 1→3(2) from 0',
      steps: [
        { label: '第 1 轮|Pass 1', detail: '经 0→1 得 dist[1]=4，经 0→2 得 dist[2]=5；再看负权边 2→1(-3)，5+(-3)=2 < 4！dist[1] 立刻降至 2；经 1→3 得 dist[3]=4。|0→1 gives 4, 0→2 gives 5; negative edge 2→1(-3) lowers dist[1] to 2; 1→3 gives dist[3]=4.' },
        { label: '第 2 轮|Pass 2', detail: '重扫全部 4 条边，发现没有任何距离可再缩短 → 提前收敛结束！|Rescan all 4 edges: zero updates → converged early!' },
        { label: '验证负环|Cycle Check', detail: '再扫一轮仍无更新，确认无可达负环。最短距离 [0, 2, 5, 4]。|Extra pass yields no improvement → no reachable negative cycle. Result: [0, 2, 5, 4].' },
      ],
    },
    invariant: '第 k 轮全部边松弛结束后，对每个顶点 v，`dist[v]` 不超过“从起点出发、最多使用 k 条边到达 v”的最短路径长度。|After k passes, `dist[v]` is at most the shortest path to v using at most k edges.',
    pitfalls: [
      {
        wrong: '用 `INF + w < dist[v]` 时忘了判断 `dist[u] != INF`|Checking `dist[u] + w < dist[v]` when `dist[u]` is still `INF`',
        fix: '如果 `u` 不可达且 `w` 是负数，`INF + (-3) < INF` 会错误地把不可达点变成“可达”！必须先判 `dist[u] != INF`。|If `dist[u]` is `INF` and `w < 0`, `INF + w < INF` falsely relaxes unreachable vertices! Always guard `dist[u] != INF`.',
      },
      {
        wrong: '限制最多走 k 步最短路时，直接原地更新 `dist` 数组|Updating `dist` in-place when solving "shortest path within at most k stops"',
        fix: '原地更新会让同一轮内产生“串联跳跃”（1 轮走了多步）。限制步数题必须先拷贝一份 `prev = dist[:]`，只用 `prev[u]` 来松弛 `dist[v]`！|Copy `prev = dist` each pass when an exact edge-count cap k is required so paths do not chain within one round.',
      },
      {
        wrong: '在无负权边的大图里也无脑用 Bellman–Ford|Using Bellman–Ford on large non-negative graphs',
        fix: 'Bellman–Ford 是 O(VE)，大图会超时；只要没有负权边，首选 O((V+E) log V) 的 Dijkstra。|Bellman–Ford is O(VE); whenever weights are non-negative, Dijkstra is vastly faster.',
      },
    ],
    complexityNote:
      '最多执行 V−1 轮（加 1 轮检负环），每轮遍历全部 E 条边，时间复杂度 **O(VE)**；只需存每个顶点的距离数组，辅助空间 **O(V)**。|Up to V passes each inspect all E edges → **O(VE)** time and **O(V)** extra space.',
    referenceCode: {
      Python: `def bellman_ford(n, edges, start):
    INF = 10**18
    dist = [INF] * n
    dist[start] = 0

    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] != INF and dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            break

    # 第 n 轮仍可松弛 => 存在起点可达的负权环
    for u, v, w in edges:
        if dist[u] != INF and dist[u] + w < dist[v]:
            return None  # Negative cycle detected
    return dist`,
      C: `#include <stdio.h>
#define INF 1000000000

typedef struct { int u, v, w; } Edge;

/* 返回 1 表示成功，返回 0 表示检测到起点可达负环 */
int bellman_ford(int n, int m, Edge edges[], int start, int dist[]) {
    for (int i = 0; i < n; i++) dist[i] = INF;
    dist[start] = 0;

    for (int r = 0; r < n - 1; r++) {
        int changed = 0;
        for (int i = 0; i < m; i++) {
            int u = edges[i].u, v = edges[i].v, w = edges[i].w;
            if (dist[u] != INF && dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                changed = 1;
            }
        }
        if (!changed) break;
    }

    for (int i = 0; i < m; i++) {
        int u = edges[i].u, v = edges[i].v, w = edges[i].w;
        if (dist[u] != INF && dist[u] + w < dist[v]) return 0;
    }
    return 1;
}`,
      'C++': `#include <vector>
using namespace std;

struct Edge { int u, v, w; };

bool bellmanFord(int n, const vector<Edge>& edges, int s, vector<int>& dist) {
    const int INF = 1e9;
    dist.assign(n, INF);
    dist[s] = 0;
    for (int r = 0; r < n - 1; r++) {
        bool changed = false;
        for (auto [u, v, w] : edges) {
            if (dist[u] != INF && dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                changed = true;
            }
        }
        if (!changed) break;
    }
    for (auto [u, v, w] : edges) {
        if (dist[u] != INF && dist[u] + w < dist[v]) return false;
    }
    return true;
}`,
      JavaScript: `function bellmanFord(n, edges, start) {
  const dist = Array(n).fill(Infinity);
  dist[start] = 0;
  for (let r = 0; r < n - 1; r++) {
    let changed = false;
    for (const [u, v, w] of edges) {
      if (dist[u] !== Infinity && dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        changed = true;
      }
    }
    if (!changed) break;
  }
  for (const [u, v, w] of edges) {
    if (dist[u] !== Infinity && dist[u] + w < dist[v]) return null;
  }
  return dist;
}`,
    },
  },

  floyd: {
    metaphor: {
      title: '逐个开放高铁中转站：只用 5 行代码算出任意两城最短距离|Opening Transfer Hubs One by One: All-Pairs Shortest Paths in 5 Lines',
      story:
        '假设全国有 100 座城市，一开始只允许直达（邻接矩阵）。接着我们宣布：“现在开放 0 号城市做中转站！”于是所有城市对 `(i, j)` 都算一笔账：直飞便宜，还是 `i → 0 → j` 便宜？接着开放 1 号城、2 号城……当所有城市都开放完中转资格，表格里任意两城 `(i, j)` 存的就是全球最低票价！|Start with direct flights only. Now allow city 0 as a layover and check every pair (i, j): is `i → 0 → j` cheaper? Next allow city 1, then city 2… Once every city can serve as a hub, the entire matrix holds all-pairs shortest distances!',
    },
    intuition: [
      'Floyd–Warshall 本质是**三维动态规划压缩成二维**：`dp[k][i][j]` 表示“只允许借道前 `k` 个点时，从 `i` 到 `j` 的最短路”。每增加一个中转站 `k`，只需看 `dp[i][k] + dp[k][j]` 是否更短。|Floyd–Warshall is 3D DP compressed to 2D: adding hub k updates `d[i][j] = min(d[i][j], d[i][k] + d[k][j])`.',
      '算法虽然只有三层 `for` 循环，但顺序绝对不能乱：**中转站 `k` 必须在最外层**！因为只有先算完“借道前 `k-1` 个点”的整张表，才能安全地把 `k` 拼成两段路 `i→k` 和 `k→j`。|The loop order is sacred: hub `k` MUST be the outermost loop so both legs `i→k` and `k→j` already include hubs `0..k-1`.',
      '它同样支持负权边；且跑完后只要检查对角线是否出现 **`d[i][i] < 0`**，就能立刻发现图中存在负权环！|It handles negative edges too—and any `d[i][i] < 0` on the diagonal immediately reveals a negative cycle.',
    ],
    walkthrough: {
      input: '3 点图：0→1(3), 1→2(2), 0→2(9)|3-vertex graph: 0→1(3), 1→2(2), 0→2(9)',
      steps: [
        { label: '初始矩阵|Initial Matrix', detail: '直达距离 d[0][2]=9, d[0][1]=3, d[1][2]=2。|Direct distances: d[0][2]=9, d[0][1]=3, d[1][2]=2.' },
        { label: '开放中转 k=0|Hub k=0', detail: '检查所有经 0 中转的路线，暂无更短路径。|Check detours via 0: no improvements yet.' },
        { label: '开放中转 k=1|Hub k=1', detail: '检查 (0, 2)：经 1 中转 d[0][1]+d[1][2] = 3+2 = 5 < 9！立刻刷新 d[0][2] = 5。|Via hub 1: d[0][1] + d[1][2] = 3 + 2 = 5 < 9! Update d[0][2] = 5.' },
        { label: '开放中转 k=2|Hub k=2', detail: '全部中转站开放完毕，任意两点最短路全部就位！|All hubs unlocked — every pair (i, j) is now optimal.' },
      ],
    },
    invariant: '最外层循环 `k` 结束后，矩阵中任意 `d[i][j]` 都是仅允许经过 `{0..k}` 作为中间顶点时的最短路径。|After outer iteration `k`, every `d[i][j]` equals the shortest path using only intermediate vertices in `{0..k}`.',
    pitfalls: [
      {
        wrong: '习惯性地把循环写成 `for i ... for j ... for k ...`|Writing loops in `i, j, k` order out of habit',
        fix: '把 `k` 放最内层会漏掉多段中转组合！记住口诀：**“k 在最外，i j 在内”**。|Putting `k` innermost misses multi-hop combinations! Always keep `k` outermost.',
      },
      {
        wrong: '把无穷大设成 `INT_MAX`（2147483647），导致 `d[i][k] + d[k][j]` 整数溢出变负数|Setting `INF = INT_MAX` so `INF + INF` overflows to a negative number in C/C++',
        fix: '在 C/C++ 中务必把 `INF` 设为 `1e9`（或 `0x3f3f3f3f`），或相加前先判断两者均 `< INF`。|Use `1000000000` (or `0x3f3f3f3f`) in C/C++ and guard both operands `< INF` before adding.',
      },
      {
        wrong: '在 5000 个节点的图上用 Floyd|Running Floyd on a 5000-node graph',
        fix: '5000³ = 1.25×10¹¹ 次运算会直接卡死！Floyd 适合 **V ≤ 400** 的小型稠密图或频繁查任意两点距离的场景。|Floyd’s O(V³) shines when **V ≤ 400**; for larger sparse graphs, run Dijkstra from needed sources.',
      },
    ],
    complexityNote:
      '三层嵌套循环各跑 V 次，时间复杂度严格为 **O(V³)**；存储 V×V 距离矩阵，空间复杂度 **O(V²)**。|Three V-step loops give **O(V³)** time and the V×V distance table uses **O(V²)** space.',
    referenceCode: {
      Python: `def floyd_warshall(n, edges):
    INF = 10**15
    d = [[INF] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)

    # 核心口诀：中转点 k 必须在最外层
    for k in range(n):
        for i in range(n):
            if d[i][k] == INF:
                continue
            for j in range(n):
                via = d[i][k] + d[k][j]
                if via < d[i][j]:
                    d[i][j] = via
    return d`,
      C: `#include <stdio.h>
#define MAXN 205
#define INF 1000000000

void floyd_warshall(int n, int d[MAXN][MAXN]) {
    /* 要求调用前已初始化 d[i][i]=0，无边处为 INF */
    for (int k = 0; k < n; k++) {
        for (int i = 0; i < n; i++) {
            if (d[i][k] == INF) continue;
            for (int j = 0; j < n; j++) {
                if (d[k][j] == INF) continue;
                int via = d[i][k] + d[k][j];
                if (via < d[i][j]) d[i][j] = via;
            }
        }
    }
}`,
      'C++': `#include <algorithm>
#include <vector>
using namespace std;

void floydWarshall(vector<vector<int>>& d) {
    int n = d.size(), INF = 1e9;
    for (int k = 0; k < n; k++)
        for (int i = 0; i < n; i++)
            if (d[i][k] < INF)
                for (int j = 0; j < n; j++)
                    if (d[k][j] < INF)
                        d[i][j] = min(d[i][j], d[i][k] + d[k][j]);
}`,
      JavaScript: `function floydWarshall(n, d) {
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      if (d[i][k] === Infinity) continue;
      for (let j = 0; j < n; j++) {
        const via = d[i][k] + d[k][j];
        if (via < d[i][j]) d[i][j] = via;
      }
    }
  }
  return d;
}`,
    },
  },
}
