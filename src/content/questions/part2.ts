import type { PracticeQuestion } from './types'

export const questionsPart2: PracticeQuestion[] = [
  // ===================== Bubble Sort (4) =====================
  {
    id: 'bubble-1',
    topic: 'bubble',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '一个仅 12 条数据的前端配置列表几乎已经有序，你想顺便做一次“若已有序直接 O(n) 结束”的轻量稳定排序。带早停优化的冒泡排序表现如何？|A 12-item UI list is almost sorted and you want a tiny stable sort that finishes in O(n) if already sorted. How does early-exit bubble sort behave?',
    options: [
      '第一趟零交换即立刻结束，耗时 O(n) 且保持稳定|Finishes on the very first swap-free pass in O(n) while staying stable',
      '无论是否有序都必须跑满 11 轮|Always runs all 11 passes regardless of input',
      '会破坏相等元素的相对顺序|Breaks relative order of equal items',
      '需要额外 O(n) 辅助数组|Needs an extra O(n) array',
    ],
    answerIndex: 0,
    explanation: '带 `swapped` 标志位的冒泡排序扫完第一趟未发生交换即立刻 `break`，最好时间 O(n)，且仅严格 `>` 交换保证稳定。|With a `swapped` flag, a sorted array terminates after one O(n) pass and remains stable.',
  },
  {
    id: 'bubble-2',
    topic: 'bubble',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '对数组 `[4, 2, 5, 1]` 执行冒泡排序，**第一轮完整扫描结束**后，数组变成什么样子？|After the FIRST full pass of bubble sort on `[4, 2, 5, 1]`, what is the array?',
    options: [
      '[1, 2, 4, 5]',
      '[2, 4, 1, 5]',
      '[2, 1, 4, 5]',
      '[4, 2, 1, 5]',
    ],
    answerIndex: 1,
    explanation: '4>2 换→[2,4,5,1]；4<5 不换；5>1 换→[2,4,1,5]。第一轮只把最大值 5 冒到最右侧，1 还没到最前面！|4>2→[2,4,5,1]; 4<5 ok; 5>1→[2,4,1,5]. Only max 5 reaches the far right on pass 1.',
  },
  {
    id: 'bubble-3',
    topic: 'bubble',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 C 语言冒泡排序在按学生分数排完名后，居然把**同分学生的原始顺序**打乱了！原因出在哪？|This C bubble sort scrambles the original order of tied scores. What caused instability?',
    code: {
      language: 'C',
      snippet: `for (int i = 0; i < n - 1; i++) {
    for (int j = 0; j < n - 1 - i; j++) {
        if (a[j] >= a[j + 1]) {
            int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
        }
    }
}`,
    },
    options: [
      '判断写成了 `>=`，相等时也交换了相邻元素，破坏了稳定性|Using `>=` swaps equal elements, breaking stability',
      '外层循环应该写 `i <= n`|Outer loop should be `i <= n`',
      'C 语言数组不支持稳定排序|C arrays cannot be stably sorted',
      '内层循环应该从右往左|Inner loop must go right-to-left',
    ],
    answerIndex: 0,
    explanation: '冒泡排序保持稳定的秘诀就是**严格大于 `>` 才交换**；写成 `>=` 会把两个相等的相邻元素调个儿！|Using strict `>` keeps equal items in original order; `>=` swaps them unnecessarily.',
  },
  {
    id: 'bubble-4',
    topic: 'bubble',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '对完全逆序的长度为 n 的数组执行冒泡排序，总共需要多少次相邻交换？|How many adjacent swaps does bubble sort perform on a completely reversed array of length n?',
    options: ['n - 1', 'n(n - 1) / 2', 'n log n', '2n'],
    answerIndex: 1,
    explanation: '每次相邻交换恰好消除 1 个逆序对。完全逆序数组共有 `n(n - 1) / 2` 个逆序对，因此必然交换恰好 `n(n - 1) / 2` 次！|Each adjacent swap fixes 1 inversion; a reversed array has exactly n(n-1)/2 inversions.',
  },

  // ===================== Selection Sort (4) =====================
  {
    id: 'selection-1',
    topic: 'selection',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '一块嵌入式单片机只有 20 条记录需要排序，且存储在擦写寿命极有限的 EEPROM 中，要求**总写入/交换次数尽可能少**。哪个基础排序最有优势？|An embedded chip must sort 20 records in write-limited EEPROM, minimizing total writes/swaps. Which simple sort fits best?',
    options: [
      '选择排序（全过程最多交换 n−1 次）|Selection sort (at most n−1 swaps total)',
      '冒泡排序（最坏交换 O(n²) 次）|Bubble sort (up to O(n²) swaps)',
      '归并排序（需要 O(n) 额外写缓冲）|Merge sort (extra O(n) writes)',
      '递归快排|Recursive QuickSort',
    ],
    answerIndex: 0,
    explanation: '选择排序每轮只做 1 次交换，总写入次数严格不超过 `n - 1`，是基础排序中写操作最省的。|Selection sort does at most 1 swap per pass (≤ n−1 total), minimizing memory writes.',
  },
  {
    id: 'selection-2',
    topic: 'selection',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '对 `[7, 4, 9, 2, 6]` 执行选择排序，**第 2 轮（i = 1）结束**后，数组状态是？|After pass 2 (`i = 1`) of selection sort on `[7, 4, 9, 2, 6]`, what is the array?',
    options: [
      '[2, 4, 9, 7, 6]',
      '[2, 4, 6, 7, 9]',
      '[4, 2, 7, 9, 6]',
      '[2, 6, 7, 4, 9]',
    ],
    answerIndex: 0,
    explanation: '第 1 轮 (i=0) 把 2 和 7 互换得 `[2, 4, 9, 7, 6]`；第 2 轮 (i=1) 在 `[4, 9, 7, 6]` 中最小的就是 4，原地不动，仍是 `[2, 4, 9, 7, 6]`！|Pass 1 swaps 2 and 7 → `[2,4,9,7,6]`; pass 2 finds 4 already minimum at index 1 → `[2,4,9,7,6]`.',
  },
  {
    id: 'selection-3',
    topic: 'selection',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '有人为了“炫技”在 C 选择排序里用异或交换，结果有序数组排完竟然凭空冒出了一堆 `0`！原因是什么？|Someone used XOR swap in C selection sort and got mysterious `0`s on sorted arrays. Why?',
    code: {
      language: 'C',
      snippet: `int m = i;
for (int j = i + 1; j < n; j++)
    if (a[j] < a[m]) m = j;
a[i] ^= a[m]; a[m] ^= a[i]; a[i] ^= a[m];`,
    },
    options: [
      '当 `m == i` 时，同一块内存和自己异或 `a[i] ^= a[i]` 会直接清零！|When `m == i`, XORing a variable with itself (`a[i] ^= a[i]`) zeroes it out!',
      'C 语言不允许对数组元素做异或|C forbids XOR on array elements',
      'm 应该初始化为 0 而不是 i|m must start at 0',
      '应该做 4 次异或而不是 3 次|Needs 4 XORs',
    ],
    answerIndex: 0,
    explanation: '异或交换对**同一地址**执行 `x ^= x` 会立刻变成 0！老老实实写 `if (m != i)` 加临时变量 `int t`，又快又安全。|XOR swap on the same address wipes the value to 0! Always check `if (m != i)` and use a temp variable.',
  },
  {
    id: 'selection-4',
    topic: 'selection',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '关于选择排序的“稳定性”和“对已排序数组的耗时”，哪项完全正确？|Which statement about selection sort’s stability and sorted-input time is completely true?',
    options: [
      '不稳定，且对已排序数组仍需 O(n²) 比较|Unstable, and still requires O(n²) comparisons on already-sorted input',
      '稳定，且对已排序数组只需 O(n)|Stable, and O(n) on sorted input',
      '不稳定，但对已排序数组只需 O(n)|Unstable, but O(n) on sorted input',
      '稳定，且总是 O(n²)|Stable, always O(n²)',
    ],
    answerIndex: 0,
    explanation: '跨距离交换（如 `[5a, 5b, 2]`）会打乱相等元素顺序（不稳定）；且每轮必须看完全部后缀才能确定最小值，即使已有序仍是 O(n²)。|Long swaps break stability (`[5a, 5b, 2]`), and scanning every suffix forces O(n²) even on sorted data.',
  },

  // ===================== Insertion Sort (4) =====================
  {
    id: 'insertion-1',
    topic: 'insertion',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: 'Python 的 Timsort 和 C++ 的 Introsort 在递归切分到“长度小于 16~32 的小数组”时，都会偷偷切换成哪种排序来提速？|When Python’s Timsort or C++’s Introsort reaches tiny subarrays (< 16–32 items), which sort do they switch to?',
    options: [
      '插入排序（小规模常数极小、对缓存极友好）|Insertion sort (tiny constant overhead & cache friendly)',
      '冒泡排序|Bubble sort',
      'Bellman–Ford|Bellman–Ford',
      '堆排序|Heap sort',
    ],
    answerIndex: 0,
    explanation: '小数组上插入排序无递归开销、平移赋值少、顺序访问 CPU 缓存命中率拉满，是工业级混合排序的标配收尾武器！|Insertion sort has minimal overhead and great cache locality on tiny subarrays.',
  },
  {
    id: 'insertion-2',
    topic: 'insertion',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '对 `[3, 5, 8, 4]` 执行插入排序，处理最后一个元素 `key = 4` 时，有几个元素需要向右平移一格？|In insertion sort on `[3, 5, 8, 4]`, when inserting the last element `key = 4`, how many elements shift right?',
    options: ['0 个|0', '1 个|1', '2 个（8 和 5）|2 (8 and 5)', '3 个（8、5、3）|3 (8, 5, 3)'],
    answerIndex: 2,
    explanation: '从右往左看：8 > 4 右移，5 > 4 右移，遇到 3 ≤ 4 立刻停下，把 4 填入下标 1！共平移 2 个元素。|8 and 5 shift right; stop at 3 ≤ 4 and drop 4 at index 1 → 2 shifts.',
  },
  {
    id: 'insertion-3',
    topic: 'insertion',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 C 语言插入排序在某些内存检查器（ASan）下报了 `heap-buffer-overflow`（读了 `a[-1]`），哪里写反了？|AddressSanitizer reports reading `a[-1]` in this C insertion sort. What is backwards?',
    code: {
      language: 'C',
      snippet: `for (int i = 1; i < n; i++) {
    int key = a[i], j = i - 1;
    while (a[j] > key && j >= 0) {
        a[j + 1] = a[j];
        j--;
    }
    a[j + 1] = key;
}`,
    },
    options: [
      '`&&` 两边顺序写反了！必须先写 `j >= 0 && a[j] > key` 利用短路防越界|`&&` operands are reversed! Put `j >= 0` FIRST so short-circuiting prevents reading `a[-1]`',
      '`j` 应该初始化为 `i` 而不是 `i - 1`|`j` should start at `i`',
      '最后一行应该写成 `a[j] = key`|Last line should be `a[j] = key`',
      '外层循环必须从 `i = 0` 开始|Outer loop must start at 0',
    ],
    answerIndex: 0,
    explanation: 'C 的 `&&` 是从左到右短路求值。当 `j` 减到 `-1` 时，若把 `a[j] > key` 放左边，就会先非法读取 `a[-1]`！边界检查永远放左边。|Short-circuit `&&` evaluates left to right; always check `j >= 0` before indexing `a[j]`.',
  },
  {
    id: 'insertion-4',
    topic: 'insertion',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '已知长度为 n 的数组每个元素距离其最终有序位置最多不超过 3 格（几乎有序）。对它运行插入排序的时间复杂度是？|If every element in an n-element array is at most 3 slots away from its final sorted spot, what is insertion sort’s time complexity?',
    options: ['O(1)', 'O(n)', 'O(n log n)', 'O(n²)'],
    answerIndex: 1,
    explanation: '每个元素最多往左看 3 格就停下，总比较与移动次数 ≤ 3n，妥妥的 **O(n)** 线性时间！|Each element shifts at most 3 spots → ≤ 3n work total → linear **O(n)**!',
  },

  // ===================== Merge Sort (4) =====================
  {
    id: 'merge-1',
    topic: 'merge',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '两台分布式服务器分别产出了 500 万条已按时间戳排好序的日志，你想把它们合并成一条全局时间线，且相同时间戳必须保持来源 A 排在来源 B 前面。最契合的是？|Two servers each emit 5M time-sorted logs; you must combine them into one sorted stream keeping Server A before Server B on ties. Which algorithm fits?',
    options: [
      '归并排序的拉链合并（Merge，相等取左）|Merge sort’s two-pointer merge (prefer left on ties)',
      '快速排序|QuickSort',
      '堆排序|Heap sort',
      '选择排序|Selection sort',
    ],
    answerIndex: 0,
    explanation: '双指针线性扫过两路有序流仅需 O(n+m)，且用 `<=` 优先取 A 路完美满足稳定性要求！|A single O(n+m) merge pass combines sorted streams and `<=` guarantees stability.',
  },
  {
    id: 'merge-2',
    topic: 'merge',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '拉链合并两个有序数组 `L = [2, 6, 9]` 与 `R = [1, 6, 8]`（保持稳定性，相等先取 L），合并出的前 4 个元素依次是？|Merging `L = [2, 6L, 9]` and `R = [1, 6R, 8]` stably (ties go left), what are the first 4 output elements?',
    options: [
      '1, 2, 6L, 6R',
      '1, 2, 6R, 6L',
      '2, 1, 6L, 6R',
      '1, 2, 6L, 8',
    ],
    answerIndex: 0,
    explanation: '1<2 取 1；2<6R 取 2；6L==6R 按稳定规则先取 6L；接着 6R<9 取 6R → `1, 2, 6L, 6R`！|1 < 2 → 1; 2 < 6R → 2; tie 6L == 6R → take 6L first; 6R < 9 → 6R.',
  },
  {
    id: 'merge-3',
    topic: 'merge',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 Python 归并函数有时会丢掉排在后面的大数字，少了哪一步？|This Python merge helper drops some large trailing numbers. What is missing?',
    code: {
      language: 'Python',
      snippet: `def merge(L, R):
    res, i, j = [], 0, 0
    while i < len(L) and j < len(R):
        if L[i] <= R[j]:
            res.append(L[i]); i += 1
        else:
            res.append(R[j]); j += 1
    return res`,
    },
    options: [
      '退出 while 后忘了把 L[i:] 和 R[j:] 里剩下的尾巴元素拼进 res|Forgot to append leftover tail slices `L[i:]` and `R[j:]` after the loop',
      'while 条件应该写成 or 而不是 and|while should use `or` instead of `and`',
      '应该把 `<=` 改成 `>`|Should change `<=` to `>`',
      'i 和 j 应该初始化为 1|i and j should start at 1',
    ],
    answerIndex: 0,
    explanation: '当其中一半先消耗完退出 `while` 时，另一半必定还剩至少 1 个最大的元素！必须补上 `res.extend(L[i:]); res.extend(R[j:])`。|When one half empties, the other still has trailing elements—always append both leftover slices!',
  },
  {
    id: 'merge-4',
    topic: 'merge',
    kind: 'complexity',
    difficulty: 'medium',
    prompt: '归并排序相比快速排序，最大的“优势”和最大的“代价”分别是什么？|Compared to QuickSort, what are Merge Sort’s biggest advantage and biggest cost?',
    options: [
      '优势：最坏也稳保 O(n log n) 且稳定；代价：需要 O(n) 额外数组空间|Advantage: guaranteed O(n log n) worst-case & stable; Cost: O(n) extra buffer space',
      '优势：O(1) 额外空间；代价：最坏 O(n²)|Advantage: O(1) space; Cost: O(n²) worst case',
      '优势：最坏 O(n)；代价：不稳定|Advantage: O(n) worst case; Cost: unstable',
      '两者时间和空间完全一模一样|Identical time and space',
    ],
    answerIndex: 0,
    explanation: '归并排序永远稳定且绝不退化到 O(n²)，代价是数组版需要 O(n) 临时合并空间（链表归并除外，链表可 O(1) 额外指针空间）。|Guaranteed O(n log n) + stability, trading off O(n) auxiliary merge space on arrays.',
  },

  // ===================== Quick Sort (4) =====================
  {
    id: 'quick-1',
    topic: 'quick',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '你需要给内存里 100 万个不要求稳定性的整数原地排序，既追求极致平均速度，又不想再多申请 100 万个整数的临时数组。首选是？|You need to sort 1M integers in-place (stability not required) with top average speed and minimal extra RAM. What is the go-to choice?',
    options: [
      '随机化基准快速排序（或三路快排）|Randomized QuickSort (or 3-way QuickSort)',
      '冒泡排序|Bubble sort',
      '插入排序|Insertion sort',
      '选择排序|Selection sort',
    ],
    answerIndex: 0,
    explanation: '快排原地交换、顺序扫描缓存命中极高，只需 O(log n) 栈空间，是内存排序的平均速度王者。|In-place partitioning with great cache locality and O(log n) average stack makes QuickSort king of in-memory average speed.',
  },
  {
    id: 'quick-2',
    topic: 'quick',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '对 `[8, 3, 6, 1, 5]` 执行一趟 Lomuto 分区（选末尾元素 `pivot = 5`），分区完成后基准 `5` 最终落在哪个下标？|Running one Lomuto partition on `[8, 3, 6, 1, 5]` with `pivot = 5`, at which index does `5` land?',
    options: ['下标 0|Index 0', '下标 1|Index 1', '下标 2|Index 2', '下标 4|Index 4'],
    answerIndex: 2,
    explanation: '比 5 小的数只有 `3` 和 `1` 共 2 个，它们会被换到下标 0 和 1，因此 `pivot = 5` 必定落位在下标 2（数组为 `[3, 1, 5, 8, 6]`）！|Only two elements (3 and 1) are ≤ 5, so 5 settles at index 2: `[3, 1, 5, 8, 6]`.',
  },
  {
    id: 'quick-3',
    topic: 'quick',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段 C 语言快排一跑就死循环栈溢出，问题出在递归区间上，怎么修？|This C QuickSort hits infinite recursion and stack overflow. How do you fix the recursive calls?',
    code: {
      language: 'C',
      snippet: `void quick_sort(int a[], int lo, int hi) {
    if (lo >= hi) return;
    int p = partition(a, lo, hi); // Lomuto 分区，a[p] 已归位
    quick_sort(a, lo, p);
    quick_sort(a, p + 1, hi);
}`,
    },
    options: [
      '应改为 `quick_sort(a, lo, p - 1)`：若 p == hi，`(lo, p)` 区间完全没缩小导致无限递归！|Change to `quick_sort(a, lo, p - 1)`: if `p == hi`, `(lo, p)` never shrinks and recurses forever!',
      '应改为 `if (lo > hi) return;`|\`if (lo > hi) return;\`',
      '应先排右半边再排左半边|Sort right half before left half',
      'partition 应该返回 `lo`|partition should return `lo`',
    ],
    answerIndex: 0,
    explanation: 'Lomuto 分区后 `a[p]` 已经坐稳最终位置！如果 `p` 恰好等于 `hi`（基准本来就是最大值），`quick_sort(a, lo, p)` 又把完全一样的区间传了进去，瞬间无限递归！|Since Lomuto fixes `a[p]` in place, recursing `(lo, p)` loops forever whenever `p == hi`. Always exclude `p` via `(lo, p - 1)`!',
  },
  {
    id: 'quick-4',
    topic: 'quick',
    kind: 'complexity',
    difficulty: 'hard',
    prompt: '如果一个数组里有 10 万个完全相同的数字 `[7, 7, 7, ..., 7]`，对它跑朴素 Lomuto 单路快排会发生什么？|What happens when naive Lomuto QuickSort runs on 100,000 identical elements `[7, 7, ..., 7]`?',
    options: [
      '每次分区都极度偏斜，退化成 O(n²) 甚至爆栈（应改用三路快排）|Every partition splits 1 vs n−1, degrading to O(n²) (use 3-way QuickSort instead)',
      '只需 O(n) 立刻完成|Finishes instantly in O(n)',
      '稳定保持 O(n log n)|Stays O(n log n)',
      '结果会被排错|Produces wrong output',
    ],
    answerIndex: 0,
    explanation: '朴素 Lomuto 把所有 `<= pivot` 的元素全塞进左边，全相等数组每次只能切掉 1 个基准，直接 O(n²)！三路快排把 `== pivot` 全部聚在中间跳过递归，能秒杀全重复数组到 O(n)！|Naive Lomuto puts all equal keys on one side → O(n²)! 3-way partition groups `== pivot` in the middle for O(n) on all-equal inputs.',
  },

  // ===================== Heap Sort (4) =====================
  {
    id: 'heapSort-1',
    topic: 'heapSort',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '实时嵌入式系统内存极其紧张（严禁分配 O(n) 辅助数组），同时又绝不允许像快排那样偶尔退化到 O(n²)。哪个排序同时满足 **最坏 O(n log n) + O(1) 额外空间**？|A real-time system forbids O(n) extra buffers AND forbids O(n²) worst-case spikes. Which sort guarantees BOTH O(n log n) worst-case time AND O(1) extra space?',
    options: [
      '堆排序（Heap Sort）|Heap sort',
      '归并排序（需要 O(n) 空间）|Merge sort (needs O(n) space)',
      '快速排序（最坏 O(n²)）|QuickSort (O(n²) worst case)',
      '插入排序（最坏 O(n²)）|Insertion sort (O(n²) worst case)',
    ],
    answerIndex: 0,
    explanation: '堆排序是唯一在数组上同时做到“最坏确定 O(n log n)”且“严格 O(1) 原地空间”的经典排序！|Heap sort uniquely guarantees worst-case O(n log n) time with O(1) extra space in-place.',
  },
  {
    id: 'heapSort-2',
    topic: 'heapSort',
    kind: 'trace',
    difficulty: 'medium',
    prompt: '数组 `[9, 6, 7, 2, 4]` 已是大顶堆。堆排序下一步把堆顶 9 换到末尾并与剩余 4 个元素执行 `siftDown`，调整完后新数组是什么？|`[9, 6, 7, 2, 4]` is a max-heap. After swapping root 9 to the end and sifting down on the remaining 4 items, what is the array?',
    options: [
      '[7, 6, 4, 2, 9]',
      '[6, 4, 7, 2, 9]',
      '[4, 6, 7, 2, 9]',
      '[7, 4, 6, 2, 9]',
    ],
    answerIndex: 0,
    explanation: '9 与 4 互换得 `[4, 6, 7, 2 / 9]`；4 的左子是 6、右子是 7，较大孩子是 7，4 与 7 互换得 `[7, 6, 4, 2, 9]`！|Swap 9 & 4 → `[4,6,7,2,9]`; 4’s larger child is 7 → swap to get `[7, 6, 4, 2, 9]`.',
  },
  {
    id: 'heapSort-3',
    topic: 'heapSort',
    kind: 'debug',
    difficulty: 'medium',
    prompt: '下面这段 Python 堆排序跑完后数组居然是乱的！仔细看循环里传给 `sift_down` 的第二个参数出了什么错？|This Python heap sort produces unsorted output! What is wrong with the second argument to `sift_down`?',
    code: {
      language: 'Python',
      snippet: `for end in range(n - 1, 0, -1):
    a[0], a[end] = a[end], a[0]
    sift_down(0, n)    # Bug!`,
    },
    options: [
      '传成了总长度 `n`，导致已经排好放在末尾的大值又被抓回堆里打乱！应该传 `end`|Passing full length `n` pulls already-sorted trailing maxima back into the heap! Must pass `end`',
      '应该传 `end + 1`|Should pass `end + 1`',
      '应该先 `sift_down` 再交换 `a[0]` 和 `a[end]`|Should sift down before swapping',
      'range 应该从 0 跑到 n - 1|range should go forward',
    ],
    answerIndex: 0,
    explanation: '每把一个最大值换到 `a[end]`，剩余有效堆大小就缩小为 `end`！传 `n` 会把刚落位的冠军重新拖回堆顶。|After placing the champion at `end`, the active heap size shrinks to `end`!',
  },
  {
    id: 'heapSort-4',
    topic: 'heapSort',
    kind: 'complexity',
    difficulty: 'hard',
    prompt: '在 0-based 数组中自底向上建堆时，从最后一个非叶子节点 `n // 2 - 1` 倒序调用 `siftDown`，整个建堆阶段的时间复杂度是多少？|What is the time complexity of bottom-up heap construction (`siftDown` from `n // 2 - 1` down to `0`)?',
    options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'],
    answerIndex: 1,
    explanation: '这是算法经典惊喜结论：一半节点是叶子（下沉 0 步），1/4 节点最多下沉 1 步，1/8 最多 2 步……级数求和严格收敛到 **O(n)**！|Half the nodes are leaves (0 work), 1/4 sink ≤ 1 level, etc. — the geometric series sums strictly to **O(n)**!',
  },

  // ===================== Linear Search (4) =====================
  {
    id: 'linear-1',
    topic: 'linear',
    kind: 'scenario',
    difficulty: 'easy',
    prompt: '你收到一个包含 10 万个未排序随机 ID 的列表，**只需要查找一次**某个 ID 是否存在。哪种策略总耗时更少？|You receive an unsorted list of 100k IDs and need to check ONE target ID just once. Which approach is faster overall?',
    options: [
      '直接线性查找 O(n)，比“先 O(n log n) 排序再二分”更快|Plain O(n) linear search — faster than sorting in O(n log n) first',
      '先快速排序再二分查找|QuickSort then binary search',
      '先冒泡排序再二分查找|Bubble sort then binary search',
      '建一棵最小生成树|Build a Minimum Spanning Tree',
    ],
    answerIndex: 0,
    explanation: '单次查询时，排序本身就已经花了 O(n log n)，远不如直接 O(n) 扫一遍划算！只有多次反复查，预处理（排序或哈希）才回本。|For a single lookup, O(n) beats O(n log n) sorting upfront.',
  },
  {
    id: 'linear-2',
    topic: 'linear',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '对 `[9, 4, 7, 4, 2]` 执行返回“首次出现下标”的线性查找，查找目标 `4` 时共比较了几次？|Searching `[9, 4, 7, 4, 2]` linearly for the first occurrence of `4`, how many comparisons occur?',
    options: ['1 次|1', '2 次|2', '4 次|4', '5 次|5'],
    answerIndex: 1,
    explanation: '第 1 次看 `9 ≠ 4`，第 2 次看 `4 == 4` 立即命中返回下标 1，共比较 2 次。|Compare 9 (no), then 4 (hit!) → 2 comparisons.',
  },
  {
    id: 'linear-3',
    topic: 'linear',
    kind: 'debug',
    difficulty: 'easy',
    prompt: '下面这段 C 函数想找目标在数组中**第一次**出现的位置，但对 `[5, 3, 5, 8]` 查 `5` 却返回了 `2` 而不是 `0`，为什么？|This C function should return the FIRST index of `target`, but returns `2` instead of `0` on `[5, 3, 5, 8]`. Why?',
    code: {
      language: 'C',
      snippet: `int find_first(const int a[], int n, int target) {
    int ans = -1;
    for (int i = 0; i < n; i++) {
        if (a[i] == target) ans = i;
    }
    return ans;
}`,
    },
    options: [
      '命中后没有 `break` 或直接 `return i`，后面的重复值把 `ans` 覆盖成了最后一次出现的下标|Missing `break` or `return i` lets later matches overwrite `ans` with the last occurrence',
      'ans 应该初始化为 0|ans should start at 0',
      '循环条件应该写成 `i <= n`|Loop should be `i <= n`',
      'C 语言不支持在 for 循环里用 if|C forbids if inside for',
    ],
    answerIndex: 0,
    explanation: '找到第一个匹配后应立刻 `return i;`（或 `break;`），既得到首次位置又省去后面多余遍历！|Return `i` immediately on the first match to avoid overwriting and wasted work.',
  },
  {
    id: 'linear-4',
    topic: 'linear',
    kind: 'complexity',
    difficulty: 'easy',
    prompt: '对一个包含 n 个元素的链表查找某值是否存在，能否通过“二分查找”把时间降到 O(log n)？|Can binary search speed up searching a sorted singly linked list to O(log n)?',
    options: [
      '不能，链表无法 O(1) 随机跳到中点，找中点本身就需要 O(n)|No — linked lists lack O(1) random access, so finding the midpoint itself takes O(n)',
      '可以，只要链表排好序就能 O(log n)|Yes, any sorted linked list gives O(log n)',
      '可以，把表头指向表尾就行|Yes, just link head to tail',
      '链表只能用堆排序查找|Linked lists require heap sort',
    ],
    answerIndex: 0,
    explanation: '二分查找有两个刚性前提：**单调有序 + O(1) 随机访问**。链表不支持下标直达，想快速查找需要跳表（Skip List）或平衡树！|Binary search requires BOTH sorted order AND O(1) random indexing; linked lists need a Skip List or BST for O(log n) lookup.',
  },

  // ===================== Binary Search (4) =====================
  {
    id: 'binary-1',
    topic: 'binary',
    kind: 'scenario',
    difficulty: 'medium',
    prompt: '你要用 D 天把一批包裹按顺序运完，船的载重越大所需天数越少（单调性明显）。想求“能在 D 天内运完的最小船载重”，最经典高效的思路是？|You must ship packages within D days; higher ship capacity monotonically reduces required days. How do you find the minimum feasible capacity?',
    options: [
      '二分答案：对载重区间 [max(w), sum(w)] 二分，每次 O(n) 验证能否在 D 天内运完|Binary search on the answer over [max(w), sum(w)] with an O(n) feasibility check',
      '把包裹排序后用冒泡|Sort packages with bubble sort',
      '跑一遍 Floyd–Warshall|Run Floyd–Warshall',
      '随机猜 10 次载重|Guess 10 random capacities',
    ],
    answerIndex: 0,
    explanation: '“最小化最大值 / 最小可行阈值”具有清晰的“左全不行、右全行”单调分界，是**二分答案**的招牌战场！|Monotonic feasibility ("False…False, True…True") is the classic signature of Binary Search on the Answer!',
  },
  {
    id: 'binary-2',
    topic: 'binary',
    kind: 'trace',
    difficulty: 'easy',
    prompt: '在有序数组 `[2, 5, 8, 12, 16, 23, 38]` 中用标准闭区间二分查找 `target = 16`，第一次比较的 `mid` 元素是 `12`，那么接下来区间 `[lo, hi]` 会更新为？|Binary searching `[2, 5, 8, 12, 16, 23, 38]` for `16`: first `mid` hits `12` (index 3). What does `[lo, hi]` become next?',
    options: ['[0, 2]', '[3, 6]', '[4, 6]', '[4, 5]'],
    answerIndex: 2,
    explanation: '因为 `a[3] = 12 < 16`，下标 0..3（含 3 本身）全排除，`lo = mid + 1 = 4`，`hi` 保持 `6` → `[4, 6]`！|Since `a[3] = 12 < 16`, discard `0..3` so `lo = mid + 1 = 4` and `hi = 6` → `[4, 6]`.',
  },
  {
    id: 'binary-3',
    topic: 'binary',
    kind: 'debug',
    difficulty: 'hard',
    prompt: '下面这段找“第一个 ≥ target 的下标”的 Python 代码，在输入 `a = [1, 3], target = 3` 时竟然死循环了！为什么？|This Python lower-bound binary search hangs forever on `a = [1, 3], target = 3`! Why?',
    code: {
      language: 'Python',
      snippet: `lo, hi = 0, len(a) - 1
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] < target:
        lo = mid          # Bug!
    else:
        hi = mid`,
    },
    options: [
      '当只剩 [0, 1] 时 `mid = 0`，`a[0]=1 < 3` 执行 `lo = mid` 还是 0，区间原地死循环！应写 `lo = mid + 1`|On `[0, 1]`, `mid = 0` and `lo = mid` stays 0 forever! Must write `lo = mid + 1`',
      'while 条件应该写成 `lo <= hi`|Should use `lo <= hi`',
      '`hi = mid` 应该改成 `hi = mid + 1`|Should be `hi = mid + 1`',
      'Python 的 `//` 不能用于偶数|Python `//` fails on even numbers',
    ],
    answerIndex: 0,
    explanation: '因为 `a[mid] < target` 已经证明 `mid` 绝不可能是答案，必须写 `lo = mid + 1` 才能严格缩小区间！这是二分最经典的死循环坑。|`a[mid] < target` rules out `mid`, so `lo = mid + 1` is required to make progress when `lo + 1 == hi`.',
  },
  {
    id: 'binary-4',
    topic: 'binary',
    kind: 'complexity',
    difficulty: 'easy',
    prompt: '在 C 语言中写二分查找时，为什么老手都强迫症般写成 `int mid = lo + (hi - lo) / 2;` 而不是 `(lo + hi) / 2`？|Why do C/C++ veterans always write `lo + (hi - lo) / 2` instead of `(lo + hi) / 2`?',
    options: [
      '防止 `lo` 和 `hi` 都很大时 `lo + hi` 超过 32 位 `int` 上限导致整数溢出成负数|Prevents signed 32-bit integer overflow when `lo + hi > INT_MAX`',
      '因为 `(lo + hi) / 2` 算出来的数学结果不一样|Because they yield different math results',
      '因为 C 语言里除法优先级低于加法|Because division has lower precedence than addition',
      '为了让复杂度变成 O(1)|To make it O(1)',
    ],
    answerIndex: 0,
    explanation: '当数组极大或“二分答案”的边界超过 15 亿时，`lo + hi` 会溢出 32 位有符号整数上限（21.47 亿）变成负数导致段错误！`lo + (hi - lo) / 2` 永不溢出。|When `lo + hi` exceeds 2³¹−1, `(lo + hi)` overflows negative; `lo + (hi - lo) / 2` is mathematically identical and overflow-safe!',
  },
]
