import type { Topic } from './algorithms'
import type { ExampleTopic } from './core/examples'

export const languages = ['Python', 'C', 'C++', 'JavaScript'] as const
export type Language = typeof languages[number]

// One teaching event can span several source operations. Each row contains
// equivalent excerpts in [Python, C (C99), C++, JavaScript].
type Row = [string, string, string, string]
const inspect: Row = [
  'for v in neighbors(u):',
  'for (int k = 0; k < deg[u]; k++) { int v = adj[u][k];',
  'for (int v : neighbors(u)) {',
  'for (const v of neighbors(u)) {',
]
const success: Row = [
  'if u == goal: return path(u)',
  'if (u == goal) return build_path(u);',
  'if (u == goal) return path(u);',
  'if (u === goal) return path(u);',
]
const failed: Row = ['return None', 'return -1;', 'return {};', 'return null;']
const search = (init: Row, pop: Row, push: Row, loop = inspect): Row[] => [init, pop, success, loop, push, failed]
const exchange: Row = [
  'a[i], a[j] = a[j], a[i]',
  'int t = a[i]; a[i] = a[j]; a[j] = t;',
  'swap(a[i], a[j]);',
  '[a[i], a[j]] = [a[j], a[i]];',
]
const undo: Row = ['undo(choice)', 'undo(choice);', 'undo(choice);', 'undo(choice);']
const puzzle: Row[] = [['place(choice)', 'place(choice);', 'place(choice);', 'place(choice);'], undo]
const unite: Row[] = [
  [
    'if find(u) == find(v): continue',
    'if (find(u) == find(v)) continue;',
    'if (find(u) == find(v)) continue;',
    'if (find(u) === find(v)) continue;',
  ],
  ['union(u, v)', 'unite(u, v);', 'unite(u, v);', 'unite(u, v);'],
]
const lookup: Row = [
  'if a[i] == x: return i',
  'if (a[i] == x) return i;',
  'if (a[i] == x) return i;',
  'if (a[i] === x) return i;',
]
const missing: Row = ['return -1', 'return -1;', 'return -1;', 'return -1;']
const minPop: Row = [
  'g, u = pop_min(heap)',
  'Item top = heap_pop(&h); int g = top.g, u = top.u;',
  'auto [g, u] = popMin(heap);',
  'const [g, u] = popMin(heap);',
]
const range: Row = ['if lo >= hi: return', 'if (lo >= hi) return;', 'if (lo >= hi) return;', 'if (lo >= hi) return;']

export const excerpts: Record<Topic, Row[]> = {
  bfs: search(
    ['q = deque([start])', 'int q[N], head = 0, tail = 0; q[tail++] = start;', 'queue<int> q; q.push(start);', 'const q = [start]; let head = 0;'],
    ['u = q.popleft()', 'int u = q[head++];', 'int u = q.front(); q.pop();', 'const u = q[head++];'],
    ['    if discover(v, u): q.append(v)', '  if (discover(v, u)) q[tail++] = v; }', '  if (discover(v, u)) q.push(v); }', '  if (discover(v, u)) q.push(v); }']),
  dfs: search(
    ['stack = [(start, None)]', 'int st[N], top = 0; st[top++] = start;', 'stack.push({start, -1});', 'const stack = [[start, null]];'],
    ['u, parent = pop_unseen(stack)', 'int u = pop_unseen(st, &top);', 'auto [u, p] = popUnseen(stack);', 'const [u, p] = popUnseen(stack);'],
    ['    if v not in seen: stack.append((v, u))', '  if (!seen[v]) st[top++] = v; }', '  if (!seen[v]) stack.push({v, u}); }', '  if (!seen.has(v)) stack.push([v, u]); }'],
    ['for v in reversed(neighbors(u)):', 'for (int k = deg[u] - 1; k >= 0; k--) { int v = adj[u][k];', 'for (int v : neighbors(u) | views::reverse) {', 'for (const v of neighbors(u).reverse()) {']),
  dijkstra: search(
    ['heap = [(0, start)]', 'heap_push(&h, (Item){0, start});', 'heap.push({0, start});', 'heap.push([0, start]);'], minPop,
    ['    relax(v, g + weight(v))', '  relax(v, g + weight[v]); }', '  relax(v, g + weight(v)); }', '  relax(v, g + weight(v)); }']),
  astar: search(
    ['heap = [(h(start), 0, start)]', 'heap_push(&h, (Item){h_fn(start), 0, start});', 'heap.push({h(start), 0, start});', 'heap.push([h(start), 0, start]);'],
    ['f, g, u = pop_min(heap)', 'Item top = heap_pop(&h); int g = top.g, u = top.u;', 'auto [f, g, u] = popMin(heap);', 'const [f, g, u] = popMin(heap);'],
    ['    relax(v, g + weight(v), h(v))', '  relax(v, g + weight[v], h_fn(v)); }', '  relax(v, g + weight(v), h(v)); }', '  relax(v, g + weight(v), h(v)); }']),
  bidirectional: [
    ['expand_layer(q, dist)', 'expand_layer(q, &head, &tail, dist);', 'expandLayer(q, dist);', 'expandLayer(q, dist);'],
    ['return ds[v] + dt[v]', 'return ds[v] + dt[v];', 'return ds[v] + dt[v];', 'return ds[v] + dt[v];'],
  ],
  bellman: [
    ['if d[u] + w < d[v]:', 'if (d[u] + w < d[v])', 'if (d[u] + w < d[v])', 'if (d[u] + w < d[v])'],
    ['    d[v] = d[u] + w', '  d[v] = d[u] + w;', '  d[v] = d[u] + w;', '  d[v] = d[u] + w;'],
  ],
  floyd: [
    ['via = d[i][k] + d[k][j]', 'int via = d[i][k] + d[k][j];', 'int via = d[i][k] + d[k][j];', 'const via = d[i][k] + d[k][j];'],
    ['d[i][j] = min(d[i][j], via)', 'if (via < d[i][j]) d[i][j] = via;', 'd[i][j] = min(d[i][j], via);', 'd[i][j] = Math.min(d[i][j], via);'],
  ],
  bubble: [
    ['if a[j] > a[j+1]:', 'if (a[j] > a[j+1])', 'if (a[j] > a[j+1])', 'if (a[j] > a[j+1])'],
    ['    swap(j, j+1)', '  int t = a[j]; a[j] = a[j+1]; a[j+1] = t;', '  swap(a[j], a[j+1]);', '  swap(j, j+1);'],
  ],
  selection: [
    ['if a[j] < a[m]: m = j', 'if (a[j] < a[m]) m = j;', 'if (a[j] < a[m]) m = j;', 'if (a[j] < a[m]) m = j;'],
    ['swap(i, m)', 'int t = a[i]; a[i] = a[m]; a[m] = t;', 'swap(a[i], a[m]);', 'swap(i, m);'],
  ],
  insertion: [
    ['x, j = a[i], i', 'int x = a[i], j = i;', 'int x = a[i], j = i;', 'let x = a[i], j = i;'],
    ['a[j] = a[j-1]; j -= 1', 'a[j] = a[j-1]; j--;', 'a[j] = a[j-1]; --j;', 'a[j] = a[j-1]; --j;'],
    ['a[j] = x', 'a[j] = x;', 'a[j] = x;', 'a[j] = x;'],
  ],
  merge: [
    range,
    ['a[k] = left[i]; i += 1', 'a[k] = left[i++];', 'a[k] = left[i++];', 'a[k] = left[i++];'],
    ['a[k] = right[j]; j += 1', 'a[k] = right[j++];', 'a[k] = right[j++];', 'a[k] = right[j++];'],
  ],
  quick: [
    range,
    ['if a[j] < pivot: move_left(j)', 'if (a[j] < pivot) swap_idx(a, i++, j);', 'if (a[j] < pivot) moveLeft(j);', 'if (a[j] < pivot) moveLeft(j);'],
    ['swap(i, hi)', 'swap_idx(a, i, hi);', 'swap(a[i], a[hi]);', 'swap(i, hi);'],
  ],
  heapSort: [
    ['swap(root, child)', 'swap_idx(a, root, child);', 'swap(a[root], a[child]);', 'swap(root, child);'],
    ['swap(0, end)', 'swap_idx(a, 0, end);', 'swap(a[0], a[end]);', 'swap(0, end);'],
  ],
  linear: [['while i < n:', 'while (i < n)', 'while (i < n)', 'while (i < n)'], lookup, ['i += 1', 'i++;', '++i;', '++i;'], missing],
  binary: [
    ['i = (lo + hi) // 2', 'int i = lo + (hi - lo) / 2;', 'int i = (lo + hi) / 2;', 'const i = (lo + hi) >> 1;'], lookup,
    [
      'if a[i] < x: lo = i+1\nelse: hi = i-1',
      'if (a[i] < x) lo = i + 1;\nelse hi = i - 1;',
      'if (a[i] < x) lo = i+1;\nelse hi = i-1;',
      'if (a[i] < x) lo = i+1;\nelse hi = i-1;',
    ], missing,
  ],
  stack: [
    ['stack.append(x)', 'st[top++] = x;', 's.push(x);', 'stack.push(x);'],
    ['out = stack.pop()', 'int out = st[--top];', 'out = s.top(); s.pop();', 'out = stack.pop();'],
  ],
  queue: [
    ['q.append(x)', 'q[tail++] = x;', 'q.push(x);', 'q.push(x);'],
    ['out = q.popleft()', 'int out = q[head++];', 'out = q.front(); q.pop();', 'out = q[head++];'],
  ],
  list: [
    ['head = Node(x, head)', 'Node *n = malloc(sizeof(Node)); n->val = x; n->next = head; head = n;', 'head = new Node{x, head};', 'head = {value: x, next: head};'],
    ['head = head.next', 'Node *old = head; head = head->next; free(old);', 'head = head->next;', 'head = head.next;'],
  ],
  tree: [
    ['p = p.left if x < p.key else p.right', 'p = (x < p->key) ? p->left : p->right;', 'p = x < p->key ? p->left : p->right;', 'p = x < p.key ? p.left : p.right;'],
    ['attach_leaf(x)', '*slot = make_node(x);', 'attachLeaf(x);', 'attachLeaf(x);'],
  ],
  heap: [['heap.append(x)', 'heap[size++] = x;', 'heap.push_back(x);', 'heap.push(x);'], exchange],
  union: unite,
  kruskal: unite,
  prim: [
    ['edge = min_crossing(tree)', 'Edge e = min_crossing(in_tree);', 'auto edge = minCrossing(tree);', 'const edge = minCrossing(tree);'],
    ['tree.add(edge)', 'in_tree[e.v] = 1; total += e.w;', 'tree.insert(edge);', 'tree.add(edge);'],
  ],
  fib: [
    ['a, b = f[i-2], f[i-1]', 'int a = f[i-2], b = f[i-1];', 'int a = f[i-2], b = f[i-1];', 'const a = f[i-2], b = f[i-1];'],
    ['f[i] = a + b', 'f[i] = a + b;', 'f[i] = a + b;', 'f[i] = a + b;'],
  ],
  knapsack: [
    ['dp[i][c] = dp[i-1][c]', 'dp[i][c] = dp[i-1][c];', 'dp[i][c] = dp[i-1][c];', 'dp[i][c] = dp[i-1][c];'],
    ['dp[i][c] = dp[i-1][c-w] + v', 'dp[i][c] = dp[i-1][c-w] + v;', 'dp[i][c] = dp[i-1][c-w] + v;', 'dp[i][c] = dp[i-1][c-w] + v;'],
  ],
  lcs: [
    ['dp[i][j] = max(top, left)', 'dp[i][j] = (top > left) ? top : left;', 'dp[i][j] = max(top, left);', 'dp[i][j] = Math.max(top, left);'],
    ['dp[i][j] = diagonal + 1', 'dp[i][j] = diagonal + 1;', 'dp[i][j] = diagonal + 1;', 'dp[i][j] = diagonal + 1;'],
  ],
  queens: puzzle,
  sudoku: puzzle,
  maze: [
    ['path.append(cell)', 'path[len++] = cell;', 'path.push_back(cell);', 'path.push(cell);'],
    ['path.pop()', 'len--;', 'path.pop_back();', 'path.pop();'],
  ],
}

// Indexed by the same operation number as the excerpts and the trace.
const hit = '找到相等的元素，返回它的下标。|The value matches. Return its index.'
const miss = '待查范围为空，返回 −1。|No candidates remain. Return −1.'
const join = ['两个端点已连通，跳过这条边以避免环。|The endpoints are connected. Skip this edge to avoid a cycle.',
  '合并两个分量，较小的树挂在较大的树下。|Join the components by attaching the smaller tree to the larger one.']
export const operations: Record<ExampleTopic, string[]> = {
  bidirectional: ['扩展一层中的一条边，用 S 或 T 标出从哪端到达和走过的步数。|Follow an edge in this layer. S and T show the starting side and hop count.',
    '两端相遇，取本层最小的两侧距离之和。|The searches meet. Take the smallest sum of both distances in this layer.'],
  bellman: ['经过这条边没有更短，保留原距离。|This edge gives no improvement. Keep the current distance.',
    '经过这条边更短，更新箭头终点的距离。|The route improves. Update the distance at the arrowhead.'],
  floyd: ['尝试经过 k。把两处高亮的距离相加，与原距离比较。|Try a route through k. Add the two highlighted distances and compare with the old route.',
    '这条中转路线更短，写入第 i 行第 j 列。|The detour is shorter. Update row i, column j.'],
  bubble: ['比较相邻元素，左边较大时需要交换。|Compare neighbors. Swap if the left item is larger.',
    '交换逆序对，较大的元素向右移动一格。|Swap the inverted pair to move the larger item one place right.'],
  selection: ['扫描未排序区，记住当前最小值的位置。|Track the smallest item in the unsorted range.',
    '把最小值放到未排序区的开头。|Place the minimum at the start of the unsorted range.'],
  insertion: ['暂存要插入的元素 x。|Hold the next item in x.', '把较大元素右移一格，给 x 腾出位置。|Shift a larger item right to make room for x.',
    '把 x 写回空位，有序前缀增加一项。|Insert x in the gap to extend the sorted prefix.'],
  merge: ['把区间一分为二，先排好两个子区间。|Split the range and sort each half first.',
    '从左半段取出首项。相同时取左侧以保持稳定。|Take the first left item. Ties go left to preserve stability.',
    '右半段的首项更小，或左半段已用完。|Take the first right item when smaller or when the left half is empty.'],
  quick: ['选区间末项为基准，准备分区。|Use the last item as the pivot.',
    '把小于基准的元素移到左边，i 指向下一个空位。|Move smaller items left. The next partition slot is i.',
    '基准归位，接下来分别处理两侧。|Fix the pivot in place and recurse on both sides.'],
  heapSort: ['与较大的孩子交换，向下修复大顶堆。|Swap with the larger child to restore the max heap.',
    '把堆顶最大值移到末尾，缩小堆。|Place the maximum at the end and shrink the heap.'],
  linear: ['查看当前位置的值。|Inspect this item.', hit, '当前值不匹配，向右移动一格。|No match. Move one place right.', miss],
  binary: ['比较目标值与当前区间的中间元素。|Compare the target with the middle item.', hit,
    '根据大小关系排除一半候选，更新左右边界。|Discard half the candidates and update the bounds.', miss],
  stack: ['压入栈顶，右侧是最新元素。|Push onto the stack. The newest item is on the right.',
    '弹出栈顶，最后入栈的元素最先离开。|Pop the top item. The latest arrival leaves first.'],
  queue: ['在右侧队尾加入元素。|Enqueue at the right end.', '从左侧队首取出等待最久的元素。|Dequeue the oldest item on the left.'],
  list: ['让新节点指向旧表头，再更新表头。|Point the new node at the old head, then replace the head.',
    '表头移向下一节点，移除原表头。|Advance the head to remove the first node.'],
  tree: ['和当前节点比较，小则向左，否则向右。|Go left for smaller values, right otherwise.',
    '找到空位，插入新节点。|Insert a new node at the empty position.'],
  heap: ['把新值放到完全二叉树的下一个位置。|Append at the next slot in the complete tree.',
    '新值大于父节点，交换并继续上浮。|The value exceeds its parent. Swap and keep moving up.'],
  union: join,
  kruskal: join,
  prim: ['在跨越树边界的边中选择权重最小的一条。|Select the lightest edge crossing the tree boundary.',
    '接入新顶点，把边权计入总长度。|Add the new vertex and accumulate the edge weight.'],
  fib: ['取出前两项。|Read the previous two terms.', '相加得到下一项，存起来供后续复用。|Store the sum for later steps.'],
  knapsack: ['物品太重或收益没有增加，沿用上一行。|The item is too heavy or gives no gain. Copy from above.',
    '选入物品，累加上一行剩余容量的最优值。|Take the item and add the best prior value for the remaining capacity.'],
  lcs: ['末尾不同，取上方与左侧的较大值。|End characters differ. Take the larger of top and left.',
    '末尾相同，在左上角结果上加一。|End characters match. Add one to the diagonal value.'],
  queens: ['列与两条对角线都安全，放置皇后。|The column and diagonals are clear. Place a queen.',
    '后续行无解，撤回皇后，释放这一列和两条对角线。|Later rows failed. Remove the queen and release its lines.'],
  sudoku: ['在行、列和小宫格中都没有冲突，填入数字。|Place a digit allowed by the row, column and box.',
    '此分支无解，清空格子再尝试。|The branch failed. Clear the cell and retry.'],
  maze: ['走入未访问的通道，把它加入当前路径。|Add this unvisited passage to the path.',
    '遇到死路，标记为 × 并回退一步。|Mark the dead end with × and step back.'],
}
