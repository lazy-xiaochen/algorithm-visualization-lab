import type { PracticeQuestion } from './types'

export const questionsPart3: PracticeQuestion[] = [
  // ===================== Stack (4) =====================
  {
    id: 'stack-1',
    topic: 'stack',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '你在开发一款画图软件的“撤销（Ctrl+Z）”和“重做（Ctrl+Y）”功能，每次撤销都必须恢复**最近一次**的操作。最合适的数据结构组合是？|You are building Undo (Ctrl+Z) and Redo (Ctrl+Y) in a drawing app where Undo always reverses the most recent action. What fits best?',
    options: [
      '两个栈（撤销栈 + 重做栈）|Two stacks (an Undo stack + a Redo stack)',
      '一个先进先出队列|One FIFO queue',
      '一个无向图|An undirected graph',
      '一个最小生成树|A minimum spanning tree',
    ],
    answerIndex: 0,
    explanation: '新操作压入撤销栈；撤销时从撤销栈顶弹出并压入重做栈；重做时再弹回撤销栈！完美契合 LIFO！|Push new actions to Undo stack; Undo pops to Redo stack; Redo pops back—pure LIFO!',
  },
  {
    id: 'stack-2',
    topic: 'stack',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '空栈依次执行：`push(1), push(2), pop(), push(3), push(4), pop()`。此时栈顶元素和栈内元素总数分别是？|An empty stack executes `push(1), push(2), pop(), push(3), push(4), pop()`. What are the top element and stack size now?',
    options: [
      '栈顶 3，共 2 个元素|Top 3, size 2',
      '栈顶 1，共 2 个元素|Top 1, size 2',
      '栈顶 4，共 3 个元素|Top 4, size 3',
      '栈顶 3，共 3 个元素|Top 3, size 3',
    ],
    answerIndex: 0,
    explanation: '[1] → [1,2] → pop 2 得 [1] → [1,3] → [1,3,4] → pop 4 得 [1, 3]，栈顶为 3，共 2 个元素！|[1]→[1,2]→[1]→[1,3]→[1,3,4]→[1,3]: top is 3, size is 2.',
  },
  {
    id: 'stack-3',
    topic: 'stack',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 Python 括号校验函数对 `"((("` 居然返回了 `True`！缺少了哪一步判断？|This Python bracket checker returns `True` for `"((("`! What check is missing?',
    code: {
      language: 'Python',
      snippet: `def valid(s):
    st = []
    for ch in s:
        if ch == '(': st.append(ch)
        elif ch == ')':
            if not st: return False
            st.pop()
    return True   # Bug!`,
    },
    options: [
      '最后必须返回 `len(st) == 0`，否则未闭合的左括号会蒙混过关|Must return `len(st) == 0` so unclosed opening brackets are rejected',
      '应该用 queue 代替 stack|Should use a queue',
      '遇到 `(` 时应该 pop|Should pop on `(`',
      '空字符串应该返回 False|Empty string should return False',
    ],
    answerIndex: 0,
    explanation: '字符串扫完只说明“右括号没有多余”，但左括号可能还剩一堆留在栈里！必须 `return len(st) == 0`。|Finishing the loop only ensures no extra `)`; you must also verify no unmatched `(` remain in the stack.',
  },
  {
    id: 'stack-4',
    topic: 'stack',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '单调栈解决“找出数组中每个元素右边第一个比它大的数”，内层有个 `while` 循环不断出栈，为什么总时间复杂度依然是 **O(n)** 而不是 O(n²)？|Why is a monotonic stack ("next greater element") O(n) overall despite having a `while` loop nested inside a `for` loop?',
    options: [
      '因为每个元素最多入栈 1 次、出栈 1 次，摊还总操作数不超过 2n|Every element is pushed at most once and popped at most once — at most 2n stack ops total',
      '因为 while 循环最多只执行 1 次|Because the while loop runs at most once per step',
      '因为数组会自动变有序|Because the array becomes sorted',
      '因为栈每次弹出都能跳过一半元素|Because popping halves the array',
    ],
    answerIndex: 0,
    explanation: '摊还分析的经典典范：尽管某一步 `while` 可能一口气弹出 10 个元素，但弹掉的再也不会回来！整个过程最多 n 入栈 + n 出栈 = O(n)！|Amortized analysis: each item enters and leaves the stack at most once → ≤ 2n total ops = O(n)!',
  },

  // ===================== Queue (4) =====================
  {
    id: 'queue-1',
    topic: 'queue',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '高并发秒杀系统收到 10 万个下单请求，后端数据库每秒只能处理 5000 单，需要用缓冲区把请求按到达先后削峰填谷。最核心的模型是？|A flash-sale server buffers 100k bursts so the DB processes orders fairly in arrival order. Which data structure models this?',
    options: [
      '先进先出队列（FIFO Queue）|FIFO Queue',
      '后进先出栈（Stack）|LIFO Stack',
      '二叉搜索树|Binary Search Tree',
      '选择排序|Selection Sort',
    ],
    answerIndex: 0,
    explanation: '消息队列（如 Kafka/RabbitMQ）底层核心就是 FIFO 队列，确保公平按序消费、异步削峰。|Message queues are FIFO queues ensuring fair sequential processing under traffic spikes.',
  },
  {
    id: 'queue-2',
    topic: 'queue',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '容量为 4 的循环队列，当前 `head = 2`, `size = 3`（元素分布在下标 2, 3, 0）。再入队一个新元素 `99`，它会写进哪个下标？|In a capacity-4 circular queue with `head = 2` and `size = 3` (occupying indices 2, 3, 0), which index receives the next enqueued item `99`?',
    options: ['下标 0|Index 0', '下标 1|Index 1', '下标 2|Index 2', '下标 4|Index 4'],
    answerIndex: 1,
    explanation: '队尾写入公式：`tail = (head + size) % cap = (2 + 3) % 4 = 1`！刚好填满最后一块空位下标 1。|`tail = (head + size) % cap = (2 + 3) % 4 = 1`, filling the final empty slot.',
  },
  {
    id: 'queue-3',
    topic: 'queue',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 Python BFS 在处理 20 万节点时慢得像蜗牛，只改 2 行就能快上百倍，该怎么改？|This Python BFS crawls on 200k nodes; changing 2 lines speeds it up 100x. What is the fix?',
    code: {
      language: 'Python',
      snippet: `q = [start]
while q:
    u = q.pop(0)      # 性能黑洞！
    for v in adj[u]:
        q.append(v)`,
    },
    options: [
      '把普通列表 `list` 换成 `collections.deque`，并用 `q.popleft()` 实现 O(1) 出队|Switch `list` to `collections.deque` and use O(1) `q.popleft()`',
      '把 `q.append(v)` 改成 `q.insert(0, v)`|Change append to insert(0, v)',
      '把 `while q:` 改成 `for u in q:`|Change while to for',
      '把 `q.pop(0)` 改成 `q.pop()`（注意这会变成 DFS）|Change to q.pop() (turns into DFS)',
    ],
    answerIndex: 0,
    explanation: '`list.pop(0)` 每次出队都要把后面几十万个元素集体左移一格（O(n)），总耗时直接爆炸成 O(n²)！换成 `deque.popleft()` 立刻回到 O(1)！|`list.pop(0)` shifts the entire list in O(n) → O(n²) total! `deque.popleft()` restores O(1).',
  },
  {
    id: 'queue-4',
    topic: 'queue',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '循环队列相比“只让 `head++` 不取模的普通数组队列”，最大的优势是什么？|What is the key advantage of a circular queue over a linear array queue that only increments `head++`?',
    options: [
      '通过取模复用队首前面已释放的槽位，避免“假溢出”浪费内存|Reuses freed slots at the front via modulo arithmetic, preventing false overflow and wasted RAM',
      '能把入队从 O(n) 降到 O(1)|Speeds up enqueue from O(n) to O(1)',
      '可以自动把元素按大小排序|Automatically sorts elements',
      '不需要知道队列容量|Doesn’t need a capacity',
    ],
    answerIndex: 0,
    explanation: '普通 `head++` 数组队列出队 1000 次后，前面 1000 格再也用不到；循环队列用 `% cap` 首尾相接循环复用，定长内存就能跑无限次进出队！|Modulo wrap-around reuses freed front slots indefinitely within fixed memory.',
  },

  // ===================== Linked List (4) =====================
  {
    id: 'list-1',
    topic: 'list',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: 'LRU（最近最少使用）缓存需要把“刚被访问的节点”瞬间从队列中间抽出来挪到最前面，同时快速淘汰最末尾的旧节点。配合哈希表，底层最经典的结构是？|An LRU cache must yank an accessed entry from the middle to the front in O(1) and evict the tail in O(1). Paired with a hash map, which structure is standard?',
    options: [
      '双向链表（O(1) 摘除与头插）|Doubly linked list (O(1) unlink & move-to-head)',
      '普通静态数组|Plain static array',
      '最大堆|Max-heap',
      '邻接矩阵|Adjacency matrix',
    ],
    answerIndex: 0,
    explanation: '哈希表 O(1) 定位到链表节点指针，双向链表 O(1) 改写前后指针把节点摘下挪到表头——这就是面试高频王牌 LRU Cache！|Hash map finds the node in O(1); doubly linked list unlinks and prepends it in O(1).',
  },
  {
    id: 'list-2',
    topic: 'list',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '用快慢指针找单链表 `10 → 20 → 30 → 40 → 50 → NULL` 的中间节点：`slow` 和 `fast` 同从 `10` 出发，每轮 `slow` 走 1 步、`fast` 走 2 步，直到 `fast->next == NULL`。最终 `slow` 停在哪个值？|Slow/fast pointers start at `10` in `10→20→30→40→50→NULL` (slow +1, fast +2 until `fast.next == NULL`). Where does `slow` land?',
    options: ['20', '30', '40', '50'],
    answerIndex: 1,
    explanation: '初始 slow=10, fast=10；第 1 轮 slow=20, fast=30；第 2 轮 slow=30, fast=50（`fast->next == NULL` 停止），`slow` 精准停在正中间 30！|Round 1: slow=20, fast=30. Round 2: slow=30, fast=50 (`fast.next == null`) → lands on middle 30!',
  },
  {
    id: 'list-3',
    topic: 'list',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 C 语言反转链表代码运行后，只剩下一个孤零零的节点 1，后面整条链表全丢了！哪两行顺序写反了？|This C linked-list reversal drops the entire tail after node 1! Which two lines are in the wrong order?',
    code: {
      language: 'C',
      snippet: `ListNode *prev = NULL, *curr = head;
while (curr != NULL) {
    curr->next = prev;          // Line 1
    ListNode *nxt = curr->next; // Line 2
    prev = curr;
    curr = nxt;
}`,
    },
    options: [
      'Line 1 先覆盖了 `curr->next = prev`，导致 Line 2 读到的 `nxt` 成了 `prev`（NULL）！必须先把 Line 2 放 Line 1 前面|Line 1 overwrote `curr->next` before Line 2 saved it, so `nxt` became `prev` (NULL)! Swap Line 1 and Line 2',
      '`prev` 应该初始化为 `head`|`prev` should start at `head`',
      '最后应该返回 `curr` 而不是 `prev`|Should return `curr` instead of `prev`',
      'while 条件应该写成 `curr->next != NULL`|Loop should check `curr->next != NULL`',
    ],
    answerIndex: 0,
    explanation: '链表口诀：**先存后路 `nxt = curr->next`，再断旧绳 `curr->next = prev`**！顺序一反，原链表立刻断链丢失。|Always save `nxt = curr->next` BEFORE overwriting `curr->next = prev`!',
  },
  {
    id: 'list-4',
    topic: 'list',
    kind: 'complexity',
    difficulty: 'easy',
    prompt: '在链表题中引入“虚拟头节点（Dummy Head）”的主要好处是？|What is the main benefit of using a dummy head node in linked-list algorithms?',
    options: [
      '统一头节点和普通节点的插入/删除逻辑，省去繁琐的 `if (head == NULL)` 特判|Unifies head and interior insert/delete logic, eliminating special-case `head` bugs',
      '能把链表按索引查找从 O(n) 加速到 O(1)|Speeds up index lookup to O(1)',
      '能自动检测链表中是否存在环|Automatically detects cycles',
      '能让链表占用的内存减半|Cuts memory usage in half',
    ],
    answerIndex: 0,
    explanation: '挂上 Dummy 哨兵后，原表头就变成了普通节点的后继，删除表头或合并有序链表时一套代码通吃，大幅降低空指针 Bug！|A dummy node turns the real head into an ordinary next-node, drastically reducing edge-case bugs.',
  },

  // ===================== BST (4) =====================
  {
    id: 'tree-1',
    topic: 'tree',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '电商后台维护动态变动的商品价格集合，既要快速插入/删除新价格，又要随时支持“按价格从小到大列出 100~300 元区间的所有商品”。相比哈希表，平衡 BST 的核心优势是？|An e-commerce price index needs fast inserts/deletes AND ordered range queries ("all prices between 100 and 300"). Why does a balanced BST beat a hash table here?',
    options: [
      'BST 天然维护有序结构，中序遍历可高效做区间查询与前驱/后继查找，而哈希表是无序的|A BST maintains sorted order for range queries and predecessor/successor lookups, whereas hash tables are unordered',
      'BST 单个查找比哈希表 O(1) 更快|BST lookup is faster than O(1) hashing',
      '哈希表不支持删除元素|Hash tables cannot delete items',
      'BST 不占用任何指针内存|BST uses no pointers',
    ],
    answerIndex: 0,
    explanation: '哈希表只支持精确等值匹配 `==`；一旦需求出现“范围查询 / 排名 / 最接近的值”，有序树结构（平衡 BST / B+ 树）就是绝对主力！|Hash tables handle exact keys only; ordered range queries require balanced BSTs or B+ trees.',
  },
  {
    id: 'tree-2',
    topic: 'tree',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '向一棵空 BST 依次插入 `[10, 5, 15, 3, 7]`，然后对这棵树做**中序遍历（左 → 根 → 右）**，输出的序列是？|Insert `[10, 5, 15, 3, 7]` into an empty BST. What does an in-order traversal (Left → Root → Right) output?',
    options: [
      '10, 5, 3, 7, 15',
      '3, 5, 7, 10, 15',
      '3, 7, 5, 15, 10',
      '15, 10, 7, 5, 3',
    ],
    answerIndex: 1,
    explanation: '任何合法 BST 的中序遍历必然输出**严格升序序列** `3, 5, 7, 10, 15`！选项 A 是前序，选项 C 是后序。|In-order traversal of ANY valid BST always yields keys in ascending order: `3, 5, 7, 10, 15`.',
  },
  {
    id: 'tree-3',
    topic: 'tree',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段校验合法 BST 的 Python 代码对树 `根=10, 左=5, 右=15, 且 5 的右孩子=12` 竟然误判成了 `True`！为什么？|This Python BST validator falsely returns `True` for root=10, left=5, right=15, and 5’s right child = 12! Why?',
    code: {
      language: 'Python',
      snippet: `def is_bst(node):
    if not node: return True
    if node.left and node.left.val >= node.val: return False
    if node.right and node.right.val <= node.val: return False
    return is_bst(node.left) and is_bst(node.right)`,
    },
    options: [
      '只检查了直接父子关系！12 虽大于 5，但它位于 10 的左子树里却大于 10，必须向下传递 `(lo, hi)` 上下界约束|It only checks immediate children! 12 > 5 locally, yet violates being in 10’s left subtree — must pass `(lo, hi)` bounds down',
      '应该把 `and` 改成 `or`|Should change `and` to `or`',
      '空节点应该返回 `False`|Empty node should return `False`',
      'BST 允许左子树里出现大于根的值|BSTs allow larger values in the left subtree',
    ],
    answerIndex: 0,
    explanation: '这是面试最经典坑题！BST 要求**整棵左子树**所有后代都 `< root.val`。正确做法是 `is_bst(node, lo, hi)` 检查 `lo < node.val < hi`。|Every descendant in the left subtree must stay `< root.val`; pass `(lo, hi)` bounds through recursion!',
  },
  {
    id: 'tree-4',
    topic: 'tree',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '把 10,000 个已经按升序排好的数字 `[1, 2, 3, ..., 10000]` 依次插入一棵**普通（非平衡）BST**，此时查找 `10000` 的时间复杂度退化为？|Inserting `[1, 2, ..., 10000]` in ascending order into a plain (unbalanced) BST degrades lookup of `10000` to what complexity?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answerIndex: 2,
    explanation: '每个新数都比前一个大，全都挂在右孩子上，树退化成一条高 10,000 的单链表！这就是为什么工程中必须用 AVL 或红黑树自动平衡。|Sorted insertion turns an unbalanced BST into a right-skewed chain of height n → O(n) lookup!',
  },

  // ===================== Binary Heap (4) =====================
  {
    id: 'heap-1',
    topic: 'heap',
    kind: 'scenario',
    difficulty: 'medium',
    prompt: '流式日志系统持续涌入 1 亿条请求耗时，内存放不下全部数据，你只想实时维护“耗时最长的 Top 100 慢请求”。最优方案是？|A stream sends 100M latencies (too big for RAM) and you must track the Top 100 slowest requests live. What is optimal?',
    options: [
      '维护一个大小为 100 的**小顶堆**（堆顶是第 100 慢的门槛，新值更大就替换堆顶）|Keep a size-100 **min-heap** (root is the 100th slowest gatekeeper; replace if larger)',
      '把 1 亿条全存数组里做快排|Store all 100M items and QuickSort',
      '维护一个大小为 100 的栈|Keep a size-100 stack',
      '维护一个大小为 100 的大顶堆|Keep a size-100 max-heap',
    ],
    answerIndex: 0,
    explanation: '找“最大 Top-K”用**小顶堆**！堆顶正好是当前前 100 名里的守门员（最小值），新来的如果连守门员都打不过就直接丢掉，O(1) 判定、O(K) 极省内存！|Top-K largest uses a size-K **min-heap** as gatekeeper: O(n log K) time and O(K) memory!',
  },
  {
    id: 'heap-2',
    topic: 'heap',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '在 0-based 数组表示的二叉堆中，下标为 `5` 的节点，它的父节点下标和左孩子下标分别是？|In a 0-indexed binary heap array, what are the parent index and left-child index of node `5`?',
    options: [
      '父下标 2，左孩子下标 11|Parent 2, left child 11',
      '父下标 2，左孩子下标 10|Parent 2, left child 10',
      '父下标 3，左孩子下标 11|Parent 3, left child 11',
      '父下标 1，左孩子下标 10|Parent 1, left child 10',
    ],
    answerIndex: 0,
    explanation: '0-based 堆下标公式：父 `(i - 1) // 2 = (5 - 1) // 2 = 2`，左孩子 `2*i + 1 = 11`，右孩子 `2*i + 2 = 12`！|0-indexed formulas: parent `(5 - 1) // 2 = 2`, left child `2 * 5 + 1 = 11`.',
  },
  {
    id: 'heap-3',
    topic: 'heap',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '同学用 Python 标准库 `heapq` 想每次弹出**最大值**，写了下面代码，结果弹出的却是 `1`！怎么用 `heapq` 优雅实现大顶堆？|This Python `heapq` snippet pops `1` instead of the max `9`. How do you make a max-heap with `heapq`?',
    code: {
      language: 'Python',
      snippet: `import heapq
h = []
for x in [3, 9, 1, 7]:
    heapq.heappush(h, x)
print(heapq.heappop(h))   # 输出 1 而不是 9！`,
    },
    options: [
      '入堆存相反数 `-x`，出堆再取负 `-heapq.heappop(h)`|Push negated `-x` and negate back `-heapq.heappop(h)` on pop',
      '把 `heappop` 改成 `h.pop()`|Use `h.pop()` instead',
      '给 `heappush` 传第三个参数 `reverse=True`|Pass `reverse=True` to `heappush`',
      '先调用 `h.reverse()`|Call `h.reverse()` first',
    ],
    answerIndex: 0,
    explanation: 'Python `heapq` 只有小顶堆！存 `-x` 后，原本最大的 `9` 变成最小的 `-9` 稳坐堆顶，弹出取负即得 `9`。|Python’s `heapq` is min-only; negating values turns largest into smallest at index 0.',
  },
  {
    id: 'heap-4',
    topic: 'heap',
    kind: 'complexity',
    difficulty: 'easy',
    prompt: '关于二叉大顶堆中的第二大元素，它一定位于数组的哪个位置？|In a max-heap with ≥ 3 distinct elements, where MUST the second-largest element be located?',
    options: [
      '一定在下标 1 或下标 2（根的直接左孩子或右孩子）|At index 1 or index 2 (one of the root’s direct children)',
      '一定在下标 1|Always at index 1',
      '一定在数组最末尾|Always at the last index',
      '可能出现在任意叶子节点|Could be at any leaf',
    ],
    answerIndex: 0,
    explanation: '除了根节点外，第二大元素比其他任何节点都大，绝不可能屈居于比它小的节点之下，因此必然是根的直接孩子（下标 1 或 2）！|No node other than the root is larger than the 2nd largest, so it must sit directly under the root (index 1 or 2).',
  },

  // ===================== Union-Find (4) =====================
  {
    id: 'union-1',
    topic: 'union',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '社交 App 不断新增“A 和 B 成为好友”的关系（只加不删），运营想随时秒查“任意两个用户是否处在同一个好友连通圈”，并统计总圈子数。最轻快的结构是？|A social app adds friendships dynamically and frequently asks whether two users belong to the same connected circle. Which structure is fastest?',
    options: [
      '并查集（Union-Find）|Union-Find (DSU)',
      '冒泡排序|Bubble sort',
      'Floyd 全源最短路|Floyd–Warshall',
      '双端队列|Deque',
    ],
    answerIndex: 0,
    explanation: '动态加边连通性与分量计数是并查集的拿手绝活，每次合并和查询接近 O(1)！|Dynamic connectivity and component counting are Union-Find’s exact specialty in near O(1).',
  },
  {
    id: 'union-2',
    topic: 'union',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '初始 `parent = [0, 0, 1, 2, 3]`（一条长链 4→3→2→1→0）。执行一次**带路径压缩**的 `find(4)` 后，`parent` 数组会变成什么？|Given chain `parent = [0, 0, 1, 2, 3]` (4→3→2→1→0), what is `parent` after ONE `find(4)` with full path compression?',
    options: [
      '[0, 0, 0, 0, 0]',
      '[0, 0, 1, 2, 0]',
      '[0, 1, 2, 3, 4]',
      '[4, 4, 4, 4, 4]',
    ],
    answerIndex: 0,
    explanation: '递归寻根 `find(4)→find(3)→find(2)→find(1)→0`，回溯途中把 1、2、3、4 的父亲全改写成了根节点 0，整条链瞬间拍平成 `[0, 0, 0, 0, 0]`！|Path compression rewrites every visited node’s parent straight to root 0 → `[0, 0, 0, 0, 0]`!',
  },
  {
    id: 'union-3',
    topic: 'union',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段 C 语言并查集 `union` 函数漏了一个致命细节，导致把两个大集合合并时把原来一整支子树都弄丢了！错在哪里？|This C `dsu_union` disconnects whole subtrees when merging two groups. What is the bug?',
    code: {
      language: 'C',
      snippet: `void dsu_union(int a, int b) {
    parent[a] = b;   // 致命错误！
}`,
    },
    options: [
      '直接修改了 `parent[a]` 而非根节点！必须先找老大 `int ra = find(a), rb = find(b);` 再让 `parent[ra] = rb`|Linked raw `a` instead of its root! Must find roots `ra = find(a), rb = find(b)` and link `parent[ra] = rb`',
      '应该写成 `parent[b] = a`|Should write `parent[b] = a`',
      '参数 a 和 b 必须用指针传递|Must pass pointers',
      '应该返回 `a + b`|Should return `a + b`',
    ],
    answerIndex: 0,
    explanation: '如果 `a` 原本归掌门 `ra` 管，直接把 `a` 改拜 `b` 会导致 `a` 与旧掌门 `ra` 彻底失联！合并永远是**“掌门挂掌门”**。|Linking raw `a` orphans `a`’s old root `ra`; always unite **roots** (`parent[find(a)] = find(b)`).',
  },
  {
    id: 'union-4',
    topic: 'union',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '同时开启“路径压缩”和“按秩/按大小合并”后，并查集单次操作的摊还时间复杂度 `O(α(n))` 在工程中实际有多快？|How fast is Union-Find’s amortized `O(α(n))` with both path compression and union by size/rank in practice?',
    options: [
      '在地球乃至宇宙原子数规模内 α(n) ≤ 4，实际等同于 O(1) 常数时间|For any practical n up to atoms in the universe, α(n) ≤ 4 — effectively O(1)',
      '和 O(n) 一样慢|As slow as O(n)',
      '比 O(n log n) 还要慢|Slower than O(n log n)',
      '约等于 O(√n)|Roughly O(√n)',
    ],
    answerIndex: 0,
    explanation: '反阿克曼函数 `α(n)` 增长极其缓慢，哪怕 `n = 10⁸⁰`，`α(n)` 依然不超过 4，堪称算法界最接近 O(1) 的奇迹！|The inverse Ackermann function stays ≤ 4 for every conceivable input size.',
  },

  // ===================== Prim (4) =====================
  {
    id: 'prim-1',
    topic: 'prim',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '园区有 30 栋楼，几乎任意两栋楼之间都能拉光纤（极其稠密的完全图），你想以最低总光纤成本把所有楼连通。哪个 MST 算法最契合这种稠密图？|A campus has 30 buildings where nearly every pair can be wired (a very dense graph). Which MST algorithm fits dense graphs best?',
    options: [
      '邻接矩阵版 Prim 算法（O(V²)，无需给 E 条边排序）|Adjacency-matrix Prim’s algorithm (O(V²), no edge sorting)',
      'Kruskal 算法|Kruskal’s algorithm',
      '深度优先搜索|DFS',
      '线性查找|Linear search',
    ],
    answerIndex: 0,
    explanation: '当边数 E ≈ V² 时，朴素 Prim 只需 O(V²)，避开了 Kruskal 对 O(V²) 条边排序的 O(V² log V) 开销！|On dense graphs (E ≈ V²), O(V²) array-based Prim beats Kruskal’s O(E log E).',
  },
  {
    id: 'prim-2',
    topic: 'prim',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '4 点无向图：0—1(3), 0—2(1), 1—2(2), 1—3(4), 2—3(5)。从 0 出发跑 Prim，第 2 条被加入最小生成树的边是？|Undirected graph: 0—1(3), 0—2(1), 1—2(2), 1—3(4), 2—3(5). Starting Prim at 0, what is the SECOND edge added to the MST?',
    options: ['0—1 (权 3)', '1—2 (权 2)', '1—3 (权 4)', '2—3 (权 5)'],
    answerIndex: 1,
    explanation: '第 1 条选 0—2(1)，树内={0,2}；跨界边有 0—1(3)、2—1(2)、2—3(5)，最短的是 1—2(2)！|1st edge: 0—2(1), tree={0,2}. Crossing edges: 0—1(3), 1—2(2), 2—3(5) → pick 1—2(2)!',
  },
  {
    id: 'prim-3',
    topic: 'prim',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '同学把 Dijkstra 改写成 Prim，只忘了改下面这一行，导致算出的总边权偏大！错在哪里？|Someone adapted Dijkstra into Prim but forgot to change one line, inflating MST cost. What is wrong?',
    code: {
      language: 'Python',
      snippet: `while pq:
    w, u = heapq.heappop(pq)
    if in_tree[u]: continue
    in_tree[u] = True
    total += w
    for v, ew in adj[u]:
        if not in_tree[v]:
            heapq.heappush(pq, (w + ew, v))   # Bug!`,
    },
    options: [
      '入堆写成了累计值 `w + ew`（那是 Dijkstra！），Prim 应该只压入单边权重 `(ew, v)`|Pushed cumulative `w + ew` (Dijkstra!); Prim must push just the single edge weight `(ew, v)`',
      '应该把 `total += w` 删掉|Should delete `total += w`',
      '应该用最大堆|Should use a max-heap',
      '初始起点不能是 0|Start vertex cannot be 0',
    ],
    answerIndex: 0,
    explanation: 'Prim 与 Dijkstra 的本质分水岭就是这一行：Prim 找离**整棵树**最近的单边 `ew`，Dijkstra 找离**起点**最近的累计距离 `d + ew`！|Prim minimizes single-edge weight `ew` to the tree; Dijkstra minimizes cumulative `d + ew` from the source.',
  },
  {
    id: 'prim-4',
    topic: 'prim',
    kind: 'complexity',
    difficulty: 'easy',
    prompt: '一棵包含 V 个顶点的连通无向图，它的任意一棵最小生成树（MST）必然恰好包含多少条边？|How many edges MUST any Minimum Spanning Tree of a connected V-vertex graph contain?',
    options: ['V 条|V', 'V - 1 条|V - 1', 'V + 1 条|V + 1', 'E / 2 条|E / 2'],
    answerIndex: 1,
    explanation: '树的充要性质：V 个顶点的无环连通图**恒定有且仅有 V − 1 条边**；少一条就不连通，多一条必成环！|Every tree on V vertices has strictly V − 1 edges.',
  },

  // ===================== Kruskal (4) =====================
  {
    id: 'kruskal-1',
    topic: 'kruskal',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '你手头有一份稀疏的候选修路报价清单（10,000 个村、只有 25,000 条候选边，直接以 `(u, v, cost)` 列表给出）。求最低总造价连通方案，写起来最顺手的是？|You have a sparse edge list of 10k villages and 25k `(u, v, cost)` road bids. Which MST algorithm is cleanest to implement?',
    options: [
      'Kruskal 算法（边排序 + 并查集）|Kruskal’s algorithm (sort edges + Union-Find)',
      'Floyd–Warshall',
      '冒泡排序',
      '数独回溯',
    ],
    answerIndex: 0,
    explanation: '输入本来就是稀疏边列表，Kruskal 连邻接表都不用建，直接按边权排序 + 并查集扫一遍即可，又快又省代码！|With an edge list directly available, Kruskal skips building adjacency lists: just sort and union!',
  },
  {
    id: 'kruskal-2',
    topic: 'kruskal',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '4 顶点无向图，边按权升序为：(A,B,1), (B,C,2), (A,C,3), (C,D,4), (A,D,5)。执行 Kruskal 时，哪一条边会被第一个**跳过**（因成环被拒绝）？|Sorted edges: (A,B,1), (B,C,2), (A,C,3), (C,D,4), (A,D,5). Which edge is the FIRST to be skipped due to forming a cycle?',
    options: ['(B, C, 2)', '(A, C, 3)', '(C, D, 4)', '(A, D, 5)'],
    answerIndex: 1,
    explanation: '先收录 (A,B,1) 和 (B,C,2) 后，A、B、C 三点已连通；接着轮到 (A,C,3) 时 `find(A) == find(C)` 会形成 A—B—C—A 环，第一个被拒绝！|After accepting (A,B) and (B,C), A and C are already connected, so (A,C,3) is rejected first.',
  },
  {
    id: 'kruskal-3',
    topic: 'kruskal',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 C 语言 `qsort` 边权比较函数在边权接近 `INT_MAX`（如 `+20亿` 和 `-20亿`）时会排序出错！怎么修最安全？|This C `qsort` comparator mis-sorts extreme weights near `INT_MAX` and `INT_MIN`. How do you fix it safely?',
    code: {
      language: 'C',
      snippet: `int cmp_edge(const void *a, const void *b) {
    return ((const Edge *)a)->w - ((const Edge *)b)->w;
}`,
    },
    options: [
      '改用无溢出比较：`return (wa > wb) - (wa < wb);`|Use overflow-safe comparison: `return (wa > wb) - (wa < wb);`',
      '把减号改成加号|Change minus to plus',
      '强转成 `char` 返回|Cast to `char`',
      'C 的 `qsort` 不能排结构体|C `qsort` cannot sort structs',
    ],
    answerIndex: 0,
    explanation: '两个 32 位 `int` 相减可能溢出回绕变号！`(wa > wb) - (wa < wb)` 只返回 `-1 / 0 / 1`，100% 免疫溢出！|Subtracting two 32-bit ints can overflow; `(wa > wb) - (wa < wb)` safely returns -1, 0, or +1.',
  },
  {
    id: 'kruskal-4',
    topic: 'kruskal',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '如果一张无向图中存在**负权边**（比如修某条桥政府倒贴钱），Kruskal 和 Prim 还能正确求出最小生成树吗？|If an undirected graph contains negative edge weights, do Kruskal and Prim still find the true Minimum Spanning Tree?',
    options: [
      '完全可以！MST 只关心边权的相对大小比较，不受负权边影响|Yes! Both rely only on relative weight ordering and work seamlessly with negative weights',
      '都不行，必须改用 Bellman–Ford|Neither works; must use Bellman–Ford',
      '只有 Prim 可以，Kruskal 不行|Only Prim works',
      '只有 Kruskal 可以，Prim 不行|Only Kruskal works',
    ],
    answerIndex: 0,
    explanation: '这是高频面试反转题！**最短路 Dijkstra 怕负权边，但 MST 的 Prim 和 Kruskal 完全不怕负权边**，因为给所有边同时加一个大常数 C，每棵生成树总权都只加 `(V-1)C`，最优树完全不变！|Unlike Dijkstra, both Prim and Kruskal work with negative weights because adding a constant C shifts every spanning tree’s weight identically by (V−1)C!',
  },
]
