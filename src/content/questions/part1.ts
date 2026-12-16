import type { PracticeQuestion } from './types'

export const questionsPart1: PracticeQuestion[] = [
  // ===================== BFS (4) =====================
  {
    id: 'bfs-1',
    topic: 'bfs',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '某地铁 App 想新增“最少换乘/最少经过站数”路线推荐，且每相邻两站都算 1 步（无权重差异）。最直接、最稳妥的首选算法是？|A subway app recommends the route with the fewest stops where every adjacent hop counts as 1. Which algorithm fits best?',
    options: [
      '广度优先搜索（BFS）|Breadth-first search (BFS)',
      '深度优先搜索（DFS）|Depth-first search (DFS)',
      'Kruskal 最小生成树|Kruskal’s MST',
      '快速排序分区|QuickSort partition',
    ],
    answerIndex: 0,
    explanation: '在所有边权相等（均为 1 步）的图中，BFS 按层扩散，第一次碰到终点必然是最少步数。DFS 只保证找到一条通路，可能绕远；MST 解决的是全网连通而非两点最短路。|When all edges have unit weight, BFS explores layer by layer and guarantees the fewest hops on first arrival. DFS may detour.',
  },
  {
    id: 'bfs-2',
    topic: 'bfs',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '无向图边为 A—B, A—C, B—D, C—E, D—E。从 A 开始跑标准 BFS（邻居按字母序入队），下列哪个节点会**最后一个**被出队？|Undirected edges: A—B, A—C, B—D, C—E, D—E. Starting BFS at A (alphabetical neighbor order), which vertex is dequeued LAST?',
    options: ['B', 'C', 'D', 'E'],
    answerIndex: 3,
    explanation: '第 0 层 A 出队 → 入队 B, C；第 1 层 B 出队 → 入队 D；C 出队 → 入队 E；第 2 层先出队 D（邻居 E 已入队跳过），最后出队的是 E！|Layer 0: A → pushes B, C. Layer 1: B pushes D; C pushes E. Layer 2: D pops first, then E pops last.',
  },
  {
    id: 'bfs-3',
    topic: 'bfs',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 Python BFS 在大网格里内存暴涨超时，罪魁祸首在哪一行？|This Python BFS blows up memory on large grids. What is the bug?',
    code: {
      language: 'Python',
      snippet: `q = deque([start])
visited = set()
while q:
    u = q.popleft()
    visited.add(u)          # Line A
    for v in neighbors(u):
        if v not in visited:
            q.append(v)     # Line B`,
    },
    options: [
      'Line A 才把节点加入 visited，导致同一节点被多个邻居重复塞进队列|Marking visited on pop (Line A) instead of on enqueue causes massive duplicate queue entries',
      '应该用普通 list.pop(0) 代替 deque.popleft()|Should use list.pop(0) instead of deque.popleft()',
      'BFS 不能用 set 存已访问节点|BFS cannot use a set for visited tracking',
      '循环应该改成 while not q|Loop should be while not q',
    ],
    answerIndex: 0,
    explanation: '在网格图里，一个格子最多有 4 个邻居。如果等出队时才标记 `visited`，它在出队前会被周围邻居重复入队成千上万次！必须在入队瞬间立刻 `visited.add(v)`。|On grids, marking visited on pop lets multiple neighbors enqueue the same cell repeatedly before it pops. Always mark visited upon enqueue!',
  },
  {
    id: 'bfs-4',
    topic: 'bfs',
    kind: 'complexity',
    difficulty: 'hard',
    prompt: '如果地图中普通路面代价为 1，沼泽代价为 5，但你依然跑普通 BFS。BFS 找到的路径保证什么？|If roads cost 1 and swamps cost 5, what does plain BFS still guarantee?',
    options: [
      '保证总代价最小，但不一定步数最少|Minimum total cost, not necessarily minimum hops',
      '保证经过的格子步数最少，但总代价可能比绕路贵得多|Minimum number of hops, even though total cost may be much higher than a detour',
      '既保证步数最少，又保证总代价最小|Both minimum hops and minimum total cost',
      '连可达性都无法保证|Cannot even guarantee reachability',
    ],
    answerIndex: 1,
    explanation: '普通 BFS 对边权视而不见，每步一视同仁算 1，因此只最小化步数（跳数），遇到高代价地形可能一头撞进“贵近路”。求最低总代价需换 Dijkstra 或 A*。|Plain BFS ignores edge weights and minimizes hop count only; use Dijkstra or A* for minimum weighted cost.',
  },

  // ===================== DFS (4) =====================
  {
    id: 'dfs-1',
    topic: 'dfs',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '你在写一个磁盘清理工具，需要扫描某文件夹下所有嵌套子目录的总文件体积，且希望能顺着最深目录一路统计完再回到同级目录。最贴合这一遍历方式的是？|You are building a disk-usage scanner that traverses nested subfolders all the way down before moving to sibling folders. Which traversal matches this naturally?',
    options: [
      '深度优先搜索（DFS）|Depth-first search (DFS)',
      '二分查找|Binary search',
      '堆排序|Heap sort',
      'Floyd 全源最短路|Floyd–Warshall',
    ],
    answerIndex: 0,
    explanation: '目录树天然是递归嵌套结构，DFS 顺着子目录扎到底汇总大小再回溯汇总父目录（后序 DFS），简洁且省内存。|Folder trees are recursive; post-order DFS naturally computes each subfolder’s size before aggregating into the parent.',
  },
  {
    id: 'dfs-2',
    topic: 'dfs',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '有向树边为 1→2, 1→3, 2→4, 2→5, 3→6（邻接表按升序排列）。从 1 出发跑标准递归 DFS，第 4 个被访问的节点是？|Directed tree: 1→2, 1→3, 2→4, 2→5, 3→6 (sorted adjacency). In recursive DFS from 1, which node is visited 4th?',
    options: ['3', '4', '5', '6'],
    answerIndex: 2,
    explanation: '递归 DFS 顺着左枝深挖：1 → 2 → 4（无路可走回溯到 2）→ 5！所以第 1~4 个访问的分别是 1, 2, 4, 5，节点 3 排在第 5 个。|Recursive DFS dives left first: 1 → 2 → 4 → backtrack to 2 → 5 (4th visited), before ever reaching 3.',
  },
  {
    id: 'dfs-3',
    topic: 'dfs',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 C 语言代码想用 DFS 统计无向图的连通顶点，结果一运行就触发段错误（Stack Overflow），最可能的原因是？|This C DFS crashes with a Stack Overflow on an undirected graph. Why?',
    code: {
      language: 'C',
      snippet: `void dfs(int u, int adj[][100], int deg[]) {
    printf("%d ", u);
    for (int k = 0; k < deg[u]; k++) {
        dfs(adj[u][k], adj, deg);
    }
}`,
    },
    options: [
      '缺少 visited 数组判重，在无向边 u—v 上会 u→v→u 无限来回递归|Missing visited array causes infinite ping-pong recursion along undirected edge u—v',
      'printf 不能写在递归函数里|printf cannot be called inside recursion',
      'for 循环下标 k 必须从 1 开始|Loop index k must start at 1',
      'C 语言不允许函数自己调用自己|C does not support recursive functions',
    ],
    answerIndex: 0,
    explanation: '无向图中只要有一条边 u—v，没有 `visited[u] = 1` 标记就会陷入 u→v→u→v 死循环，迅速撑爆调用栈！|Without a `visited` array, any undirected edge u—v creates an infinite u→v→u recursion cycle.',
  },
  {
    id: 'dfs-4',
    topic: 'dfs',
    kind: 'complexity',
    difficulty: 'hard',
    prompt: '在包含 100,000 个节点的一条笔直长链图上运行 DFS，哪种实现方式最安全？|When running DFS on a straight 100,000-node chain graph, which implementation is safest?',
    options: [
      '直接用 Python 递归 DFS（无需任何修改）|Plain Python recursive DFS with default settings',
      '使用显式栈（Iterative Stack）实现迭代 DFS|Iterative DFS using an explicit stack in heap memory',
      '把图存成 100,000×100,000 的邻接矩阵|Store the graph in a 100,000×100,000 adjacency matrix',
      '去掉 visited 数组以节省内存|Remove the visited array to save memory',
    ],
    answerIndex: 1,
    explanation: '10 万层递归会直接撑爆 Python（默认上限 1000）乃至 C 的系统调用栈（通常几 MB）；改用堆内存上的显式数组/列表栈做迭代 DFS，完全不怕栈溢出！|100k recursive calls overflow Python’s 1000-frame limit and typical C call stacks; an explicit heap-allocated stack handles it safely.',
  },

  // ===================== Bidirectional BFS (4) =====================
  {
    id: 'bidirectional-1',
    topic: 'bidirectional',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '在“单词接龙”游戏里，每次只能改 1 个字母，字典里有 5 万个单词，已知起点词 "hit" 和终点词 "cog"。相比普通 BFS，用双向 BFS 的核心收益是？|In Word Ladder (50k dictionary) with known start "hit" and end "cog", why is Bidirectional BFS dramatically faster than plain BFS?',
    options: [
      '能把指数级扩展半径从 d 砍半成两个 d/2，搜索状态数数量级骤降|Cuts the search radius from d to two halves of d/2, slashing explored states exponentially',
      '能够处理负权边|It handles negative edge weights',
      '不需要任何队列或哈希表|It needs no queues or hash maps',
      '可以把图变成有序数组|It sorts the graph into an array',
    ],
    answerIndex: 0,
    explanation: '分支因子为 b、距离为 d 时，单向搜索约看 b^d 个词，双向从两头各扩一半约看 2·b^(d/2)，速度常常快几十到几百倍！|Search volume drops from O(b^d) to O(2·b^(d/2)), often yielding orders-of-magnitude speedups.',
  },
  {
    id: 'bidirectional-2',
    topic: 'bidirectional',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '在无向图上跑双向 BFS：起点侧已到达节点 M（距起点 3 步），此时终点侧从距终点 2 步的节点 B 沿一条边走到 M。两半拼出的路径长度是？|In undirected Bidirectional BFS, the forward search reached M at distance 3, and the backward search steps from B (distance 2 from goal) across one edge to M. What is the total path length?',
    options: ['3', '5', '6', '7'],
    answerIndex: 2,
    explanation: '起点到 M 为 3 步，终点到 B 为 2 步，再加上 B—M 刚跨过的这 1 条边：3 + 2 + 1 = 6 步！|3 hops (start→M) + 2 hops (goal→B) + 1 hop (B→M) = 6 hops!',
  },
  {
    id: 'bidirectional-3',
    topic: 'bidirectional',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '同学把无向图的双向 BFS 直接套用到**有向图**上，结果明明有路却经常返回“不可达”，最关键的漏改点是？|Someone reused undirected Bidirectional BFS directly on a **directed** graph and missed valid paths. What did they forget?',
    code: {
      language: 'Python',
      snippet: `# 起点侧扩展：for v in adj[u]: ...
# 终点侧扩展：
for v in adj[u]:          # Bug 在这里！
    if v in dist_s: return dist_s[v] + dist_t[u] + 1`,
    },
    options: [
      '终点侧往回倒推必须沿着“反向边（入边邻接表）”搜索，而不是正向出边|The backward search must traverse reversed (incoming) edges, not forward outgoing edges',
      '有向图里不能从终点开始，必须两边都从起点开始|Both sides must start from the start node in directed graphs',
      '应该把队列换成栈|Queues must be replaced by stacks',
      '返回值应该减 1 而不是加 1|Should subtract 1 instead of adding 1',
    ],
    answerIndex: 0,
    explanation: '有向边 u → v 只能顺着从 u 走到 v；从终点倒推回起点时，必须反着走入边（即建立 `rev_adj[v].append(u)`），否则方向完全反了！|Forward search follows u→v; backward search from goal must follow reversed edges v→u.',
  },
  {
    id: 'bidirectional-4',
    topic: 'bidirectional',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '双向 BFS 实战中有一个经典的“防偏科”优化策略，每轮应当优先扩展哪一端的队列？|What is the classic balancing optimization in Bidirectional BFS for choosing which frontier to expand next?',
    options: [
      '总是扩展当前队列元素更少的那一端|Always expand whichever queue currently has fewer nodes',
      '总是扩展当前队列元素更多的那一端|Always expand whichever queue currently has more nodes',
      '先一口气把起点侧搜完，再搜终点侧|Exhaust the start side completely before touching the goal side',
      '随机抛硬币决定|Flip a coin each round',
    ],
    answerIndex: 0,
    explanation: '如果一端邻居特别多（比如超级网红节点），优先扩展节点数更少的那一端可以把搜索前沿始终压到最小，避免内存与时间爆炸！|Expanding the smaller frontier avoids blowing up through high-degree hubs.',
  },

  // ===================== Dijkstra (4) =====================
  {
    id: 'dijkstra-1',
    topic: 'dijkstra',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '外卖调度系统需要从商家出发，综合每条道路的实时拥堵耗时（均为正数分钟），算出送到所有小区的最快路线。最标准的算法是？|A delivery router computes fastest routes from a restaurant across roads with positive real-time travel minutes. Which algorithm is standard?',
    options: [
      'Dijkstra 算法（配最小堆）|Dijkstra’s algorithm with a min-heap',
      '普通无权 BFS|Plain unweighted BFS',
      '冒泡排序|Bubble sort',
      'N 皇后回溯|N-Queens backtracking',
    ],
    answerIndex: 0,
    explanation: '单源 + 非负边权最短路径，正是堆优化 Dijkstra 的主场，时间 O((V+E) log V)。|Single-source shortest paths with non-negative weights is Dijkstra’s exact sweet spot.',
  },
  {
    id: 'dijkstra-2',
    topic: 'dijkstra',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '有向带权图：S→A(2), S→B(6), A→B(1), B→C(3)。从 S 跑 Dijkstra，顶点 B 入堆的两次报价依次是多少，最终定型距离是多少？|Directed graph: S→A(2), S→B(6), A→B(1), B→C(3). What two costs get pushed for B, and what is B’s final settled distance?',
    options: [
      '先 6 后 3，最终定型 3|6 then 3; settled at 3',
      '先 3 后 6，最终定型 3|3 then 6; settled at 3',
      '只入堆一次 6，最终定型 6|Only 6; settled at 6',
      '先 6 后 4，最终定型 4|6 then 4; settled at 4',
    ],
    answerIndex: 0,
    explanation: 'S 出堆时先以 6 把 B 推入堆、以 2 把 A 推入堆；接着堆顶弹出 A(2)，经 A→B(1) 算得 2+1=3 < 6，将 (3, B) 入堆；随后 (3, B) 先于 (6, B) 出堆并定型为 3！|S pushes B(6) and A(2); popping A(2) relaxes B to 2+1=3; B(3) pops before stale B(6) and settles at 3.',
  },
  {
    id: 'dijkstra-3',
    topic: 'dijkstra',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '以下图中存在负权边：S→A(4), S→B(5), B→A(-3)。为什么标准 Dijkstra 会算错到 A 的最短距离？|In S→A(4), S→B(5), B→A(-3), why does standard Dijkstra compute the wrong distance to A?',
    code: {
      language: 'Python',
      snippet: `# 堆初始: [(0, 'S')]
# S 出堆后: dist['A'] = 4, dist['B'] = 5
# 下一步堆顶弹出 A(4) 并立刻标记 A 已永久定型！`,
    },
    options: [
      'A 以 4 先出堆并被永久锁定，随后 B(5) 经负权边 B→A(-3) 得出更优的 2，却无法修正已锁定的 A|A settles permanently at 4 before B(5) is popped, so the cheaper path S→B→A = 2 via the negative edge comes too late',
      '最小堆不能存储负数|Min-heaps cannot store negative numbers',
      '因为 S 有两条出边|Because S has two outgoing edges',
      'Dijkstra 只能用于无向图|Dijkstra only works on undirected graphs',
    ],
    answerIndex: 0,
    explanation: 'Dijkstra 贪心定型的核心前提是“所有边权 ≥ 0，后面的路只会越走越贵”。负权边让“先贵的路后来反而更便宜”，彻底破坏了定型不变量！|Negative edges allow a costlier frontier node (B=5) to later beat an already-settled node (A=4), breaking Dijkstra’s greedy invariant.',
  },
  {
    id: 'dijkstra-4',
    topic: 'dijkstra',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '在堆优化 Dijkstra 中，每次弹出 `(d, u)` 后加上 `if (d > dist[u]) continue;` 的核心作用是？|What is the purpose of `if (d > dist[u]) continue;` right after popping `(d, u)` in heap-based Dijkstra?',
    options: [
      '跳过堆中残留的过期高价报价，避免对已定型节点做无意义重复松弛|Discards stale outdated heap entries so settled vertices are never relaxed again',
      '用来检测图里是否存在负权环|Detects negative cycles in the graph',
      '把最小堆转换成最大堆|Turns a min-heap into a max-heap',
      '跳过所有不可达的孤立顶点|Skips unreachable isolated vertices',
    ],
    answerIndex: 0,
    explanation: '标准堆不支持 O(log V) 直接修改堆内元素，因此每次松弛直接 `push` 新报价，出堆时用 `d > dist[u]` 懒删除旧条目，既简洁又保证了 O((V+E) log V) 复杂度。|Lazy deletion skips obsolete higher-cost entries in O(1), preserving O((V+E) log V) without decrease-key.',
  },

  // ===================== A* (4) =====================
  {
    id: 'astar-1',
    topic: 'astar',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '游戏里有一个 200×200 的大地图，NPC 只需找从自己到玩家坐标的最短路线。为什么游戏引擎几乎都用 A* 而不是 Dijkstra？|In a 200×200 game map, an NPC needs a shortest path to the player. Why do game engines prefer A* over Dijkstra?',
    options: [
      'A* 用启发式距离 h 引导搜索直奔玩家方向，保证最优的同时大幅减少探索格子数|A* uses heuristic h to steer search toward the player, keeping optimality while expanding far fewer tiles',
      'A* 可以穿过墙壁障碍物|A* can walk through walls',
      'Dijkstra 在 200×200 网格上算不出最短路|Dijkstra cannot find shortest paths on grids',
      'A* 不需要计算已走代价 g|A* ignores the traveled cost g',
    ],
    answerIndex: 0,
    explanation: 'A* 结合了已走代价 g 和到终点的估价 h，在保证不绕远的前提下把搜索范围聚焦在指向目标的走廊上，速度远超四面开花的 Dijkstra。|A* focuses exploration toward the goal via f = g + h while preserving optimal path cost.',
  },
  {
    id: 'astar-2',
    topic: 'astar',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '四方向网格（每格代价 1），起点 (0,0)，终点 (3,4)。使用曼哈顿距离作为启发函数 h，起点 (0,0) 的 f = g + h 是多少？|On a 4-way unit-cost grid from (0,0) to (3,4) with Manhattan heuristic h, what is f = g + h at the start (0,0)?',
    options: ['0', '5', '7', '12'],
    answerIndex: 2,
    explanation: '起点已走代价 g = 0，曼哈顿距离 h = abs(3 - 0) + abs(4 - 0) = 7，所以 f = 0 + 7 = 7（5 是欧氏直线距离）。|At start, g = 0 and Manhattan h = abs(3-0) + abs(4-0) = 7, so f = 7.',
  },
  {
    id: 'astar-3',
    topic: 'astar',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '某开发者在四方向网格（普通格代价 1，山地代价 10）里把启发函数写成了下面的 C 代码，结果 A* 偶尔找不到最省代价的路线！原因是什么？|A developer wrote this C heuristic for a 4-way grid (plain=1, mountain=10), and A* sometimes returned suboptimal routes. Why?',
    code: {
      language: 'C',
      snippet: `int heuristic(int r, int c, int gr, int gc) {
    return 3 * (abs(r - gr) + abs(c - gc));
}`,
    },
    options: [
      '乘以 3 导致启发值高估了真实剩余代价（破坏可采纳性），A* 可能错过真正最优路|Multiplying by 3 overestimates true remaining cost (inadmissible), breaking optimality',
      'abs 函数不能用于整数|abs cannot be used on integers',
      '应该改成减法 abs(r - gr) - abs(c - gc)|Should subtract instead of add',
      '曼哈顿距离在四方向网格上永远不可采纳|Manhattan distance is never admissible on 4-way grids',
    ],
    answerIndex: 0,
    explanation: 'A* 保证最优的充要条件之一是 `h(n) ≤ 真实剩余代价`。普通格最小代价是 1，把曼哈顿距离乘以 3 会严重高估平地路线，导致 A* 急功近利选出次优路！|Since plain tiles cost 1, `3 × Manhattan` overestimates true cost, violating admissibility and optimality.',
  },
  {
    id: 'astar-4',
    topic: 'astar',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '把 A* 公式 `f = g + h` 中的启发函数 `h` 恒设为 `0`，此时 A* 严格等价于哪个算法？|If you set heuristic `h(n) = 0` everywhere in A* (`f = g + h`), what algorithm do you get?',
    options: [
      '深度优先搜索（DFS）|DFS',
      'Dijkstra 算法|Dijkstra’s algorithm',
      'Bellman–Ford 算法|Bellman–Ford',
      'Kruskal 算法|Kruskal’s algorithm',
    ],
    answerIndex: 1,
    explanation: '当 `h ≡ 0` 时，`f(n) = g(n)`，优先队列完全按已走累计代价排序，这就是原汁原味的 Dijkstra 算法！|With `h = 0`, `f = g`, reducing A* identically to Dijkstra’s algorithm.',
  },

  // ===================== Bellman-Ford (4) =====================
  {
    id: 'bellman-1',
    topic: 'bellman',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '在跨国航线网络中，部分航段提供高额里程补贴（等效为负权边）。你想计算从上海出发到各城市的最低净花费，同时检测有没有“无限刷补贴闭环”。应该选？|In a flight network where promo legs act as negative-weight edges, you want minimum net fares from Shanghai AND detection of infinite-rebate loops. Which algorithm fits?',
    options: [
      'Bellman–Ford 算法|Bellman–Ford algorithm',
      'Dijkstra 算法|Dijkstra’s algorithm',
      '普通 BFS|Plain BFS',
      'Prim 算法|Prim’s algorithm',
    ],
    answerIndex: 0,
    explanation: 'Bellman–Ford 既能正确处理负权边，又能通过第 V 轮是否仍可松弛来精准揪出起点可达的负权环！|Bellman–Ford handles negative weights cleanly and detects reachable negative cycles on pass V.',
  },
  {
    id: 'bellman-2',
    topic: 'bellman',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '一张有 6 个顶点的有向图（不含负权环），按标准 Bellman–Ford 最多需要把所有边完整松弛多少轮，就能保证所有最短路收敛？|On a 6-vertex directed graph with no negative cycles, at most how many full relaxation passes does Bellman–Ford need?',
    options: ['3 轮|3 passes', '5 轮|5 passes', '6 轮|6 passes', '36 轮|36 passes'],
    answerIndex: 1,
    explanation: '6 个顶点的任意简单路径最多包含 `V - 1 = 5` 条边，每轮松弛至少确定多 1 条边的最短路，所以最多 5 轮必然全部收敛（第 6 轮仅用于检测负环）。|Any simple path on 6 vertices has at most V−1 = 5 edges, so 5 passes always suffice.',
  },
  {
    id: 'bellman-3',
    topic: 'bellman',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段 C 语言 Bellman–Ford 在图里有不可达顶点且存在负权边时，会把不可达顶点的距离算成 `999999995` 而不是保持 `INF`！问题出在哪？|This C Bellman–Ford corrupts unreachable vertices to `999999995` when negative edges exist. Why?',
    code: {
      language: 'C',
      snippet: `const int INF = 1000000000;
for (int i = 0; i < m; i++) {
    int u = e[i].u, v = e[i].v, w = e[i].w;
    if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
    }
}`,
    },
    options: [
      '缺少 `dist[u] != INF` 判断：当 u 不可达且 w = -5 时，INF - 5 < INF 被误触发松弛|Missing `dist[u] != INF`: when u is unreachable and w = -5, INF - 5 < INF falsely relaxes v',
      'INF 设得太小了|INF is too small',
      '应该改成 `dist[u] + w > dist[v]`|Comparison should be `>`',
      '循环应该倒着从 m-1 跑到 0|Loop should run backward',
    ],
    answerIndex: 0,
    explanation: '数学里 `∞ - 5` 仍是 `∞`，但在计算机里 `1000000000 - 5 < 1000000000` 为真！必须加 `if (dist[u] != INF && dist[u] + w < dist[v])`。|In integer math, `INF - 5 < INF` evaluates true! Always guard `dist[u] != INF`.',
  },
  {
    id: 'bellman-4',
    topic: 'bellman',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '若一张图的边数 E 接近稠密（E ≈ V²），Bellman–Ford 的最坏时间复杂度 O(VE) 会达到什么量级？|When a graph is dense (E ≈ V²), what does Bellman–Ford’s O(VE) worst-case time become?',
    options: ['O(V log V)', 'O(V²)', 'O(V³)', 'O(2^V)'],
    answerIndex: 2,
    explanation: '把 E ≈ V² 代入 O(VE) 立刻得到 O(V³)。因此在稠密无负权图上，Dijkstra（O(V²) 或 O(E log V)）会快得多！|Substituting E ≈ V² into O(VE) yields O(V³).',
  },

  // ===================== Floyd-Warshall (4) =====================
  {
    id: 'floyd-1',
    topic: 'floyd',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '某大学校园有 80 栋教学楼，导航小程序需要每秒响应数千次“任意两栋楼之间的最短步行距离”查询。预先计算所有点对距离最简洁高效的选择是？|A campus has 80 buildings and needs instant all-pairs shortest-distance lookups. What is the cleanest precomputation?',
    options: [
      'Floyd–Warshall 全源最短路（预建 80×80 距离表）|Floyd–Warshall all-pairs shortest paths (80×80 table)',
      '每次查询现跑一遍 Bellman–Ford|Run Bellman–Ford fresh on every query',
      '二分查找|Binary search',
      '插入排序|Insertion sort',
    ],
    answerIndex: 0,
    explanation: 'V = 80 时 V³ ≈ 51 万次运算，不到 1 毫秒就能算出整张 80×80 最短路矩阵，之后任意查询全都是 O(1) 查表！|For V = 80, V³ ≈ 512k ops finishes in < 1 ms and serves every future query in O(1).',
  },
  {
    id: 'floyd-2',
    topic: 'floyd',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '3 个顶点的有向图，初始 d[0][1]=4, d[1][2]=3, d[0][2]=10，其余无边为 ∞。执行 Floyd 时，d[0][2] 是在最外层循环 `k` 等于几时被刷新成 7 的？|With d[0][1]=4, d[1][2]=3, d[0][2]=10, during which outer iteration `k` of Floyd–Warshall is `d[0][2]` updated to 7?',
    options: ['k = 0', 'k = 1', 'k = 2', '不会被更新|Never updated'],
    answerIndex: 1,
    explanation: '更短的路径是 0 → 1 → 2，其中转站正是顶点 1，因此在开放中转站 `k = 1` 时 `d[0][1] + d[1][2] = 4 + 3 = 7 < 10` 被刷新！|The shorter route 0→1→2 uses vertex 1 as intermediate hub, so it updates at `k = 1`.',
  },
  {
    id: 'floyd-3',
    topic: 'floyd',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段 Python 版 Floyd 在多跳中转路径（如 0→3→2→1）上经常算不出最优值，致命错误在于？|This Python Floyd implementation fails on multi-hop detours like 0→3→2→1. What is the fatal bug?',
    code: {
      language: 'Python',
      snippet: `for i in range(n):
    for j in range(n):
        for k in range(n):
            d[i][j] = min(d[i][j], d[i][k] + d[k][j])`,
    },
    options: [
      '中转点 k 被写在了最内层，必须把 `for k in range(n)` 提到最外层|Intermediate hub `k` is innermost; it MUST be the outermost loop',
      'min 函数应该改成 max|min should be max',
      '不能原地修改二维列表 d|Cannot mutate 2D list d in place',
      'range(n) 应该改成 range(1, n)|Should start at 1',
    ],
    answerIndex: 0,
    explanation: 'Floyd 的 DP 状态是“允许借道前 k 个点”，必须按阶段 `k = 0, 1, ..., n-1` 逐层更新全矩阵！把 `k` 放最内层只能拼出最多一次中转。|`k` represents the DP stage (allowing hubs 0..k); placing it innermost breaks multi-hop optimality.',
  },
  {
    id: 'floyd-4',
    topic: 'floyd',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '跑完标准 Floyd–Warshall 后，如何用 O(V) 时间一眼判断图中是否存在负权环？|After running Floyd–Warshall, how can you detect a negative cycle in O(V) time?',
    options: [
      '检查对角线上是否存在 `d[i][i] < 0`|Check if any diagonal entry satisfies `d[i][i] < 0`',
      '检查是否有任何 `d[i][j] == INF`|Check if any `d[i][j] == INF`',
      '检查矩阵是否对称|Check if the matrix is symmetric',
      'Floyd 无法检测负权环|Floyd cannot detect negative cycles',
    ],
    answerIndex: 0,
    explanation: '顶点 `i` 自己到自己初始距离是 0；如果兜一圈回来距离变成负数（`d[i][i] < 0`），说明经过了总权为负的环！|Starting from `d[i][i] = 0`, ending with `d[i][i] < 0` proves a negative cycle passes through `i`.',
  },
]
