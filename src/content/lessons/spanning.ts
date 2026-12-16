import type { LessonDeepDive } from './types'

export const spanningLessons: Record<'prim' | 'kruskal', LessonDeepDive> = {
  prim: {
    metaphor: {
      title: '像爬山虎一样慢慢长开：每次只挑离当前领地“最近的一棵新树”接上线|Growing Like Ivy: Always Connect the Closest Unvisited Village to Your Network',
      story:
        '假设你要给全乡 20 个村子拉通宽带，要求总电缆长度最省（不需要成环，只要全连通就行——这就是**最小生成树 MST**）。Prim 算法就像一株从 0 号村发芽的爬山虎：每次只看“已经通网的村子”和“还没通网的村子”之间所有连线，**挑最短的那一根接上**，把新村子吸纳进领地，重复 V−1 次就覆盖全乡！|You want to wire 20 villages with the least total cable (a Minimum Spanning Tree). Prim’s algorithm grows like ivy from one starting village: at every step, pick the cheapest cable linking any wired village to any unwired village, repeat V−1 times!',
    },
    intuition: [
      '初学者最容易把 **Prim** 和 **Dijkstra** 搞混，因为两份代码长得几乎一模一样！区别其实只有**一个数字**：Dijkstra 堆里比较的是“**从起点 S 累计过来的总距离** `dist[u] + w`”，而 Prim 堆里比较的仅仅是“**离当前整棵树最近的这一条单边权重** `w`”！|Prim looks nearly identical to Dijkstra, with ONE key difference: Dijkstra minimizes **cumulative distance from start (`dist[u] + w`)**, whereas Prim minimizes **the single edge weight (`w`)** to attach a new vertex to the growing tree!',
      '为什么贪心挑最短跨界边一定全局最优？这叫**切割性质（Cut Property）**：把图任意切成“已通网”和“未通网”两半，跨越切口最便宜的那条边，必定属于某棵最小生成树！|By the **Cut Property**, the lightest edge crossing any partition between visited and unvisited vertices is guaranteed to belong to a Minimum Spanning Tree.',
      '经验选型：边非常多的**稠密图**适合 Prim（邻接矩阵版 O(V²) 甚至不用堆），边稀疏的图用堆优化 Prim 或 Kruskal 都很爽。|Prim shines on **dense** graphs (even O(V²) without a heap); Kruskal is often simpler on sparse edge lists.',
    ],
    walkthrough: {
      input: '4 村无向图：0—1(2), 0—2(5), 1—2(1), 1—3(4), 2—3(3)|4-vertex graph: 0—1(2), 0—2(5), 1—2(1), 1—3(4), 2—3(3)',
      steps: [
        { label: '从 0 出发|Start at 0', detail: '已通网 {0}，跨界候选边 0—1(2)、0—2(5) → 挑最短 0—1(2)，总长=2。|In tree {0}; lightest crossing edge is 0—1(2) → total=2.' },
        { label: '吸纳村 2|Add Village 2', detail: '已通网 {0,1}，跨界边有 1—2(1)、1—3(4)、0—2(5) → 挑最短 1—2(1)，总长=3。|In tree {0,1}; lightest crossing is 1—2(1) → total=3.' },
        { label: '吸纳村 3|Add Village 3', detail: '已通网 {0,1,2}，跨界边 2—3(3) < 1—3(4) → 挑 2—3(3)，总长 2+1+3=6 完工！|In tree {0,1,2}; pick 2—3(3) → MST total = 6!' },
      ],
    },
    invariant: '每加入一条跨界最短边，当前子图始终是一棵覆盖已访问顶点的无环树，且必然可扩展成全局最小生成树。|After each step, the chosen edges form a tree over visited vertices that is guaranteed to extend to a global MST.',
    pitfalls: [
      {
        wrong: '把 Dijkstra 的 `d + w` 写进了 Prim 算法里|Pushing cumulative `d + w` instead of edge weight `w` in Prim’s algorithm',
        fix: 'Prim 关心的是“整张网总电缆最短”，不是“单点到起点最短”，入堆权重必须是单纯的边权 `w`！|Push only the edge weight `w`, NOT cumulative distance `d + w`.',
      },
      {
        wrong: '对**不连通的图**跑 Prim，最后以为算出来的就是全图 MST|Running Prim on a disconnected graph without checking vertex count',
        fix: '如果图不连通，Prim 只能扫完起点所在连通块。结束时务必校验 `visited_count == V`！|Verify `visited_count == V` at the end to detect disconnected graphs.',
      },
      {
        wrong: '把 Prim 用在**有向图**上求最小树形图|Applying plain Prim to directed graphs',
        fix: '标准 Prim 与 Kruskal 只适用于**无向连通图**！有向图最小树形图需要朱-刘（Edmonds）算法。|Standard Prim and Kruskal require **undirected** graphs.',
      },
    ],
    complexityNote:
      '二叉堆优化版时间 **O((V + E) log V)**，空间 **O(V + E)**；稠密图用朴素数组扫描版时间 **O(V²)**，空间 **O(V)**。|Binary-heap Prim runs in **O((V + E) log V)** time; dense-graph array version runs in **O(V²)**.',
    referenceCode: {
      Python: `import heapq

def prim_mst(n, adj):
    in_tree = [False] * n
    pq = [(0, 0)]  # (边权, 顶点)
    total, count = 0, 0

    while pq and count < n:
        w, u = heapq.heappop(pq)
        if in_tree[u]:
            continue
        in_tree[u] = True
        total += w
        count += 1
        for v, ew in adj[u]:
            if not in_tree[v]:
                heapq.heappush(pq, (ew, v))
    return total if count == n else -1`,
      C: `#include <stdio.h>
#define MAXN 505
#define INF 1000000000

/* O(V^2) 简洁版 Prim，适合稠密图与初学者理解 */
int prim_mst(int n, int g[MAXN][MAXN]) {
    int key[MAXN], in_tree[MAXN] = {0};
    for (int i = 0; i < n; i++) key[i] = INF;
    key[0] = 0;
    int total = 0;

    for (int step = 0; step < n; step++) {
        int u = -1;
        for (int i = 0; i < n; i++) {
            if (!in_tree[i] && (u == -1 || key[i] < key[u])) u = i;
        }
        if (u == -1 || key[u] == INF) return -1; /* 图不连通 */
        in_tree[u] = 1;
        total += key[u];

        for (int v = 0; v < n; v++) {
            if (!in_tree[v] && g[u][v] < key[v]) key[v] = g[u][v];
        }
    }
    return total;
}`,
      'C++': `#include <queue>
#include <vector>
using namespace std;

int primMST(int n, const vector<vector<pair<int,int>>>& adj) {
    vector<int> vis(n, 0);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
    pq.push({0, 0});
    int total = 0, cnt = 0;
    while (!pq.empty() && cnt < n) {
        auto [w, u] = pq.top(); pq.pop();
        if (vis[u]) continue;
        vis[u] = 1; total += w; cnt++;
        for (auto [v, ew] : adj[u]) if (!vis[v]) pq.push({ew, v});
    }
    return cnt == n ? total : -1;
}`,
      JavaScript: `function primMST(n, adj) {
  const key = Array(n).fill(Infinity), used = Array(n).fill(false);
  key[0] = 0;
  let total = 0;
  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!used[i] && (u === -1 || key[i] < key[u])) u = i;
    if (u === -1 || key[u] === Infinity) return -1;
    used[u] = true; total += key[u];
    for (const [v, w] of adj[u] ?? []) if (!used[v] && w < key[v]) key[v] = w;
  }
  return total;
}`,
    },
  },

  kruskal: {
    metaphor: {
      title: '公路造价单从便宜到贵逐条批复：只要不修出多余的环路，就签字开工！|Approving Roads Cheapest-First: Sign Off Unless It Forms a Redundant Loop!',
      story:
        '和 Prim 从一个点往外扩不同，Kruskal 是**“全局上帝视角挑边”**：先把所有候选公路按造价从最便宜到最贵排个队，然后从头逐条审批——用**并查集**秒查这条路连接的两个村庄是不是已经通车了：没通车就立刻拍板修路并合并两村；已经通车说明再修只会多出一个无用的闭环，果断跳过！等批够 **V − 1 条路**，全乡最低造价路网瞬间落成！|Instead of growing from one vertex, Kruskal sorts ALL candidate roads cheapest-first and approves each one if Union-Find confirms its two endpoints aren’t connected yet. Once **V − 1 roads** are approved, you hold the cheapest spanning network!',
    },
    intuition: [
      'Kruskal 堪称算法界的“最佳拍档范本”：**排序 + 并查集**两招合一，写起来无比清爽！|Kruskal cleanly fuses two fundamentals: **sorting edges** + **Union-Find** cycle checks.',
      '中间过程看起来像好几座孤岛各自长出小树（一片“森林”），最后几条关键桥把所有小树连成一棵大树——不需要关心起点在哪里。|Intermediate states form a forest of trees that merge into one spanning tree—no starting vertex needed.',
      '一个细节提示：只要成功选够了 **`V - 1` 条边**，立刻 `break` 退出循环，后面再多昂贵废边都不用看了！|Stop early as soon as `chosen == V - 1` edges have been added.',
    ],
    walkthrough: {
      input: '边按权排序：(1,2,1), (0,1,2), (2,3,3), (1,3,4), (0,2,5)（4 顶点需 3 条边）|Sorted edges: (1,2,1), (0,1,2), (2,3,3), (1,3,4), (0,2,5) for 4 vertices',
      steps: [
        { label: '选 (1,2,1) 与 (0,1,2)|Pick (1,2) & (0,1)', detail: '两条边都连接不同分量，全部收录，总权 1+2=3，{0,1,2} 已连通。|Both unite distinct components → total=3, {0,1,2} connected.' },
        { label: '选 (2,3,3)|Pick (2,3)', detail: '3 尚未连通，收录！选满 3 = V−1 条边，直接早停完工！总权 6。|3 joins the tree → 3 = V−1 edges picked → done, total=6!' },
        { label: '跳过剩余边|Skip Rest', detail: '(1,3,4) 与 (0,2,5) 的两端早已连通，都会成环，根本无需考虑。|(1,3) and (0,2) would form cycles — skipped automatically.' },
      ],
    },
    invariant: '任意时刻，已选边集合是无环森林，且其中每条边都必定属于某棵全局最小生成树。|The selected edges always form an acyclic forest that is a subset of some global Minimum Spanning Tree.',
    pitfalls: [
      {
        wrong: '忘记先按边权升序排序就直接遍历边|Iterating edges without sorting them by weight ascending first',
        fix: '排序是 Kruskal 贪心正确性的全部基石！在 C 语言里用标准库 `qsort` 写好比较函数即可。|Sorting edges by ascending weight is essential—use `qsort` in C or `edges.sort()` in Python.',
      },
      {
        wrong: '循环结束没检查“选够了 V−1 条边没有”|Not checking whether `chosen == V - 1` at the end',
        fix: '如果原图本身分成两块不连通的孤岛，最终选出的边数会小于 `V - 1`，此时不存在最小生成树。|If `chosen < V - 1`, the graph is disconnected and has no spanning tree.',
      },
      {
        wrong: '在 C `qsort` 比较函数里写 `return a->w - b->w` 导致大边权减法溢出|Writing `return a->w - b->w` in C `qsort` comparator when weights can be huge',
        fix: '安全写法：`return (a->w > b->w) - (a->w < b->w);`，绝不溢出！|Use `(a->w > b->w) - (a->w < b->w)` to avoid signed integer overflow.',
      },
    ],
    complexityNote:
      '给 E 条边排序耗 **O(E log E)**（等价于 **O(E log V)**），后续并查集操作几乎 O(E α(V))，故总时间 **O(E log E)**；并查集与边表占 **O(V + E)** 空间。|Sorting E edges dominates at **O(E log E)** time; Union-Find + edge storage takes **O(V + E)** space.',
    referenceCode: {
      Python: `def kruskal_mst(n, edges):
    parent = list(range(n))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total, chosen = 0, 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[rv] = ru
            total += w
            chosen += 1
            if chosen == n - 1:
                break
    return total if chosen == n - 1 else -1`,
      C: `#include <stdlib.h>

typedef struct { int u, v, w; } Edge;

static int cmp_edge(const void *a, const void *b) {
    int wa = ((const Edge *)a)->w, wb = ((const Edge *)b)->w;
    return (wa > wb) - (wa < wb);
}

static int find_root(int p[], int x) {
    return p[x] == x ? x : (p[x] = find_root(p, p[x]));
}

int kruskal_mst(int n, int m, Edge edges[]) {
    qsort(edges, (size_t)m, sizeof(Edge), cmp_edge);
    int *p = (int *)malloc((size_t)n * sizeof(int));
    for (int i = 0; i < n; i++) p[i] = i;

    int total = 0, chosen = 0;
    for (int i = 0; i < m && chosen < n - 1; i++) {
        int ru = find_root(p, edges[i].u);
        int rv = find_root(p, edges[i].v);
        if (ru != rv) {
            p[rv] = ru;
            total += edges[i].w;
            chosen++;
        }
    }
    free(p);
    return chosen == n - 1 ? total : -1;
}`,
      'C++': `#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

struct Edge { int u, v, w; };

int kruskalMST(int n, vector<Edge> edges) {
    sort(edges.begin(), edges.end(), [](auto& a, auto& b) { return a.w < b.w; });
    vector<int> p(n); iota(p.begin(), p.end(), 0);
    auto find = [&](auto&& self, int x) -> int { return p[x] == x ? x : p[x] = self(self, p[x]); };
    int total = 0, cnt = 0;
    for (auto [u, v, w] : edges) {
        int ru = find(find, u), rv = find(find, v);
        if (ru != rv) { p[rv] = ru; total += w; if (++cnt == n - 1) break; }
    }
    return cnt == n - 1 ? total : -1;
}`,
      JavaScript: `function kruskalMST(n, edges) {
  const p = Array.from({ length: n }, (_, i) => i);
  const find = x => (p[x] === x ? x : (p[x] = find(p[x])));
  let total = 0, chosen = 0;
  for (const [u, v, w] of [...edges].sort((a, b) => a[2] - b[2])) {
    const ru = find(u), rv = find(v);
    if (ru !== rv) {
      p[rv] = ru; total += w;
      if (++chosen === n - 1) break;
    }
  }
  return chosen === n - 1 ? total : -1;
}`,
    },
  },
}
