import type { Topic } from '../algorithms'
import type { SandboxLanguage, TestCase } from './types'

export interface LanguageTemplateVariant {
  code: string
  cases: TestCase[]
}

export interface DebuggerTemplate {
  id: string
  group: string
  name: string
  summary: string
  code: string
  cases: TestCase[]
  c?: LanguageTemplateVariant
  python?: LanguageTemplateVariant
  topics?: Topic[]
}

export function getTemplateVariant(
  template: DebuggerTemplate,
  language: SandboxLanguage,
): LanguageTemplateVariant {
  if (language === 'c' && template.c) return template.c
  if (language === 'python' && template.python) return template.python
  return { code: template.code, cases: template.cases }
}

export const debuggerTemplates: DebuggerTemplate[] = [
  {
    id: 'binary-search',
    group: '查找与双指针|Search & Pointers',
    name: '二分查找（边界调试）|Binary search (bounds)',
    summary: '观察 left / mid / right 指针如何收缩闭区间，验证首项、末项与缺失值边界。|Watch left, mid and right shrink an inclusive interval across edge cases.',
    topics: ['binary', 'linear'],
    code: `function binarySearch(nums: number[], target: number): number {
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    console.log(\`check nums[\${mid}] = \${nums[mid]}\`);

    if (nums[mid] === target) {
      return mid;
    }
    if (nums[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1;
}`,
    cases: [
      { id: 'hit', name: '命中中间|Found', inputCode: 'binarySearch([1, 3, 5, 7, 9, 11, 15, 19], 11)' },
      { id: 'first', name: '首项边界|First item', inputCode: 'binarySearch([2, 4, 6, 8, 10], 2)' },
      { id: 'miss', name: '目标缺失|Not found', inputCode: 'binarySearch([1, 3, 5, 7, 9], 6)' },
    ],
    c: {
      code: `#include <stdio.h>

int binarySearch(int nums[], int n, int target) {
  int left = 0;
  int right = n - 1;

  while (left <= right) {
    int mid = left + (right - left) / 2;
    printf("check nums[%d] = %d\\n", mid, nums[mid]);

    if (nums[mid] == target) {
      return mid;
    }
    if (nums[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1;
}`,
      cases: [
        { id: 'hit', name: '命中中间|Found', inputCode: 'int nums[] = {1, 3, 5, 7, 9, 11, 15, 19}; binarySearch(nums, 8, 11);' },
        { id: 'first', name: '首项边界|First item', inputCode: 'int nums[] = {2, 4, 6, 8, 10}; binarySearch(nums, 5, 2);' },
        { id: 'miss', name: '目标缺失|Not found', inputCode: 'int nums[] = {1, 3, 5, 7, 9}; binarySearch(nums, 5, 6);' },
      ],
    },
    python: {
      code: `def binary_search(nums, target):
    left = 0
    right = len(nums) - 1

    while left <= right:
        mid = (left + right) // 2
        print(f"check nums[{mid}] = {nums[mid]}")

        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
      cases: [
        { id: 'hit', name: '命中中间|Found', inputCode: 'binary_search([1, 3, 5, 7, 9, 11, 15, 19], 11)' },
        { id: 'first', name: '首项边界|First item', inputCode: 'binary_search([2, 4, 6, 8, 10], 2)' },
        { id: 'miss', name: '目标缺失|Not found', inputCode: 'binary_search([1, 3, 5, 7, 9], 6)' },
      ],
    },
  },
  {
    id: 'sliding-window',
    group: '查找与双指针|Search & Pointers',
    name: '滑动窗口 + 哈希表|Sliding window + Map',
    summary: '自动同步渲染数组指针 left / right 与 Map 频率表，直观观察窗口扩张与收缩。|Automatically renders left/right pointers alongside the live Map frequency table.',
    code: `function longestUnique(chars: string[]): number {
  const seen = new Map<string, number>();
  let left = 0;
  let best = 0;

  for (let right = 0; right < chars.length; right++) {
    const ch = chars[right];
    if (seen.has(ch) && seen.get(ch)! >= left) {
      left = seen.get(ch)! + 1;
    }
    seen.set(ch, right);
    best = Math.max(best, right - left + 1);
    console.log(\`window [\${left}..\${right}] best=\${best}\`);
  }
  return best;
}`,
    cases: [
      { id: 'std', name: '标准示例|Standard', inputCode: 'longestUnique(["a", "b", "c", "a", "b", "d", "b"])' },
      { id: 'same', name: '全重复|All duplicates', inputCode: 'longestUnique(["x", "x", "x", "x"])' },
    ],
    c: {
      code: `#include <stdio.h>
#include <string.h>

int longestUnique(char chars[], int n) {
  int lastPos[26];
  for (int i = 0; i < 26; i++) lastPos[i] = -1;

  int left = 0;
  int best = 0;

  for (int right = 0; right < n; right++) {
    int idx = chars[right] - 'a';
    if (lastPos[idx] >= left) {
      left = lastPos[idx] + 1;
    }
    lastPos[idx] = right;
    int len = right - left + 1;
    if (len > best) best = len;
    printf("window [%d..%d] best=%d\\n", left, right, best);
  }
  return best;
}`,
      cases: [
        { id: 'std', name: '标准示例|Standard', inputCode: 'char s[] = "abcabdb"; longestUnique(s, 7);' },
        { id: 'same', name: '全重复|All duplicates', inputCode: 'char s[] = "xxxx"; longestUnique(s, 4);' },
      ],
    },
    python: {
      code: `def longest_unique(chars):
    seen = {}
    left = 0
    best = 0

    for right, ch in enumerate(chars):
        if ch in seen and seen[ch] >= left:
            left = seen[ch] + 1
        seen[ch] = right
        best = max(best, right - left + 1)
        print(f"window [{left}..{right}] best={best}")
    return best`,
      cases: [
        { id: 'std', name: '标准示例|Standard', inputCode: 'longest_unique(["a", "b", "c", "a", "b", "d", "b"])' },
        { id: 'same', name: '全重复|All duplicates', inputCode: 'longest_unique(["x", "x", "x", "x"])' },
      ],
    },
  },
  {
    id: 'quicksort',
    group: '排序与分治|Sorting & Divide',
    name: '快速排序（原位分区）|Quicksort (in-place)',
    summary: '柱状图实时展示分区交换，右侧调用栈同步展示递归深度与区间范围。|Bar chart tracks swaps in real time while the call stack displays recursion depth.',
    topics: ['quick', 'bubble', 'selection', 'insertion', 'heapSort'],
    code: `function quickSort(arr: number[], lo = 0, hi = arr.length - 1): number[] {
  if (lo >= hi) return arr;

  const pivot = arr[hi];
  let i = lo;
  for (let j = lo; j < hi; j++) {
    if (arr[j] < pivot) {
      [arr[i], arr[j]] = [arr[j], arr[i]];
      i++;
    }
  }
  [arr[i], arr[hi]] = [arr[hi], arr[i]];

  quickSort(arr, lo, i - 1);
  quickSort(arr, i + 1, hi);
  return arr;
}`,
    cases: [
      { id: 'mix', name: '乱序数组|Unsorted', inputCode: 'quickSort([7, 3, 9, 2, 6, 1, 8, 4])' },
      { id: 'dup', name: '含重复值|Duplicates', inputCode: 'quickSort([5, 2, 5, 1, 3, 2, 4])' },
      { id: 'rev', name: '完全逆序|Reversed', inputCode: 'quickSort([8, 7, 6, 5, 4, 3, 2, 1])' },
    ],
    c: {
      code: `#include <stdio.h>

void swap(int *a, int *b) {
  int tmp = *a;
  *a = *b;
  *b = tmp;
}

void quickSort(int arr[], int lo, int hi) {
  if (lo >= hi) return;

  int pivot = arr[hi];
  int i = lo;
  for (int j = lo; j < hi; j++) {
    if (arr[j] < pivot) {
      swap(&arr[i], &arr[j]);
      i++;
    }
  }
  swap(&arr[i], &arr[hi]);

  quickSort(arr, lo, i - 1);
  quickSort(arr, i + 1, hi);
}`,
      cases: [
        { id: 'mix', name: '乱序数组|Unsorted', inputCode: 'int arr[] = {7, 3, 9, 2, 6, 1, 8, 4}; quickSort(arr, 0, 7); arr;' },
        { id: 'dup', name: '含重复值|Duplicates', inputCode: 'int arr[] = {5, 2, 5, 1, 3, 2, 4}; quickSort(arr, 0, 6); arr;' },
        { id: 'rev', name: '完全逆序|Reversed', inputCode: 'int arr[] = {8, 7, 6, 5, 4, 3, 2, 1}; quickSort(arr, 0, 7); arr;' },
      ],
    },
    python: {
      code: `def quick_sort(arr, lo=0, hi=None):
    if hi is None:
        hi = len(arr) - 1
    if lo >= hi:
        return arr

    pivot = arr[hi]
    i = lo
    for j in range(lo, hi):
        if arr[j] < pivot:
            arr[i], arr[j] = arr[j], arr[i]
            i += 1
    arr[i], arr[hi] = arr[hi], arr[i]

    quick_sort(arr, lo, i - 1)
    quick_sort(arr, i + 1, hi)
    return arr`,
      cases: [
        { id: 'mix', name: '乱序数组|Unsorted', inputCode: 'quick_sort([7, 3, 9, 2, 6, 1, 8, 4])' },
        { id: 'dup', name: '含重复值|Duplicates', inputCode: 'quick_sort([5, 2, 5, 1, 3, 2, 4])' },
        { id: 'rev', name: '完全逆序|Reversed', inputCode: 'quick_sort([8, 7, 6, 5, 4, 3, 2, 1])' },
      ],
    },
  },
  {
    id: 'mergesort',
    group: '排序与分治|Sorting & Divide',
    name: '归并排序（分治合并）|Merge sort',
    summary: '跟踪递归拆分与合并回写过程，比较左右有序段的变化。|Follow recursive splits and sorted merges step by step.',
    topics: ['merge'],
    code: `function mergeSort(arr: number[], lo = 0, hi = arr.length - 1): number[] {
  if (lo >= hi) return arr;
  const mid = Math.floor((lo + hi) / 2);
  mergeSort(arr, lo, mid);
  mergeSort(arr, mid + 1, hi);

  const left = arr.slice(lo, mid + 1);
  const right = arr.slice(mid + 1, hi + 1);
  let i = 0;
  let j = 0;
  for (let k = lo; k <= hi; k++) {
    if (j >= right.length || (i < left.length && left[i] <= right[j])) {
      arr[k] = left[i++];
    } else {
      arr[k] = right[j++];
    }
  }
  return arr;
}`,
    cases: [
      { id: 'std', name: '标准数组|Standard', inputCode: 'mergeSort([6, 2, 8, 1, 5, 3, 7, 4])' },
      { id: 'tiny', name: '短数组|Short', inputCode: 'mergeSort([4, 1, 3])' },
    ],
    c: {
      code: `#include <stdio.h>

void mergeSort(int arr[], int tmp[], int lo, int hi) {
  if (lo >= hi) return;
  int mid = lo + (hi - lo) / 2;
  mergeSort(arr, tmp, lo, mid);
  mergeSort(arr, tmp, mid + 1, hi);

  int i = lo;
  int j = mid + 1;
  int k = lo;
  while (i <= mid && j <= hi) {
    if (arr[i] <= arr[j]) {
      tmp[k++] = arr[i++];
    } else {
      tmp[k++] = arr[j++];
    }
  }
  while (i <= mid) tmp[k++] = arr[i++];
  while (j <= hi) tmp[k++] = arr[j++];
  for (int p = lo; p <= hi; p++) {
    arr[p] = tmp[p];
  }
}`,
      cases: [
        { id: 'std', name: '标准数组|Standard', inputCode: 'int arr[] = {6, 2, 8, 1, 5, 3, 7, 4}; int tmp[8]; mergeSort(arr, tmp, 0, 7); arr;' },
        { id: 'tiny', name: '短数组|Short', inputCode: 'int arr[] = {4, 1, 3}; int tmp[3]; mergeSort(arr, tmp, 0, 2); arr;' },
      ],
    },
    python: {
      code: `def merge_sort(arr, lo=0, hi=None):
    if hi is None:
        hi = len(arr) - 1
    if lo >= hi:
        return arr

    mid = (lo + hi) // 2
    merge_sort(arr, lo, mid)
    merge_sort(arr, mid + 1, hi)

    left = arr[lo : mid + 1]
    right = arr[mid + 1 : hi + 1]
    i = 0
    j = 0
    for k in range(lo, hi + 1):
        if j >= len(right) or (i < len(left) and left[i] <= right[j]):
            arr[k] = left[i]
            i += 1
        else:
            arr[k] = right[j]
            j += 1
    return arr`,
      cases: [
        { id: 'std', name: '标准数组|Standard', inputCode: 'merge_sort([6, 2, 8, 1, 5, 3, 7, 4])' },
        { id: 'tiny', name: '短数组|Short', inputCode: 'merge_sort([4, 1, 3])' },
      ],
    },
  },
  {
    id: 'linked-list-cycle',
    group: '链表与树|Linked Lists & Trees',
    name: '链表快慢指针判环|Linked list cycle detection',
    summary: '自动识别链式对象与循环引用，绘制回指环箭头并将 head / slow / fast 指针标在对应节点上。|Detects cyclic references automatically, rendering a curved cycle edge and live slow/fast pointers.',
    topics: ['list', 'stack', 'queue'],
    code: `interface ListNode {
  val: number;
  next: ListNode | null;
}

function hasCycle(values: number[], cyclePos: number): boolean {
  const nodes: ListNode[] = values.map(val => ({ val, next: null }));
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = nodes[i + 1];
  if (cyclePos >= 0 && nodes.length > 0) {
    nodes[nodes.length - 1].next = nodes[cyclePos];
  }

  const head = nodes[0] ?? null;
  let slow: ListNode | null = head;
  let fast: ListNode | null = head;

  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next;
    if (slow === fast) {
      console.log('Met at node', slow!.val);
      return true;
    }
  }
  return false;
}`,
    cases: [
      { id: 'cycle', name: '带环链表|Has cycle', inputCode: 'hasCycle([3, 2, 0, -4, 5], 1)' },
      { id: 'acyclic', name: '无环链表|No cycle', inputCode: 'hasCycle([1, 2, 3, 4], -1)' },
    ],
    c: {
      code: `#include <stdio.h>
#include <stdlib.h>

typedef struct ListNode {
  int val;
  struct ListNode *next;
} ListNode;

int hasCycle(int values[], int n, int cyclePos) {
  ListNode *nodes[16];
  for (int i = 0; i < n; i++) {
    nodes[i] = (ListNode *)malloc(sizeof(ListNode));
    nodes[i]->val = values[i];
    nodes[i]->next = NULL;
  }
  for (int i = 0; i < n - 1; i++) {
    nodes[i]->next = nodes[i + 1];
  }
  if (cyclePos >= 0 && n > 0) {
    nodes[n - 1]->next = nodes[cyclePos];
  }

  ListNode *head = n > 0 ? nodes[0] : NULL;
  ListNode *slow = head;
  ListNode *fast = head;

  while (fast != NULL && fast->next != NULL) {
    slow = slow->next;
    fast = fast->next->next;
    if (slow == fast) {
      printf("Met at node %d\\n", slow->val);
      return 1;
    }
  }
  return 0;
}`,
      cases: [
        { id: 'cycle', name: '带环链表|Has cycle', inputCode: 'int v[] = {3, 2, 0, -4, 5}; hasCycle(v, 5, 1);' },
        { id: 'acyclic', name: '无环链表|No cycle', inputCode: 'int v[] = {1, 2, 3, 4}; hasCycle(v, 4, -1);' },
      ],
    },
    python: {
      code: `class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def has_cycle(values, cycle_pos):
    nodes = [ListNode(v) for v in values]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    if cycle_pos >= 0 and nodes:
        nodes[-1].next = nodes[cycle_pos]

    head = nodes[0] if nodes else None
    slow = head
    fast = head

    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            print("Met at node", slow.val)
            return True
    return False`,
      cases: [
        { id: 'cycle', name: '带环链表|Has cycle', inputCode: 'has_cycle([3, 2, 0, -4, 5], 1)' },
        { id: 'acyclic', name: '无环链表|No cycle', inputCode: 'has_cycle([1, 2, 3, 4], -1)' },
      ],
    },
  },
  {
    id: 'linked-list-reverse',
    group: '链表与树|Linked Lists & Trees',
    name: '原地反转单链表|Reverse linked list',
    summary: '观察 prev / curr / next 三指针如何逐个翻转节点指向。|Watch prev, curr and next reverse node links in place.',
    code: `interface ListNode {
  val: number;
  next: ListNode | null;
}

function reverseList(values: number[]) {
  let head: ListNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = { val: values[i], next: head };
  }

  let prev: ListNode | null = null;
  let curr: ListNode | null = head;
  while (curr) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}`,
    cases: [
      { id: 'std', name: '5 个节点|5 nodes', inputCode: 'reverseList([1, 2, 3, 4, 5])' },
      { id: 'single', name: '单节点|Single node', inputCode: 'reverseList([9])' },
    ],
    c: {
      code: `#include <stdio.h>
#include <stdlib.h>

typedef struct ListNode {
  int val;
  struct ListNode *next;
} ListNode;

ListNode *reverseList(int values[], int n) {
  ListNode *head = NULL;
  for (int i = n - 1; i >= 0; i--) {
    ListNode *node = (ListNode *)malloc(sizeof(ListNode));
    node->val = values[i];
    node->next = head;
    head = node;
  }

  ListNode *prev = NULL;
  ListNode *curr = head;
  while (curr != NULL) {
    ListNode *next = curr->next;
    curr->next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}`,
      cases: [
        { id: 'std', name: '5 个节点|5 nodes', inputCode: 'int v[] = {1, 2, 3, 4, 5}; reverseList(v, 5);' },
        { id: 'single', name: '单节点|Single node', inputCode: 'int v[] = {9}; reverseList(v, 1);' },
      ],
    },
    python: {
      code: `class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def reverse_list(values):
    head = None
    for v in reversed(values):
        head = ListNode(v, head)

    prev = None
    curr = head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`,
      cases: [
        { id: 'std', name: '5 个节点|5 nodes', inputCode: 'reverse_list([1, 2, 3, 4, 5])' },
        { id: 'single', name: '单节点|Single node', inputCode: 'reverse_list([9])' },
      ],
    },
  },
  {
    id: 'binary-tree-dfs',
    group: '链表与树|Linked Lists & Trees',
    name: '二叉树 DFS 与最大深度|Binary tree DFS & depth',
    summary: '自动绘制 SVG 二叉树，当前递归访问节点高亮显示，同步观察调用栈展开与回溯。|Renders the binary tree automatically with live pointer highlights and recursion stack frames.',
    topics: ['tree', 'heap'],
    code: `interface TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

function buildTree(arr: (number | null)[]): TreeNode | null {
  if (!arr.length || arr[0] === null) return null;
  const nodes = arr.map(v => (v === null ? null : { val: v, left: null, right: null }));
  for (let i = 0; i < nodes.length; i++) {
    if (!nodes[i]) continue;
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    if (l < nodes.length) nodes[i]!.left = nodes[l];
    if (r < nodes.length) nodes[i]!.right = nodes[r];
  }
  return nodes[0];
}

function maxDepth(root: TreeNode | null): number {
  const order: number[] = [];

  function dfs(node: TreeNode | null): number {
    if (!node) return 0;
    order.push(node.val);
    const leftDepth = dfs(node.left);
    const rightDepth = dfs(node.right);
    return Math.max(leftDepth, rightDepth) + 1;
  }

  return dfs(root);
}`,
    cases: [
      { id: 'bal', name: '示例树|Sample tree', inputCode: 'maxDepth(buildTree([8, 4, 12, 2, 6, 10, 14]))' },
      { id: 'skew', name: '偏斜树|Skewed tree', inputCode: 'maxDepth(buildTree([5, 3, 9, 1, null, null, 12]))' },
    ],
    c: {
      code: `#include <stdio.h>
#include <stdlib.h>

typedef struct TreeNode {
  int val;
  struct TreeNode *left;
  struct TreeNode *right;
} TreeNode;

TreeNode *buildTree(int arr[], int n) {
  if (n == 0 || arr[0] == -1) return NULL;
  TreeNode *nodes[32];
  for (int i = 0; i < n; i++) {
    if (arr[i] == -1) {
      nodes[i] = NULL;
    } else {
      nodes[i] = (TreeNode *)malloc(sizeof(TreeNode));
      nodes[i]->val = arr[i];
      nodes[i]->left = NULL;
      nodes[i]->right = NULL;
    }
  }
  for (int i = 0; i < n; i++) {
    if (nodes[i] == NULL) continue;
    int l = 2 * i + 1;
    int r = 2 * i + 2;
    if (l < n) nodes[i]->left = nodes[l];
    if (r < n) nodes[i]->right = nodes[r];
  }
  return nodes[0];
}

int maxDepth(TreeNode *node) {
  if (node == NULL) return 0;
  printf("visit %d\\n", node->val);
  int leftDepth = maxDepth(node->left);
  int rightDepth = maxDepth(node->right);
  return (leftDepth > rightDepth ? leftDepth : rightDepth) + 1;
}`,
      cases: [
        { id: 'bal', name: '示例树|Sample tree', inputCode: 'int a[] = {8, 4, 12, 2, 6, 10, 14}; TreeNode *root = buildTree(a, 7); maxDepth(root);' },
        { id: 'skew', name: '偏斜树|Skewed tree', inputCode: 'int a[] = {5, 3, 9, 1, -1, -1, 12}; TreeNode *root = buildTree(a, 7); maxDepth(root);' },
      ],
    },
    python: {
      code: `class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def build_tree(arr):
    if not arr or arr[0] is None:
        return None
    nodes = [None if v is None else TreeNode(v) for v in arr]
    for i, node in enumerate(nodes):
        if node is None:
            continue
        l = 2 * i + 1
        r = 2 * i + 2
        if l < len(nodes):
            node.left = nodes[l]
        if r < len(nodes):
            node.right = nodes[r]
    return nodes[0]


def max_depth(root):
    order = []

    def dfs(node):
        if node is None:
            return 0
        order.append(node.val)
        left_depth = dfs(node.left)
        right_depth = dfs(node.right)
        return max(left_depth, right_depth) + 1

    return dfs(root)`,
      cases: [
        { id: 'bal', name: '示例树|Sample tree', inputCode: 'max_depth(build_tree([8, 4, 12, 2, 6, 10, 14]))' },
        { id: 'skew', name: '偏斜树|Skewed tree', inputCode: 'max_depth(build_tree([5, 3, 9, 1, None, None, 12]))' },
      ],
    },
  },
  {
    id: 'knapsack-dp',
    group: '动态规划与回溯|DP & Backtracking',
    name: '0/1 背包（二维 DP 表）|0/1 Knapsack (2D DP)',
    summary: '自动识别二维 dp 矩阵，逐格高亮每次状态转移写入的新值。|Detects the 2D dp matrix automatically and highlights every updated cell.',
    topics: ['knapsack', 'fib'],
    code: `function knapsack(weights: number[], values: number[], capacity: number): number {
  const n = weights.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array(capacity + 1).fill(0)
  );

  for (let i = 1; i <= n; i++) {
    const w = weights[i - 1];
    const v = values[i - 1];
    for (let c = 1; c <= capacity; c++) {
      if (c >= w) {
        dp[i][c] = Math.max(dp[i - 1][c], dp[i - 1][c - w] + v);
      } else {
        dp[i][c] = dp[i - 1][c];
      }
    }
  }
  return dp[n][capacity];
}`,
    cases: [
      { id: 'std', name: '容量 8|Capacity 8', inputCode: 'knapsack([2, 3, 4, 5], [3, 4, 5, 8], 8)' },
      { id: 'small', name: '容量 5|Capacity 5', inputCode: 'knapsack([1, 2, 3], [6, 10, 12], 5)' },
    ],
    c: {
      code: `#include <stdio.h>

int knapsack(int weights[], int values[], int n, int capacity) {
  int dp[n + 1][capacity + 1];
  for (int i = 0; i <= n; i++) {
    for (int c = 0; c <= capacity; c++) dp[i][c] = 0;
  }

  for (int i = 1; i <= n; i++) {
    int w = weights[i - 1];
    int v = values[i - 1];
    for (int c = 1; c <= capacity; c++) {
      int skip = dp[i - 1][c];
      if (c >= w) {
        int take = dp[i - 1][c - w] + v;
        dp[i][c] = take > skip ? take : skip;
      } else {
        dp[i][c] = skip;
      }
    }
  }
  return dp[n][capacity];
}`,
      cases: [
        { id: 'std', name: '容量 8|Capacity 8', inputCode: 'int w[] = {2, 3, 4, 5}; int v[] = {3, 4, 5, 8}; knapsack(w, v, 4, 8);' },
        { id: 'small', name: '容量 5|Capacity 5', inputCode: 'int w[] = {1, 2, 3}; int v[] = {6, 10, 12}; knapsack(w, v, 3, 5);' },
      ],
    },
    python: {
      code: `def knapsack(weights, values, capacity):
    n = len(weights)
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        w = weights[i - 1]
        v = values[i - 1]
        for c in range(1, capacity + 1):
            if c >= w:
                dp[i][c] = max(dp[i - 1][c], dp[i - 1][c - w] + v)
            else:
                dp[i][c] = dp[i - 1][c]
    return dp[n][capacity]`,
      cases: [
        { id: 'std', name: '容量 8|Capacity 8', inputCode: 'knapsack([2, 3, 4, 5], [3, 4, 5, 8], 8)' },
        { id: 'small', name: '容量 5|Capacity 5', inputCode: 'knapsack([1, 2, 3], [6, 10, 12], 5)' },
      ],
    },
  },
  {
    id: 'lcs-dp',
    group: '动态规划与回溯|DP & Backtracking',
    name: '最长公共子序列（LCS）|Longest common subsequence',
    summary: '可视化两个字符串前缀转移矩阵，观察字符匹配时沿对角线加一的过程。|Visualize the prefix transition matrix as matching characters extend the diagonal.',
    topics: ['lcs'],
    code: `function lcs(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp[m][n];
}`,
    cases: [
      { id: 'std', name: 'ABCD vs ACBD', inputCode: 'lcs("ABCD", "ACBD")' },
      { id: 'word', name: 'ALGO vs AIGO', inputCode: 'lcs("ALGO", "AIGO")' },
    ],
    c: {
      code: `#include <stdio.h>
#include <string.h>

int lcs(const char *a, const char *b) {
  int m = strlen(a);
  int n = strlen(b);
  int dp[m + 1][n + 1];
  for (int i = 0; i <= m; i++) {
    for (int j = 0; j <= n; j++) dp[i][j] = 0;
  }

  for (int i = 1; i <= m; i++) {
    for (int j = 1; j <= n; j++) {
      if (a[i - 1] == b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        int up = dp[i - 1][j];
        int left = dp[i][j - 1];
        dp[i][j] = up > left ? up : left;
      }
    }
  }
  return dp[m][n];
}`,
      cases: [
        { id: 'std', name: 'ABCD vs ACBD', inputCode: 'lcs("ABCD", "ACBD");' },
        { id: 'word', name: 'ALGO vs AIGO', inputCode: 'lcs("ALGO", "AIGO");' },
      ],
    },
    python: {
      code: `def lcs(a, b):
    m = len(a)
    n = len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]

    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]`,
      cases: [
        { id: 'std', name: 'ABCD vs ACBD', inputCode: 'lcs("ABCD", "ACBD")' },
        { id: 'word', name: 'ALGO vs AIGO', inputCode: 'lcs("ALGO", "AIGO")' },
      ],
    },
  },
  {
    id: 'n-queens',
    group: '动态规划与回溯|DP & Backtracking',
    name: 'N 皇后回溯|N-Queens backtracking',
    summary: '实时观察棋盘矩阵中的放置、冲突剪枝与回溯撤销，以及闭包变量与调用栈。|Watch queen placements, pruning and backtracking live on the 2D board matrix.',
    topics: ['queens', 'sudoku', 'maze'],
    code: `function solveNQueens(n: number): number {
  const board: string[][] = Array.from({ length: n }, () => Array(n).fill('·'));
  const cols = new Set<number>();
  const diag1 = new Set<number>();
  const diag2 = new Set<number>();
  let solutions = 0;

  function backtrack(row: number): boolean {
    if (row === n) {
      solutions++;
      return true; // stop at first solution for clarity
    }
    for (let col = 0; col < n; col++) {
      if (cols.has(col) || diag1.has(row - col) || diag2.has(row + col)) continue;
      board[row][col] = '♛';
      cols.add(col);
      diag1.add(row - col);
      diag2.add(row + col);

      if (backtrack(row + 1)) return true;

      board[row][col] = '·';
      cols.delete(col);
      diag1.delete(row - col);
      diag2.delete(row + col);
    }
    return false;
  }

  backtrack(0);
  return solutions;
}`,
    cases: [
      { id: 'q4', name: '4 皇后|4-Queens', inputCode: 'solveNQueens(4)' },
      { id: 'q5', name: '5 皇后|5-Queens', inputCode: 'solveNQueens(5)' },
    ],
    c: {
      code: `#include <stdio.h>

int backtrack(int row, int n, char board[][8], int cols[], int d1[], int d2[]) {
  if (row == n) {
    printf("Found solution for %d-Queens!\\n", n);
    return 1;
  }
  for (int col = 0; col < n; col++) {
    int id1 = row - col + n;
    int id2 = row + col;
    if (cols[col] || d1[id1] || d2[id2]) continue;

    board[row][col] = 'Q';
    cols[col] = 1;
    d1[id1] = 1;
    d2[id2] = 1;

    if (backtrack(row + 1, n, board, cols, d1, d2)) return 1;

    board[row][col] = '.';
    cols[col] = 0;
    d1[id1] = 0;
    d2[id2] = 0;
  }
  return 0;
}

int solveNQueens(int n) {
  char board[n][n];
  for (int r = 0; r < n; r++) {
    for (int c = 0; c < n; c++) board[r][c] = '.';
  }
  int cols[16];
  int d1[32];
  int d2[32];
  for (int i = 0; i < 16; i++) cols[i] = 0;
  for (int i = 0; i < 32; i++) {
    d1[i] = 0;
    d2[i] = 0;
  }
  return backtrack(0, n, board, cols, d1, d2);
}`,
      cases: [
        { id: 'q4', name: '4 皇后|4-Queens', inputCode: 'solveNQueens(4);' },
        { id: 'q5', name: '5 皇后|5-Queens', inputCode: 'solveNQueens(5);' },
      ],
    },
    python: {
      code: `def solve_n_queens(n):
    board = [["·"] * n for _ in range(n)]
    cols = set()
    diag1 = set()
    diag2 = set()
    solutions = 0

    def backtrack(row):
        nonlocal solutions
        if row == n:
            solutions += 1
            return True  # stop at first solution for clarity
        for col in range(n):
            if col in cols or (row - col) in diag1 or (row + col) in diag2:
                continue
            board[row][col] = "♛"
            cols.add(col)
            diag1.add(row - col)
            diag2.add(row + col)

            if backtrack(row + 1):
                return True

            board[row][col] = "·"
            cols.remove(col)
            diag1.remove(row - col)
            diag2.remove(row + col)
        return False

    backtrack(0)
    return solutions`,
      cases: [
        { id: 'q4', name: '4 皇后|4-Queens', inputCode: 'solve_n_queens(4)' },
        { id: 'q5', name: '5 皇后|5-Queens', inputCode: 'solve_n_queens(5)' },
      ],
    },
  },
  {
    id: 'graph-dijkstra',
    group: '图与 viz SDK|Graphs & viz SDK',
    name: 'Dijkstra 图最短路（viz.graph）|Dijkstra graph (viz.graph)',
    summary: '演示如何使用内置 viz.graph / viz.note SDK 精细高亮带权图节点、松弛边与距离表。|Demonstrates the built-in viz.graph and viz.note SDK for weighted graph relaxation.',
    topics: ['dijkstra', 'astar', 'bfs', 'dfs', 'bidirectional', 'bellman', 'floyd', 'prim', 'kruskal', 'union'],
    code: `function dijkstraDemo() {
  const nodes = ['A', 'B', 'C', 'D', 'E'];
  const edges: [string, string, number][] = [
    ['A', 'B', 4], ['A', 'C', 2], ['C', 'B', 1],
    ['B', 'D', 3], ['C', 'D', 5], ['C', 'E', 7], ['D', 'E', 2],
  ];
  const dist: Record<string, number> = { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity };
  const visited = new Set<string>();

  function render(activeNode?: string, activeEdge?: [string, string]) {
    viz.graph(
      nodes.map(id => ({
        id,
        label: \`\${id}:\${Number.isFinite(dist[id]) ? dist[id] : '∞'}\`,
        state: id === activeNode ? 'active' : visited.has(id) ? 'visited' : 'default',
      })),
      edges.map(([from, to, weight]) => ({
        from,
        to,
        weight,
        active: activeEdge?.[0] === from && activeEdge?.[1] === to,
      })),
      { label: 'Weighted Graph', directed: true }
    );
  }

  render('A');
  while (visited.size < nodes.length) {
    let u = '';
    for (const id of nodes) {
      if (!visited.has(id) && (!u || dist[id] < dist[u])) u = id;
    }
    if (!u || !Number.isFinite(dist[u])) break;
    visited.add(u);
    viz.note(\`Settle node \${u} with dist = \${dist[u]}\`);
    render(u);

    for (const [from, to, w] of edges) {
      if (from !== u) continue;
      if (dist[u] + w < dist[to]) {
        dist[to] = dist[u] + w;
        viz.note(\`Relax \${u} → \${to}, new dist[\${to}] = \${dist[to]}\`);
        render(u, [from, to]);
      }
    }
  }
  return dist;
}`,
    cases: [
      { id: 'run', name: '运行图演示|Run demo', inputCode: 'dijkstraDemo()' },
    ],
    c: {
      code: `#include <stdio.h>
#define INF 999

int dijkstraDemo(void) {
  int n = 5;
  int graph[5][5] = {
    {0,   4,   2, INF, INF},
    {INF, 0, INF,   3, INF},
    {INF, 1,   0,   5,   7},
    {INF, INF, INF, 0,   2},
    {INF, INF, INF, INF, 0}
  };
  int dist[5] = {0, INF, INF, INF, INF};
  int visited[5] = {0, 0, 0, 0, 0};

  for (int step = 0; step < n; step++) {
    int u = -1;
    for (int i = 0; i < n; i++) {
      if (!visited[i] && (u == -1 || dist[i] < dist[u])) {
        u = i;
      }
    }
    if (u == -1 || dist[u] == INF) break;
    visited[u] = 1;
    printf("Settle node %c with dist = %d\\n", 'A' + u, dist[u]);

    for (int v = 0; v < n; v++) {
      if (graph[u][v] < INF && dist[u] + graph[u][v] < dist[v]) {
        dist[v] = dist[u] + graph[u][v];
        printf("Relax %c -> %c, dist[%c] = %d\\n", 'A' + u, 'A' + v, 'A' + v, dist[v]);
      }
    }
  }
  return dist[4];
}`,
      cases: [
        { id: 'run', name: '运行图演示|Run demo', inputCode: 'dijkstraDemo();' },
      ],
    },
    python: {
      code: `def dijkstra_demo():
    nodes = ["A", "B", "C", "D", "E"]
    edges = [
        ("A", "B", 4), ("A", "C", 2), ("C", "B", 1),
        ("B", "D", 3), ("C", "D", 5), ("C", "E", 7), ("D", "E", 2),
    ]
    dist = {node: float("inf") for node in nodes}
    dist["A"] = 0
    visited = set()

    def render(active_node=None, active_edge=None):
        viz.graph(
            [
                {
                    "id": nid,
                    "label": f"{nid}:{dist[nid] if dist[nid] < float('inf') else '∞'}",
                    "state": "active" if nid == active_node else ("visited" if nid in visited else "default"),
                }
                for nid in nodes
            ],
            [
                {
                    "from": u,
                    "to": v,
                    "weight": w,
                    "active": active_edge == (u, v),
                }
                for u, v, w in edges
            ],
            label="Weighted Graph",
            directed=True,
        )

    render("A")
    while len(visited) < len(nodes):
        u = None
        for nid in nodes:
            if nid not in visited and (u is None or dist[nid] < dist[u]):
                u = nid
        if u is None or dist[u] == float("inf"):
            break
        visited.add(u)
        viz.note(f"Settle node {u} with dist = {dist[u]}")
        render(u)

        for src, dst, w in edges:
            if src != u:
                continue
            if dist[u] + w < dist[dst]:
                dist[dst] = dist[u] + w
                viz.note(f"Relax {u} → {dst}, new dist[{dst}] = {dist[dst]}")
                render(u, (src, dst))
    return dist`,
      cases: [
        { id: 'run', name: '运行图演示|Run demo', inputCode: 'dijkstra_demo()' },
      ],
    },
  },
  {
    id: 'blank',
    group: '自由编写|Scratchpad',
    name: '空白沙盒（粘贴自己的代码）|Blank scratchpad',
    summary: '直接粘贴任意 JS/TS 算法代码，自动推断数组/矩阵/链表/树/Map/Set；也可选用 viz.* 增强展示。|Paste any JS/TS algorithm. Arrays, matrices, lists, trees, Maps and Sets visualize automatically.',
    code: `// 粘贴任意 JS/TS 算法，按 Ctrl+Enter 运行并逐行追踪
// 选配显式标注 API：viz.array / viz.matrix / viz.graph / viz.tree / viz.grid / viz.note

function twoSum(nums: number[], target: number): number[] {
  const indexByVal = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (indexByVal.has(need)) {
      return [indexByVal.get(need)!, i];
    }
    indexByVal.set(nums[i], i);
  }
  return [];
}`,
    cases: [
      { id: 'c1', name: '示例 1|Example 1', inputCode: 'twoSum([2, 11, 7, 15], 9)' },
      { id: 'c2', name: '示例 2|Example 2', inputCode: 'twoSum([3, 2, 4], 6)' },
    ],
    c: {
      code: `#include <stdio.h>

// 编写标准 C99 算法，按 Ctrl+Enter 在离线沙盒中逐行追踪
// 支持数组、指针、struct ListNode/TreeNode、malloc、printf、viz_note
int twoSumPair(int nums[], int n, int target) {
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (nums[i] + nums[j] == target) {
        printf("Found pair: nums[%d] + nums[%d] = %d\\n", i, j, target);
        return i * 10 + j;
      }
    }
  }
  return -1;
}`,
      cases: [
        { id: 'c1', name: '示例 1|Example 1', inputCode: 'int nums[] = {2, 11, 7, 15}; twoSumPair(nums, 4, 9);' },
        { id: 'c2', name: '示例 2|Example 2', inputCode: 'int nums[] = {3, 2, 4}; twoSumPair(nums, 3, 6);' },
      ],
    },
    python: {
      code: `# 粘贴任意 Python 3 算法，按 Ctrl+Enter 在浏览器 Pyodide 中逐行追踪
# 自动识别 list / 2D DP / ListNode / TreeNode / dict / set，也支持 viz.* SDK

def two_sum(nums, target):
    index_by_val = {}
    for i, x in enumerate(nums):
        need = target - x
        if need in index_by_val:
            return [index_by_val[need], i]
        index_by_val[x] = i
    return []`,
      cases: [
        { id: 'c1', name: '示例 1|Example 1', inputCode: 'two_sum([2, 11, 7, 15], 9)' },
        { id: 'c2', name: '示例 2|Example 2', inputCode: 'two_sum([3, 2, 4], 6)' },
      ],
    },
  },
]

export function getTemplateById(id?: string): DebuggerTemplate {
  return debuggerTemplates.find(t => t.id === id) ?? debuggerTemplates[0]
}

export function getTemplateForTopic(topic: Topic): DebuggerTemplate {
  return debuggerTemplates.find(t => t.topics?.includes(topic)) ?? debuggerTemplates[0]
}
