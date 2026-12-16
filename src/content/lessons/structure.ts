import type { LessonDeepDive } from './types'

export const structureLessons: Record<'stack' | 'queue' | 'list' | 'tree' | 'heap' | 'union', LessonDeepDive> = {
  stack: {
    metaphor: {
      title: '一摞刚洗好的盘子：后放上去的，必须最先拿下来|A Stack of Clean Plates: Last One On, First One Off',
      story:
        '想象食堂阿姨往架子上摞盘子：新盘子只能叠在最顶上（入栈 `push`），你要拿盘子也只能从最顶上抽走（出栈 `pop`），绝不能从最底下硬抽！这种**后进先出（LIFO）**的规则看似受限，却是计算机的灵魂——Ctrl+Z 撤销、浏览器后退、括号匹配、甚至你写每一个递归函数，底层全是栈！|Picture stacking dinner plates: you can only add a plate to the top (`push`) and take one from the top (`pop`). This strict Last-In-First-Out (LIFO) discipline powers Ctrl+Z undo, browser Back history, bracket matching, and every recursive function call!',
    },
    intuition: [
      '初学者常问：“数组啥下标都能改，为什么还要发明一个只能碰栈顶的栈？”因为**约束带来安全与简洁**！把操作锁定在栈顶，进出都是纯粹的 **O(1)**，而且自动帮你记住“最近一次还没了结的任务”。|Why restrict access to just the top? Constraints guarantee O(1) push/pop and naturally track "the most recent unfinished task."',
      '记住栈的三大经典绝活：① **括号/标签匹配**（左括号入栈，右括号必须消掉栈顶）；② **DFS 与表达式求值**；③ **单调栈**（O(n) 秒杀“右边第一个比我大的数”）。|Three signature superpowers: bracket/tag matching, DFS & expression evaluation, and monotonic stacks ("next greater element" in O(n)).',
      '在 C 语言里，最快的栈根本不用链表，直接开一个数组 `int st[MAXN]` 配一个整数指针 `int top = 0`：`st[top++] = x` 入栈，`st[--top]` 出栈，快到极致！|In C, an array `st[MAXN]` plus `int top = 0` gives the fastest stack imaginable: `st[top++] = x` and `st[--top]`.',
    ],
    walkthrough: {
      input: '检查括号串 "([{}])" 是否合法|Validate bracket string "([{}])"',
      steps: [
        { label: '遇左括号入栈|Push Openers', detail: '依次读入 (、[、{，全部压栈 → 栈 = [(, [, {]。|Read (, [, { and push each → stack = [(, [, {].' },
        { label: '遇 } 消栈顶|Match }', detail: '读入 }，栈顶恰好是 {，完美配对弹出 → 栈 = [(, []。|Read }; top is { → match & pop! stack = [(, [].' },
        { label: '继续消栈|Clear Stack', detail: '读入 ] 消掉 [，读入 ) 消掉 (；扫描完毕且栈为空 → 合法！|] matches [, ) matches (; empty stack at end → valid!' },
      ],
    },
    invariant: '任意时刻，栈顶永远存放着“最后进入、且尚未被弹出处理”的那个元素。|The top of the stack always holds the most recently pushed, not-yet-popped element.',
    pitfalls: [
      {
        wrong: '对空栈直接执行 `pop()` 或读取 `top()`|Popping or peeking an empty stack',
        fix: '在括号匹配遇到多余右括号 `")"` 时栈就是空的！每次 `pop/peek` 前必先检查 `!empty`（或 `top > 0`）。|Always check `top > 0` (non-empty) before popping or peeking.',
      },
      {
        wrong: '括号遍历完忘了检查“栈是否为空”|Returning true at end-of-string without checking if the stack is empty',
        fix: '输入 `"((("` 遍历完也没报错，但栈里还剩 3 个未闭合左括号！最后必须 `return len(stack) == 0`。|An input like `"((("` never triggers a mismatch—always verify the stack is empty at the end!',
      },
      {
        wrong: 'C 数组栈忘记防上溢（`top >= MAXN`）|Ignoring stack overflow (`top >= MAXN`) in fixed C array stacks',
        fix: '写固定容量数组栈时，入栈前检查 `top < cap` 或动态 `realloc` 扩容。|Guard against `top >= cap` or resize dynamically in C.',
      },
    ],
    complexityNote:
      '入栈 `push`、出栈 `pop`、看栈顶 `peek` 全部为严格的 **O(1)**；存储 `n` 个元素占用 **O(n)** 空间。|`push`, `pop`, and `peek` are all **O(1)**; storing `n` elements takes **O(n)** space.',
    referenceCode: {
      Python: `def is_valid_brackets(s: str) -> bool:
    pair = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif ch in pair:
            if not stack or stack[-1] != pair[ch]:
                return False
            stack.pop()
    return len(stack) == 0`,
      C: `#include <stdbool.h>
#include <string.h>

bool is_valid_brackets(const char *s) {
    char st[1024];
    int top = 0;
    for (int i = 0; s[i] != '\\0'; i++) {
        char c = s[i];
        if (c == '(' || c == '[' || c == '{') {
            if (top >= 1024) return false;
            st[top++] = c;
        } else if (c == ')' || c == ']' || c == '}') {
            if (top == 0) return false;
            char open = st[--top];
            if ((c == ')' && open != '(') ||
                (c == ']' && open != '[') ||
                (c == '}' && open != '{')) return false;
        }
    }
    return top == 0;
}`,
      'C++': `#include <stack>
#include <string>
using namespace std;

bool isValidBrackets(const string& s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else {
            if (st.empty()) return false;
            char o = st.top(); st.pop();
            if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false;
        }
    }
    return st.empty();
}`,
      JavaScript: `function isValidBrackets(s) {
  const pair = { ')': '(', ']': '[', '}': '{' };
  const st = [];
  for (const c of s) {
    if ('([{'.includes(c)) st.push(c);
    else if (pair[c]) {
      if (!st.length || st.pop() !== pair[c]) return false;
    }
  }
  return st.length === 0;
}`,
    },
  },

  queue: {
    metaphor: {
      title: '奶茶店排队买单：先来的先取餐，新来的去队尾排着|Bubble-Tea Line: First Come, First Served',
      story:
        '队列（Queue）就是最讲武德的排队秩序：**先进先出（FIFO）**。新任务一律从队尾进入（`enqueue`），处理完一个就从队首放行下一个（`dequeue`）。BFS 逐层扩散、打印机任务队列、操作系统调度、消息队列 Kafka/RabbitMQ，全是它的身影！|A queue enforces strict fairness: First-In, First-Out (FIFO). New items join the tail (`enqueue`) and are served from the head (`dequeue`)—powering BFS, print spoolers, CPU scheduling, and message brokers.',
    },
    intuition: [
      '用普通数组实现队列有个经典痛点：每次从队首删掉 `a[0]`，如果把后面所有元素往前搬一格，会慢成 **O(n)**！怎么办？移动**队首下标 `head++`**，不搬元素！|Never shift elements on dequeue (O(n))! Advance a `head` index instead for O(1) pops.',
      '光让 `head++` 往右跑，数组前半段空出来的空间就浪费了。聪明工程师把数组首尾相接弯成一个圈——**循环队列（Circular Queue）**，下标用 `(idx + 1) % cap` 绕回开头，零浪费且永远 O(1)！|Wrap indices around with `(idx + 1) % cap` to form a **Circular Queue**—reusing freed slots in O(1) with zero wasted memory!',
      '在 Python 中请永远用标准库 `collections.deque`（双端队列），两头进出都是纯 O(1)。|In Python, always use `collections.deque` for O(1) `append` and `popleft`.',
    ],
    walkthrough: {
      input: '容量为 3 的循环队列：依次入队 10、20，出队 1 次，再入队 30、40|Capacity-3 circular queue: enqueue 10, 20; dequeue; enqueue 30, 40',
      steps: [
        { label: '入队 10, 20|Enqueue 10, 20', detail: 'buf=[10, 20, _]，head=0, size=2。|buf=[10, 20, _], head=0, size=2.' },
        { label: '出队 10|Dequeue 10', detail: '取出 buf[0]=10，head 移到 1，size=1（不搬动 20！）。|Return 10, advance head=1, size=1 (no shifting!).' },
        { label: '绕回入队 30, 40|Wrap Around', detail: '30 写入下标 2；40 通过 (head+size)%3 = 0 绕回复用下标 0 → 队列满 [40, 20, 30]！|30 goes to slot 2; 40 wraps to slot 0 via modulo → full queue!' },
      ],
    },
    invariant: '队列中元素严格按照入队时间先后排列，最先入队的未处理元素始终位于队首 `head`。|Elements remain strictly ordered by arrival time, with the oldest unserved item at `head`.',
    pitfalls: [
      {
        wrong: '在 JS 里用 `arr.shift()` 或 Python 里用 `list.pop(0)` 做大数据队列|Using `arr.shift()` or `list.pop(0)` for large queues',
        fix: '它们都是 O(n)！数据到 10 万条时直接超时。请用 `deque`（Python）或手写 `head` 指针 / 循环队列。|Both are O(n) and stall on 100k items—use `deque` or an index/circular queue.',
      },
      {
        wrong: '循环队列同时用 `head == tail` 表示“空”和“满”，导致分不清状态|Using `head == tail` for both empty and full without a `size` counter',
        fix: '最不易出错的办法是**额外维护一个 `size` 计数变量**：`size == 0` 为空，`size == cap` 为满，再也不会晕头！|Track an explicit `size` counter: `size == 0` is empty, `size == cap` is full—zero ambiguity!',
      },
      {
        wrong: '对空队列执行出队操作|Dequeuing from an empty queue',
        fix: '出队前必先检查 `size > 0`（或 `head < tail`）。|Always verify `size > 0` before dequeuing.',
      },
    ],
    complexityNote:
      '循环队列或双端队列的入队、出队、查队首均为 **O(1)**；存储 `n` 个元素占 **O(n)** 空间。|Enqueue, dequeue, and front peek are all **O(1)**; storage is **O(n)**.',
    referenceCode: {
      Python: `from collections import deque

def demo_queue():
    q = deque()
    q.append(10)          # 队尾入队 O(1)
    q.append(20)
    first = q.popleft()   # 队首出队 O(1) -> 10
    q.append(30)
    return first, list(q) # (10, [20, 30])`,
      C: `#include <stdbool.h>
#define CAP 128

typedef struct {
    int data[CAP];
    int head, size;
} CircularQueue;

void q_init(CircularQueue *q) { q->head = 0; q->size = 0; }

bool q_push(CircularQueue *q, int x) {
    if (q->size == CAP) return false;
    int tail = (q->head + q->size) % CAP;
    q->data[tail] = x;
    q->size++;
    return true;
}

bool q_pop(CircularQueue *q, int *out) {
    if (q->size == 0) return false;
    *out = q->data[q->head];
    q->head = (q->head + 1) % CAP;
    q->size--;
    return true;
}`,
      'C++': `#include <queue>
using namespace std;

int demoQueue() {
    queue<int> q;
    q.push(10);
    q.push(20);
    int first = q.front();
    q.pop();
    return first;
}`,
      JavaScript: `class ArrayQueue {
  constructor() { this.buf = []; this.head = 0; }
  push(x) { this.buf.push(x); }
  pop() { return this.head < this.buf.length ? this.buf[this.head++] : undefined; }
  get size() { return this.buf.length - this.head; }
}`,
    },
  },

  list: {
    metaphor: {
      title: '寻宝线索纸条：每张纸条写着宝物和“下一张藏在哪儿”|A Treasure Hunt Chain: Each Clue Points to the Next Hiding Spot',
      story:
        '数组像一整排连号的电影院座位，想在中间插个座得把后面所有人全往后挪；链表则像**寻宝游戏**：每个节点（纸条）随便散落在内存任意角落，只要记着自己的值 `val` 和指向下一张纸条的地址 `next`。想在中间插队或删人？只需改两根指针的指向，**O(1) 搞定，完全不用搬动其他人**！|Arrays sit in contiguous seats so inserting in the middle shifts everyone. A linked list scatters nodes anywhere in memory, linked by `next` pointers—inserting or deleting just rewires two pointers in O(1)!',
    },
    intuition: [
      '链表的核心权衡非常清晰：**增删快（已知前驱时 O(1)），但不能“秒跳第 k 个”（随机访问 O(n)）**，因为必须从 `head` 顺着线索一张张找过去。|Core tradeoff: O(1) splice/remove once you have the predecessor, but O(n) lookup by index.',
      '写链表题有两大“降维神器”技巧：① **虚拟头节点（Dummy Node）**——在 `head` 前面假装挂一个哨兵，从此删除/插入头节点再也不用写一堆 `if (head == NULL)` 特判！② **快慢双指针**——秒杀找中点、找倒数第 k 个、Floyd 判环！|Two killer patterns: a **dummy head node** (eliminating head-edge-case bugs) and **fast/slow pointers** (midpoint, k-th from end, cycle detection).',
      '记住链表指针改写的铁律：**先保住后路（保存 `next`），再断旧绳！**一旦先改了 `curr->next` 却没存原后继，后面的整条链子就永远丢失（在 C 里还会造成内存泄漏）！|Golden rule: ALWAYS save `next = curr->next` BEFORE rewiring `curr->next`, or you drop the rest of the list!',
    ],
    walkthrough: {
      input: '原地反转链表：1 → 2 → 3 → NULL|Reverse linked list in-place: 1 → 2 → 3 → NULL',
      steps: [
        { label: '初始化|Init', detail: 'prev = NULL, curr = 1。|prev = NULL, curr = 1.' },
        { label: '翻转节点 1|Flip 1', detail: '先存 nxt = 2；改 1->next = NULL；推进 prev=1, curr=2。|Save nxt=2; set 1->next=NULL; advance prev=1, curr=2.' },
        { label: '翻转 2 与 3|Flip 2 & 3', detail: '2->next = 1，再 3->next = 2；当 curr == NULL 时，prev 正是新表头 3 → 3→2→1→NULL！|Flip 2→1 and 3→2; when curr is NULL, prev=3 is the new head!' },
      ],
    },
    invariant: '反转循环每次开始前，`prev` 指向已完全反转好的前半段表头，`curr` 指向尚未反转的后半段表头，两段之间不丢任何节点。|At every iteration, `prev` heads the reversed prefix and `curr` heads the remaining suffix with zero lost nodes.',
    pitfalls: [
      {
        wrong: '在 C 中直接访问 `curr->next->val` 却没检查 `curr != NULL && curr->next != NULL`|Dereferencing `curr->next->val` without null-checking both pointers',
        fix: '空指针解引用在 C 里直接触发段错误（Segmentation Fault）！双指针步进时务必先判空。|Always check `curr != NULL && curr->next != NULL` before dereferencing in C.',
      },
      {
        wrong: '修改 `curr->next` 前忘记用临时变量保存旧的 `curr->next`|Overwriting `curr->next` before saving it in `next`',
        fix: '永远按四步口诀：`nxt = curr->next; curr->next = prev; prev = curr; curr = nxt;`。|Follow the 4-line ritual: save `nxt`, flip `curr->next`, advance `prev`, advance `curr`.',
      },
      {
        wrong: '在 C 语言删除节点后忘记 `free(target)`|Deleting a node in C without calling `free(target)`',
        fix: '记得先存 `Node *old = target;`，断开指针后再 `free(old);`，养成零内存泄漏的好习惯。|Save the removed pointer, unlink it, then `free(old)` cleanly.',
      },
    ],
    complexityNote:
      '头插、头删及已知前驱的删改均为 **O(1)**；按位置查找或遍历反转需要 **O(n)** 时间、**O(1)** 额外空间。|Head insert/delete and known-predecessor splice are **O(1)**; search or in-place reversal takes **O(n)** time and **O(1)** extra space.',
    referenceCode: {
      Python: `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def reverse_list(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next      # 1. 先保住后路
        curr.next = prev     # 2. 反转指针
        prev = curr          # 3. 推进 prev
        curr = nxt           # 4. 推进 curr
    return prev`,
      C: `#include <stdlib.h>

typedef struct ListNode {
    int val;
    struct ListNode *next;
} ListNode;

ListNode *reverse_list(ListNode *head) {
    ListNode *prev = NULL;
    ListNode *curr = head;
    while (curr != NULL) {
        ListNode *nxt = curr->next; /* 1. 保存后继 */
        curr->next = prev;          /* 2. 翻转指针 */
        prev = curr;                /* 3. 推进 prev */
        curr = nxt;                 /* 4. 推进 curr */
    }
    return prev;
}`,
      'C++': `struct ListNode {
    int val;
    ListNode* next;
};

ListNode* reverseList(ListNode* head) {
    ListNode *prev = nullptr, *curr = head;
    while (curr) {
        ListNode* nxt = curr->next;
        curr->next = prev;
        prev = curr;
        curr = nxt;
    }
    return prev;
}`,
      JavaScript: `function reverseList(head) {
  let prev = null, curr = head;
  while (curr) {
    const nxt = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nxt;
  }
  return prev;
}`,
    },
  },

  tree: {
    metaphor: {
      title: '给二分查找安上动态枝干：左边的都比我小，右边的都比我大|Dynamic Binary Search on Branches: Smaller Left, Larger Right',
      story:
        '有序数组虽然能 O(log n) 二分查找，但每次插入一个新数字都要把后面半个数组整体搬家（O(n)）。二叉搜索树（BST）把二分查找的决策树直接固化成了一棵树：每个节点都立下家规——**整棵左子树所有值都 < 自己，整棵右子树所有值都 > 自己**！于是查数、插数、删数全都顺着枝干一路往下走，不需要搬动任何其他数据！|Sorted arrays allow O(log n) search but O(n) inserts. A Binary Search Tree (BST) turns binary search into a live tree where every node’s entire left subtree is smaller and entire right subtree is larger—making lookup AND insert fast!',
    },
    intuition: [
      'BST 有一个极其优美的性质：**对 BST 做中序遍历（左 → 根 → 右），得到的输出天然是从小到大严格排好序的！**这也是判断一棵树是不是合法 BST 的经典方法。|An **in-order traversal (Left → Root → Right)** of any valid BST produces all keys in sorted ascending order!',
      'BST 最大的隐患是**长歪成“独木棍”**：如果你把已经排好序的 `1, 2, 3, 4, 5, 6` 依次插进普通 BST，每个数都挂在右边，树高退化成 `n`，查找立刻从 O(log n) 暴跌成 O(n)！|Inserting already-sorted keys `1, 2, 3, 4, 5` into a plain BST skews it into a linked list of height `n`, degrading search to O(n)!',
      '正是为了解决“长歪”问题，才诞生了 **AVL 树** 和 **红黑树**（C++ `std::map`、Java `TreeMap`、Linux 内核调度器的底层核心），通过旋转自动维持树高在 O(log n)！|Self-balancing trees like AVL and Red-Black Trees fix skewing via rotations, keeping height O(log n).',
    ],
    walkthrough: {
      input: '向空 BST 依次插入 [8, 4, 12, 6]，再查找 6|Insert [8, 4, 12, 6] into empty BST, then search 6',
      steps: [
        { label: '插入 8, 4, 12|Insert 8, 4, 12', detail: '8 成根；4<8 挂左；12>8 挂右。|8 becomes root; 4 goes left; 12 goes right.' },
        { label: '插入 6|Insert 6', detail: '6 < 8 往左到 4；6 > 4 往右遇空位，挂成 4 的右孩子！|6 < 8 → go left to 4; 6 > 4 → attach as right child of 4!' },
        { label: '查找 6|Search 6', detail: '8→(小,左)→4→(大,右)→6 命中！只走了树高 3 步。|8 → left to 4 → right to 6 → hit in 3 steps!' },
      ],
    },
    invariant: '对树中任意节点 `x`，其**整棵**左子树中所有键均 `< x.key`，其**整棵**右子树中所有键均 `> x.key`（不仅是直接左右孩子！）。|For EVERY node `x`, ALL keys in its entire left subtree are `< x.key`, and ALL keys in its entire right subtree are `> x.key`.',
    pitfalls: [
      {
        wrong: '校验合法 BST 时只检查 `left.val < root.val < right.val`|Validating a BST by only checking immediate children `left.val < root.val < right.val`',
        fix: '经典陷阱！如果根是 10，左子是 5，但 5 的右孙子是 **12**，局部看 `5 < 12` 合法，但 12 跑到 10 的左子树里已经违规！校验必须向下传递 `(lo, hi)` 区间上下界。|Pass `(minBound, maxBound)` ranges down recursion—checking immediate children misses deep violations!',
      },
      {
        wrong: '以为 BST 查找永远是 O(log n)|Assuming plain BST lookup is always O(log n)',
        fix: '普通 BST 只有平衡时才是 O(log n)，有序插入会退化成 O(n)！面试答复杂度务必写 **O(h)**（平均 O(log n)，最坏 O(n)）。|Plain BST operations are **O(h)**—O(log n) balanced, O(n) worst-case skewed.',
      },
      {
        wrong: '在 C 中写插入函数只传 `TreeNode *root` 却忘了返回新根（或传二级指针）|Passing `TreeNode *root` by value in C without returning the updated pointer',
        fix: '空树插入新根时，函数内改形参 `root = new_node` 不会影响外面的实参！必须 `return root;` 接住返回值，或传 `TreeNode **root`。|Return the new `TreeNode*` from `insert` (or pass `TreeNode **`) so empty-tree insertion updates the caller.',
      },
    ],
    complexityNote:
      '查找、插入、删除时间复杂度均为 **O(h)**（`h` 为树高：平衡时 O(log n)，最坏退化链时 O(n)）；存储 n 个节点占 **O(n)** 空间。|Search, insert, and delete take **O(h)** time (O(log n) balanced, O(n) skewed); storage is **O(n)**.',
    referenceCode: {
      Python: `class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def bst_insert(root, x):
    if root is None:
        return TreeNode(x)
    if x < root.val:
        root.left = bst_insert(root.left, x)
    elif x > root.val:
        root.right = bst_insert(root.right, x)
    return root

def bst_search(root, x):
    curr = root
    while curr:
        if x == curr.val:
            return curr
        curr = curr.left if x < curr.val else curr.right
    return None`,
      C: `#include <stdlib.h>

typedef struct TreeNode {
    int val;
    struct TreeNode *left, *right;
} TreeNode;

TreeNode *bst_insert(TreeNode *root, int x) {
    if (root == NULL) {
        TreeNode *n = (TreeNode *)malloc(sizeof(TreeNode));
        n->val = x; n->left = n->right = NULL;
        return n;
    }
    if (x < root->val) root->left = bst_insert(root->left, x);
    else if (x > root->val) root->right = bst_insert(root->right, x);
    return root;
}

TreeNode *bst_search(TreeNode *root, int x) {
    while (root != NULL) {
        if (x == root->val) return root;
        root = (x < root->val) ? root->left : root->right;
    }
    return NULL;
}`,
      'C++': `struct TreeNode {
    int val;
    TreeNode *left = nullptr, *right = nullptr;
};

TreeNode* bstInsert(TreeNode* root, int x) {
    if (!root) return new TreeNode{x};
    if (x < root->val) root->left = bstInsert(root->left, x);
    else if (x > root->val) root->right = bstInsert(root->right, x);
    return root;
}`,
      JavaScript: `function bstInsert(root, x) {
  if (!root) return { val: x, left: null, right: null };
  if (x < root.val) root.left = bstInsert(root.left, x);
  else if (x > root.val) root.right = bstInsert(root.right, x);
  return root;
}`,
    },
  },

  heap: {
    metaphor: {
      title: '急诊室分诊台：永远瞬间叫号“病情最危急”的病人|Hospital ER Triage: Always Serve the Most Urgent Patient Instantly',
      story:
        '普通队列讲先来后到，但急诊室可不能让心梗病人排在感冒后面！**优先队列（二叉堆）**就是一台高效的分诊台：不要求所有病人按病情完全排成一条长队（那样太慢），只保证**最危急的那位永远稳坐 0 号位**，O(1) 一眼看到，O(log n) 快速叫号或插队新病人！|In an ER, critical patients jump ahead of minor colds. A **binary heap (priority queue)** doesn’t keep everyone fully sorted—it only guarantees the highest-priority item sits at index 0 for O(1) peek and O(log n) push/pop!',
    },
    intuition: [
      '二叉堆是一棵**完全二叉树**，所以可以用一个紧凑数组直接存放，毫无指针开销：下标 `i` 的父亲是 `(i - 1) // 2`，左右孩子是 `2i + 1` 和 `2i + 2`。|A complete binary tree maps tightly onto a flat array: parent `(i-1)/2`, children `2i+1` and `2i+2`.',
      '记住它的两个基本功：① **入堆 `push` → 上浮（siftUp）**：新数先放到数组末尾，只要比父亲更优就和父亲互换，一路往上爬；② **出堆 `pop` → 下沉（siftDown）**：把末尾元素搬到堆顶填坑，再不断和更优的那个孩子互换，一路往下沉。|Two core moves: **push + siftUp** (append then bubble up) and **pop + siftDown** (move last item to root then sink down).',
      '面试超级高频题 **Top-K（从 1 亿个数找最大的 10 个）**：维护一个大小仅为 **K=10 的小顶堆**！新数比堆顶大就踢掉堆顶放进来，只需 **O(n log K)** 时间和 **O(K)** 内存就能搞定！|For **Top-K largest** in a billion numbers, keep a **min-heap of size K**: replace the root whenever a larger item arrives → O(n log K) time and O(K) memory!',
    ],
    walkthrough: {
      input: '大顶堆依次入堆 [3, 8, 5, 10]，再弹出堆顶|Max-heap push [3, 8, 5, 10], then pop max',
      steps: [
        { label: '入堆 3, 8, 5|Push 3, 8, 5', detail: '3→[3]；入 8 上浮换掉 3→[8, 3]；入 5<8 不动→[8, 3, 5]。|3→[3]; 8 floats above 3→[8,3]; 5 stays→[8,3,5].' },
        { label: '入堆 10 上浮|Push 10 Sift-Up', detail: '10 放末尾 [8, 3, 5, 10] → 胜父 3 换 → 胜父 8 换 → [10, 8, 5, 3]！|10 appends, beats 3, beats 8 → [10, 8, 5, 3]!' },
        { label: '弹出堆顶 10|Pop Max 10', detail: '拿走 10，末尾 3 顶上 [3, 8, 5] → 与大孩子 8 互换下沉 → [8, 3, 5]！|Remove 10, move 3 to root [3,8,5], sift down with 8 → [8, 3, 5]!' },
      ],
    },
    invariant: '任意节点的值都优于（大顶堆 `>=`，小顶堆 `<=`）它的两个孩子；注意左右孩子之间**没有**大小约束！|Every node dominates its children (`>=` for max-heap, `<=` for min-heap), with no required order between siblings.',
    pitfalls: [
      {
        wrong: '以为 Python `heapq` 是大顶堆，或者以为堆数组本身是完全有序的|Assuming Python `heapq` is a max-heap or that the heap array is sorted',
        fix: 'Python 的 `heapq` 默认是**小顶堆**！需要大顶堆时存**相反数 `-x`**（取出再取负）。另外堆只保证 `heap[0]` 是最值，不保证数组有序。|Python’s `heapq` is a **min-heap** (negate values for a max-heap), and only `heap[0]` is guaranteed extreme.',
      },
      {
        wrong: '找最大 Top-K 时建了一个大顶堆并塞进全部 n 个数|Pushing all n items into a max-heap for Top-K',
        fix: '建大小为 `K` 的**小顶堆**（门槛堆）才是正解：堆顶是当前前 K 名的“守门员”，内存只需 O(K)！|Use a size-K **min-heap** as the gatekeeper for Top-K largest — O(K) space!',
      },
      {
        wrong: '`siftDown` 只和左孩子比，忘了选左右孩子中更优的那一个|Sifting down with only the left child instead of the better of both children',
        fix: '必须先比较左右孩子谁更优，再拿那个优胜者和当前节点比！否则会把较小的孩子提上来破坏堆性质。|Always pick the better child first, then compare with the parent.',
      },
    ],
    complexityNote:
      '查看堆顶 **O(1)**，插入 `push` 与弹出 `pop` 均为 **O(log n)**，批量原地建堆 **O(n)**；存储空间 **O(n)**。|Peek **O(1)**, push/pop **O(log n)**, bottom-up build **O(n)**, space **O(n)**.',
    referenceCode: {
      Python: `import heapq

def top_k_largest(nums, k):
    # 维护容量为 k 的小顶堆：堆顶是第 k 大的“守门员”
    min_heap = []
    for x in nums:
        if len(min_heap) < k:
            heapq.heappush(min_heap, x)
        elif x > min_heap[0]:
            heapq.heapreplace(min_heap, x)
    return sorted(min_heap, reverse=True)`,
      C: `#define MAXH 1024

typedef struct { int a[MAXH]; int sz; } MaxHeap;

void heap_push(MaxHeap *h, int x) {
    int i = h->sz++;
    h->a[i] = x;
    while (i > 0) {
        int p = (i - 1) / 2;
        if (h->a[p] >= h->a[i]) break;
        int t = h->a[p]; h->a[p] = h->a[i]; h->a[i] = t;
        i = p;
    }
}

int heap_pop(MaxHeap *h) {
    int top = h->a[0];
    h->a[0] = h->a[--h->sz];
    int i = 0;
    while (1) {
        int best = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < h->sz && h->a[l] > h->a[best]) best = l;
        if (r < h->sz && h->a[r] > h->a[best]) best = r;
        if (best == i) break;
        int t = h->a[i]; h->a[i] = h->a[best]; h->a[best] = t;
        i = best;
    }
    return top;
}`,
      'C++': `#include <queue>
#include <vector>
using namespace std;

vector<int> topKLargest(const vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<>> pq;
    for (int x : nums) {
        if ((int)pq.size() < k) pq.push(x);
        else if (x > pq.top()) { pq.pop(); pq.push(x); }
    }
    vector<int> out;
    while (!pq.empty()) { out.push_back(pq.top()); pq.pop(); }
    return out;
}`,
      JavaScript: `class MaxHeap {
  constructor() { this.a = []; }
  push(x) {
    this.a.push(x);
    let i = this.a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.a[p] >= this.a[i]) break;
      [this.a[p], this.a[i]] = [this.a[i], this.a[p]];
      i = p;
    }
  }
  pop() {
    const top = this.a[0], last = this.a.pop();
    if (this.a.length) {
      this.a[0] = last;
      let i = 0;
      while (true) {
        let best = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < this.a.length && this.a[l] > this.a[best]) best = l;
        if (r < this.a.length && this.a[r] > this.a[best]) best = r;
        if (best === i) break;
        [this.a[i], this.a[best]] = [this.a[best], this.a[i]];
        i = best;
      }
    }
    return top;
  }
}`,
    },
  },

  union: {
    metaphor: {
      title: '江湖门派认掌门：想知道两人是不是同门？直接问各自大掌门是谁！|Martial-Arts Clans: Same Grandmaster Means Same Clan!',
      story:
        '江湖上有 1000 个大侠，不断结盟合并门派。每次想知道“郭靖和杨过是不是同一派”，如果每次跑一遍 DFS 太慢了。**并查集（Disjoint Set Union）**给每个门派推选一位大掌门（根节点）：只要看 `find(A) == find(B)` 就秒答是否连通！更绝的是**路径压缩**：徒孙问过一次大掌门是谁后，干脆直接拜到大掌门名下，从此以后一步直达，快如常数时间！|Each clan elects one root grandmaster. To check if A and B are connected, simply test `find(A) == find(B)`. With **path compression**, once a disciple finds the grandmaster, everyone along the chain links straight to the root—making future queries nearly O(1)!',
    },
    intuition: [
      '并查集代码短得惊人（核心不到 15 行），只需要一个 `parent[]` 数组：初始时人人自立门户 `parent[i] = i`。合并两派时只需把一方掌门挂到另一方掌门名下。|All it needs is a `parent[]` array initialized to `parent[i] = i`; uniting two groups links one root under the other.',
      '两个必背优化让它直接封神：① **路径压缩（Path Compression）**：`parent[x] = find(parent[x])`，查询时顺手把长链拍平；② **按秩/按大小合并（Union by Size/Rank）**：永远把**小门派挂到大门派**下面，防止树越长越高！|Two tiny optimizations—**path compression** and **union by size/rank**—bring amortized cost down to O(α(n)), practically O(1).',
      '它是 **Kruskal 最小生成树**判环、动态连通性查询、朋友圈计数、网格岛屿动态合并的黄金搭档！|It is the backbone of Kruskal’s MST cycle checks, dynamic connectivity, and friend-circle grouping.',
    ],
    walkthrough: {
      input: '5 个点 0..4，依次 union(0,1), union(1,2), union(3,4), 查询 connected(0,2) 与 connected(0,4)|5 nodes 0..4: union(0,1), union(1,2), union(3,4), query (0,2) & (0,4)',
      steps: [
        { label: '初始独立|Initially Disjoint', detail: 'parent = [0, 1, 2, 3, 4]，共 5 个连通分量。|5 separate sets: parent = [0, 1, 2, 3, 4].' },
        { label: '合并成两派|Unite Into 2 Clans', detail: 'union(0,1)、union(1,2) 把 {0,1,2} 归到掌门 0；union(3,4) 把 {3,4} 归到掌门 3。|{0,1,2} under root 0; {3,4} under root 3.' },
        { label: '秒答查询|Instant Queries', detail: 'find(0)==find(2)==0 → 连通！find(0)=0 ≠ find(4)=3 → 不连通！|find(0)==find(2) → connected! find(0)≠find(4) → disjoint!' },
      ],
    },
    invariant: '同一连通分量中的任意两个元素，沿 `parent` 指针向上追踪必到达同一个根代表元 `r`（满足 `parent[r] == r`）。|Any two elements in the same component follow `parent` links to the exact same root `r` where `parent[r] == r`.',
    pitfalls: [
      {
        wrong: '合并时写成 `parent[u] = v` 而不是 `parent[find(u)] = find(v)`|Writing `parent[u] = v` instead of linking their roots `parent[find(u)] = find(v)`',
        fix: '直接改 `u` 的父亲会把 `u` 原来的老大甩丢！合并永远是**“老大挂到老大名下”**。|Always link **roots** (`ru = find(u), rv = find(v); parent[rv] = ru`), never raw nodes!',
      },
      {
        wrong: '把并查集拿去做**删边（动态断开）**操作|Trying to delete edges from a standard Union-Find',
        fix: '标准并查集只支持“不断加边合并”，不支持删边！遇到删边题常见神技是**“时光倒流”：把操作逆序变成加边**。|Standard DSU only supports unions; for edge-deletion problems, reverse the queries into edge additions!',
      },
      {
        wrong: '合并时没判断 `ru == rv` 就重复累加 `size[ru] += size[rv]`|Adding `size[ru] += size[rv]` when `ru == rv`',
        fix: '两人在同一派时 `ru == rv`，不提前 `return false` 会导致集合大小翻倍算错！|Always check `if (ru == rv) return false;` before merging sizes.',
      },
    ],
    complexityNote:
      '同时使用路径压缩与按大小合并时，单次 `find` / `union` 摊还时间复杂度为 **O(α(n))**（反阿克曼函数，宇宙原子数规模内 `α(n) ≤ 4`，视同 **O(1)**）；空间 **O(n)**。|With path compression + union by size, amortized time per op is **O(α(n))** (≤ 4 for any realistic n, effectively O(1)); space **O(n)**.',
    referenceCode: {
      Python: `class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])  # 路径压缩
        return self.parent[x]

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        return True`,
      C: `#define MAXN 10005

int parent[MAXN], sz[MAXN];

void dsu_init(int n) {
    for (int i = 0; i < n; i++) { parent[i] = i; sz[i] = 1; }
}

int dsu_find(int x) {
    if (parent[x] != x) parent[x] = dsu_find(parent[x]); /* 路径压缩 */
    return parent[x];
}

int dsu_union(int a, int b) {
    int ra = dsu_find(a), rb = dsu_find(b);
    if (ra == rb) return 0;
    if (sz[ra] < sz[rb]) { int t = ra; ra = rb; rb = t; }
    parent[rb] = ra;
    sz[ra] += sz[rb];
    return 1;
}`,
      'C++': `#include <numeric>
#include <vector>
using namespace std;

struct DSU {
    vector<int> p, sz;
    DSU(int n) : p(n), sz(n, 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        p[b] = a; sz[a] += sz[b];
        return true;
    }
};`,
      JavaScript: `class UnionFind {
  constructor(n) {
    this.p = Array.from({ length: n }, (_, i) => i);
    this.sz = Array(n).fill(1);
  }
  find(x) { return this.p[x] === x ? x : (this.p[x] = this.find(this.p[x])); }
  union(a, b) {
    let ra = this.find(a), rb = this.find(b);
    if (ra === rb) return false;
    if (this.sz[ra] < this.sz[rb]) [ra, rb] = [rb, ra];
    this.p[rb] = ra; this.sz[ra] += this.sz[rb];
    return true;
  }
}`,
    },
  },
}
