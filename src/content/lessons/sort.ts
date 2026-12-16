import type { LessonDeepDive } from './types'

export const sortLessons: Record<'bubble' | 'selection' | 'insertion' | 'merge' | 'quick' | 'heapSort', LessonDeepDive> = {
  bubble: {
    metaphor: {
      title: '水底气泡咕噜往上冒：每扫一趟，最大的数就被“顶”到最右边|Bubbles Rising in Water: Each Pass Floats the Biggest Value to the Right',
      story:
        '想象体育课排队按身高站成一排，老师让你俩俩比较相邻同学：只要左边比右边高，就立刻互换位置。第一轮从头走到尾，全场最高的那位同学肯定一路被换到队伍最末尾“落座”；第二轮只需走到倒数第二位，第二高的同学就位……就像大泡泡不断浮到水面，所以叫冒泡排序！|Picture students lining up by height: compare every adjacent pair and swap whenever the left student is taller. After one sweep, the tallest student is guaranteed to reach the far right end—just like the biggest bubble floating to the surface!',
    },
    intuition: [
      '冒泡排序每轮只做一件极简单的事：不断消除**相邻的逆序对**（`a[j] > a[j+1]`）。只要整个数组已经排好序，就不会再发生哪怕一次交换。|Each pass simply swaps adjacent out-of-order pairs (`a[j] > a[j+1]`).',
      '记住一个超级实用的小优化：**加一个 `swapped` 标志位**。如果整整扫完一轮，一次交换都没发生，说明队伍已经彻底整齐了，直接提前收工！这能让已排序数组的耗时从 O(n²) 直接降到 **O(n)**。|Add a `swapped` flag: if an entire pass makes zero swaps, the array is already sorted—exit early in **O(n)**!',
      '因为只在严格大于 `>` 时才交换（相等时不换），两个一样大的元素绝不会互相翻越，所以冒泡排序是**稳定排序**。|Swapping only on strict `>` preserves equal-element order, making bubble sort **stable**.',
    ],
    walkthrough: {
      input: '数组 [5, 1, 4, 2]|Array [5, 1, 4, 2]',
      steps: [
        { label: '第 1 轮|Pass 1', detail: '5>1 换→[1,5,4,2]；5>4 换→[1,4,5,2]；5>2 换→[1,4,2,5]。最大值 5 落位！|5>1→[1,5,4,2]; 5>4→[1,4,5,2]; 5>2→[1,4,2,5]. Max 5 settled!' },
        { label: '第 2 轮|Pass 2', detail: '只需扫前 3 个：1<4 不换；4>2 换→[1,2,4,5]。次大值 4 落位！|Scan first 3: 1<4 ok; 4>2→[1,2,4,5]. 4 settled!' },
        { label: '第 3 轮早停|Pass 3 Early Exit', detail: '扫前 2 个：1<2 未发生任何交换（swapped=false），直接结束！|1<2 with zero swaps (swapped=false) → done early!' },
      ],
    },
    invariant: '第 `i` 轮结束后，数组末尾的 `i` 个元素已经处于最终有序位置，后续轮次无需再碰它们。|After pass `i`, the last `i` elements are in their final sorted positions.',
    pitfalls: [
      {
        wrong: '把判断写成 `a[j] >= a[j+1]`|Writing `a[j] >= a[j+1]` instead of `>`',
        fix: '相等也交换不仅白做无用功，还会破坏排序的**稳定性**！务必严格用 `>`。|Swapping equal items wastes work and destroys stability; always use strict `>`.',
      },
      {
        wrong: '内层循环上限写成 `j < n` 导致访问 `a[j+1]` 数组越界|Looping `j < n` and reading `a[j+1]` out of bounds',
        fix: '每轮内层上限必须是 `j < n - 1 - i`，既防止越界又跳过末尾已就位的元素。|Bound the inner loop by `j < n - 1 - i` to avoid out-of-bounds reads and skip settled elements.',
      },
      {
        wrong: '忘了加 `swapped` 提前退出，导致面对有序数组也傻跑 O(n²)|Omitting the `swapped` early-exit check',
        fix: '加上布尔标志位只需 3 行代码，就能让最好情况达到 O(n)。|Three extra lines for `swapped` unlock O(n) best-case speed.',
      },
    ],
    complexityNote:
      '最坏/平均情况约需 n(n−1)/2 次比较与交换，时间 **O(n²)**；带早停优化时对已排序数组为 **O(n)**；原地排序辅助空间 **O(1)**，**稳定**。|Average/worst time **O(n²)**, best **O(n)** with early exit, in-place **O(1)** space, **stable**.',
    referenceCode: {
      Python: `def bubble_sort(a):
    n = len(a)
    for i in range(n - 1):
        swapped = False
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break  # 本轮零交换，已有序
    return a`,
      C: `void bubble_sort(int a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int swapped = 0;
        for (int j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) {
                int tmp = a[j];
                a[j] = a[j + 1];
                a[j + 1] = tmp;
                swapped = 1;
            }
        }
        if (!swapped) break; /* 提前结束 */
    }
}`,
      'C++': `#include <utility>
#include <vector>
using namespace std;

void bubbleSort(vector<int>& a) {
    int n = a.size();
    for (int i = 0; i < n - 1; i++) {
        bool swapped = false;
        for (int j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) { swap(a[j], a[j + 1]); swapped = true; }
        }
        if (!swapped) break;
    }
}`,
      JavaScript: `function bubbleSort(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - 1 - i; j++) {
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return a;
}`,
    },
  },

  selection: {
    metaphor: {
      title: '挑水果只换一次手：扫完全场找最小的，一把拎到最前面|Picking the Smallest Apple First: One Swap per Round',
      story:
        '冒泡排序一路上不停地换位置，手忙脚乱。选择排序淡定得多：它先用眼睛把剩下没排好的水果全瞄一遍，**记住最轻那颗的下标 `minIdx`**，等整排看完，才伸手把它和当前排头**一次性对换**。所以它每一轮最多只写内存交换 1 次！|Unlike bubble sort’s nonstop swapping, selection sort calmly scans the unsorted suffix to find the smallest item’s index `minIdx`, then swaps it into place **once** per pass.',
    },
    intuition: [
      '把数组想象成左右两段：左边 `[0..i-1]` 是已经按从小到大摆好的“成品区”，右边 `[i..n-1]` 是乱糟糟的“待选区”。每轮从待选区挑出最小值放到位置 `i`，成品区扩大 1 格。|Split the array into a sorted prefix `[0..i-1]` and an unsorted suffix `[i..n-1]`; each round moves the suffix minimum to index `i`.',
      '选择排序有一个鲜明特点：**不管原数组是不是已经排好序，它都要老老实实比较 n(n−1)/2 次**（因为不看完不敢断言谁最小），所以最好和最坏时间都是 O(n²)。|Even on an already sorted array, selection sort still scans the full suffix every round, so best and worst time are both O(n²).',
      '但它的**交换次数极少**（最多 `n - 1` 次），在写入成本极高的存储介质（如 EEPROM / Flash）上反而是独特优势。|Its strength is minimal writes: at most `n - 1` swaps total.',
    ],
    walkthrough: {
      input: '数组 [6, 3, 8, 2]|Array [6, 3, 8, 2]',
      steps: [
        { label: 'i = 0|i = 0', detail: '扫描 [6,3,8,2] 找到最小值 2（下标 3），与 a[0]=6 交换 → [2, 3, 8, 6]。|Min in [6,3,8,2] is 2 (idx 3); swap with 6 → [2, 3, 8, 6].' },
        { label: 'i = 1|i = 1', detail: '扫描 [3,8,6] 最小值就是 3（下标 1），无需交换 → [2, 3, 8, 6]。|Min in [3,8,6] is already 3 → no swap.' },
        { label: 'i = 2|i = 2', detail: '扫描 [8,6] 最小值为 6（下标 3），与 a[2]=8 交换 → [2, 3, 6, 8] 排序完成！|Min in [8,6] is 6; swap with 8 → [2, 3, 6, 8] done!' },
      ],
    },
    invariant: '第 `i` 轮开始前，前 `i` 个元素已是全局最小的 `i` 个数且按升序排好。|Before iteration `i`, the first `i` elements hold the `i` smallest values in sorted order.',
    pitfalls: [
      {
        wrong: '以为选择排序是稳定排序|Assuming selection sort is stable',
        fix: '反例 `[5a, 5b, 2]`：第一轮把 `2` 和 `5a` 跨距离对换，变成 `[2, 5b, 5a]`——两个 5 的相对顺序颠倒了！所以它是**不稳定**排序。|Counterexample `[5a, 5b, 2]`: swapping `2` with `5a` gives `[2, 5b, 5a]`, reversing equal keys → **unstable**.',
      },
      {
        wrong: '每发现一个更小的数就立刻交换，而不是记录 `minIdx`|Swapping immediately on every smaller element instead of tracking `minIdx`',
        fix: '循环里只更新下标 `minIdx = j`，等内层循环彻底结束再交换一次，才保住“最多 n−1 次交换”的优势。|Update only `minIdx = j` inside the loop and swap once after the loop finishes.',
      },
      {
        wrong: '当 `minIdx == i` 时还做无意义的自交换|Performing a redundant self-swap when `minIdx == i`',
        fix: '加一句 `if (minIdx != i)` 避免自己和自己交换（尤其用异或交换时自交换会直接把数清零！）。|Guard with `if (minIdx != i)` before swapping.',
      },
    ],
    complexityNote:
      '无论数据是否有序，比较次数恒为 n(n−1)/2，时间复杂度恒为 **O(n²)**；交换次数最多 **O(n)**；原地空间 **O(1)**，**不稳定**。|Comparisons are always n(n−1)/2 → **O(n²)** time, at most **O(n)** swaps, **O(1)** space, **unstable**.',
    referenceCode: {
      Python: `def selection_sort(a):
    n = len(a)
    for i in range(n - 1):
        min_idx = i
        for j in range(i + 1, n):
            if a[j] < a[min_idx]:
                min_idx = j
        if min_idx != i:
            a[i], a[min_idx] = a[min_idx], a[i]
    return a`,
      C: `void selection_sort(int a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int min_idx = i;
        for (int j = i + 1; j < n; j++) {
            if (a[j] < a[min_idx]) min_idx = j;
        }
        if (min_idx != i) {
            int tmp = a[i];
            a[i] = a[min_idx];
            a[min_idx] = tmp;
        }
    }
}`,
      'C++': `#include <utility>
#include <vector>
using namespace std;

void selectionSort(vector<int>& a) {
    int n = a.size();
    for (int i = 0; i < n - 1; i++) {
        int m = i;
        for (int j = i + 1; j < n; j++)
            if (a[j] < a[m]) m = j;
        if (m != i) swap(a[i], a[m]);
    }
}`,
      JavaScript: `function selectionSort(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let minIdx = i;
    for (let j = i + 1; j < a.length; j++) {
      if (a[j] < a[minIdx]) minIdx = j;
    }
    if (minIdx !== i) [a[i], a[minIdx]] = [a[minIdx], a[i]];
  }
  return a;
}`,
    },
  },

  insertion: {
    metaphor: {
      title: '打扑克牌理手牌：摸起一张新牌，往左插进合适缝隙|Sorting Playing Cards in Your Hand: Slide Larger Cards Right and Insert',
      story:
        '你打斗地主摸牌时，左手里的牌永远是从小到大理好的。右手刚摸起一张 `6`，你从右往左看左手里的牌：比 `6` 大的 `9`、`8`、`7` 依次往右挪一格腾出空位，一看到 `5 ≤ 6` 就停下，把 `6` 顺手插进空位！这就是插入排序——人类最本能、且对**小数组和几乎有序数组快到飞起**的排序。|When sorting playing cards in your hand, your left hand stays sorted. Picking up a new card `key`, you shift bigger cards right until finding one `≤ key`, then drop `key` into the gap!',
    },
    intuition: [
      '别小看 O(n²) 的插入排序！Java、Python（Timsort）、C++（Introsort）等工业级标准库排序，在把大数组拆到**小于 16~32 个元素**时，全部会切换成**插入排序**收尾！因为它的常数极小、对 CPU 缓存极其友好。|Industrial standard sorts (Timsort in Python, Introsort in C++) switch to insertion sort on small subarrays (< 16–32 items) because of tiny constant overhead and great cache locality.',
      '相比冒泡排序反复 3 次赋值的“交换”，插入排序只是把更大的元素单向“平移”（每次 1 次赋值），最后再把暂存的 `key` 落回空位，速度通常比冒泡快好几倍。|Shifting takes 1 assignment per step instead of 3 for a swap, making insertion sort much faster than bubble sort in practice.',
      '如果数据**本来就接近有序**（比如刚新增了两条最新日志），每个元素向左看一两步就停下，整体接近 **O(n)**！|On nearly sorted data, each element shifts only a step or two, running in near **O(n)** time.',
    ],
    walkthrough: {
      input: '数组 [5, 2, 4, 3]|Array [5, 2, 4, 3]',
      steps: [
        { label: '插入 2|Insert 2', detail: '左手已有 [5]。摸起 key=2，5>2 右移→[5,5]，放入 2 → [2, 5, 4, 3]。|key=2: shift 5 right → [2, 5, 4, 3].' },
        { label: '插入 4|Insert 4', detail: '左手 [2,5]。摸起 key=4，5>4 右移，遇到 2≤4 停下，放入 4 → [2, 4, 5, 3]。|key=4: shift 5 right, stop at 2 → [2, 4, 5, 3].' },
        { label: '插入 3|Insert 3', detail: '左手 [2,4,5]。摸起 key=3，5、4 依次右移，遇到 2 停下 → [2, 3, 4, 5] 完成！|key=3: shift 5 and 4 right, stop at 2 → [2, 3, 4, 5]!' },
      ],
    },
    invariant: '第 `i` 轮结束后，前缀 `a[0..i]` 内部始终有序（尽管后面还可能有更小的数会插进来）。|After iteration `i`, the prefix `a[0..i]` is sorted internally.',
    pitfalls: [
      {
        wrong: '移动前忘记把 `a[i]` 先存到临时变量 `key` 里|Shifting elements without saving `key = a[i]` first',
        fix: '`a[j] = a[j-1]` 第一步就会直接覆盖掉 `a[i]`！必须先把待插牌捏在手里（`int key = a[i];`）。|Always save `key = a[i]` before shifting, or the very first shift overwrites it!',
      },
      {
        wrong: 'while 条件把 `j >= 0 && a[j] > key` 顺序写反成 `a[j] > key && j >= 0`|Checking `a[j] > key` before `j >= 0`',
        fix: '在 C/C++ 中当 `j = -1` 时先读 `a[-1]` 会触发越界未定义行为！索引边界判断永远放前面。|Always check bounds (`j >= 0`) BEFORE indexing `a[j]` to avoid out-of-bounds reads in C/C++.',
      },
      {
        wrong: '把条件写成 `a[j] >= key` 导致相等元素继续右移|Using `a[j] >= key` instead of `>`',
        fix: '遇到相等元素应立刻停下把新牌插在它右侧，这样才能保持**稳定排序**。|Stop at equal values (`a[j] > key`) to preserve stability.',
      },
    ],
    complexityNote:
      '逆序最坏 **O(n²)**，基本有序时最好 **O(n)**（实际耗时与数组逆序对总数成正比）；原地 **O(1)** 空间，**稳定**。|Worst **O(n²)**, best **O(n)** (proportional to inversions), **O(1)** space, **stable**.',
    referenceCode: {
      Python: `def insertion_sort(a):
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]  # 比 key 大的牌依次右移
            j -= 1
        a[j + 1] = key       # 把 key 插进腾出的空位
    return a`,
      C: `void insertion_sort(int a[], int n) {
    for (int i = 1; i < n; i++) {
        int key = a[i];
        int j = i - 1;
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;
    }
}`,
      'C++': `#include <vector>
using namespace std;

void insertionSort(vector<int>& a) {
    for (int i = 1; i < (int)a.size(); i++) {
        int key = a[i], j = i - 1;
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;
    }
}`,
      JavaScript: `function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
  }
  return a;
}`,
    },
  },

  merge: {
    metaphor: {
      title: '把两叠已经理好的扑克牌，像拉拉链一样合并成一叠|Zipping Together Two Already-Sorted Decks of Cards',
      story:
        '给你 1000 张乱牌，一个人硬排太慢了。归并排序采用**分治（Divide & Conquer）**绝招：对半拆成两叠 500 张交给两个助手，助手再拆成 250 张……拆到每人手里只剩 **1 张牌（天然有序！）**。然后开始“拉拉链”合并：左手看左叠最上面那张，右手看右叠最上面那张，谁小就把谁放进新叠——每放一张只比较 1 次，快得惊人！|Split 1000 cards in half recursively until every pile has 1 card (trivially sorted!). Then zip pairs of sorted piles back together: compare only the top card of each pile and pick the smaller one.',
    },
    intuition: [
      '归并排序由两步组成：**先“分”后“合”**。“分”只是不断算中点 `mid = (lo + hi) / 2`，真正干活的是“合（Merge）”——用双指针 `i`、`j` 线性扫过左右两段有序数组，拼成一个更大的有序数组。|Splitting only computes `mid`; the real work is the linear-time two-pointer `merge` step.',
      '为什么它永远是 **O(n log n)** 绝不翻车？因为不管输入是正序、逆序还是全重复，它每次都铁面无私地**精准对半切**，树高恒为 $\log_2 n$ 层，每层合并总共扫过 $n$ 个元素，总功恒为 $n \log_2 n$！|Because it always splits evenly in half, the recursion depth is strictly log₂ n and each level does O(n) work—guaranteed **O(n log n)** even in the worst case.',
      '归并排序还是**外部排序**（给 100GB 内存放不下的磁盘文件排序）和**统计数组逆序对**的绝对王者，且天然**稳定**。|Merge sort powers external disk sorting, inversion counting, and guarantees stability.',
    ],
    walkthrough: {
      input: '数组 [6, 2, 8, 1]|Array [6, 2, 8, 1]',
      steps: [
        { label: '对半拆到底|Split to Singles', detail: '[6,2,8,1] → [6,2] & [8,1] → [6] [2] [8] [1]，单元素天然有序。|Split into [6], [2], [8], [1] — each single item is sorted.' },
        { label: '第一层合并|Merge Pairs', detail: '[6] 与 [2] 拉链合并得 [2,6]；[8] 与 [1] 合并得 [1,8]。|Merge [6]+[2]→[2,6], and [8]+[1]→[1,8].' },
        { label: '最终拉链合并|Final Merge', detail: '比较 [2,6] 与 [1,8] 队首：取 1 → 取 2 → 取 6 → 取 8，得到 [1, 2, 6, 8]！|Compare fronts of [2,6] & [1,8]: pick 1, 2, 6, 8 → [1, 2, 6, 8]!' },
      ],
    },
    invariant: '每次 `merge(lo, mid, hi)` 开始前，`a[lo..mid]` 与 `a[mid+1..hi]` 分别有序；结束后整个 `a[lo..hi]` 有序。|Before `merge`, both halves are sorted; afterward `a[lo..hi]` is completely sorted.',
    pitfalls: [
      {
        wrong: '相等时取右半边（`left[i] < right[j]` 才取左）|Taking the right element on ties (`left[i] < right[j]`)',
        fix: '必须写 **`left[i] <= right[j]`** 时优先取左半边！这样才能保证原本排在前面的相等元素依然在前面（保持稳定性）。|Always pick the left half on ties (`left[i] <= right[j]`) to preserve stability!',
      },
      {
        wrong: '在 C/C++ 里每次递归都 `malloc`/`new` 一个新数组|Allocating a brand-new temp buffer inside every recursive call',
        fix: '频繁分配释放内存极慢。最佳实践是在最外层**一次性申请**一个大小为 `n` 的 `tmp` 缓冲区反复复用！|Allocate one reusable O(n) `tmp` buffer upfront and pass it into recursion.',
      },
      {
        wrong: '合并循环结束后忘记把左/右半边剩下的尾巴拷完|Forgetting to drain remaining tail elements after one half finishes',
        fix: '双指针退出后，左半边或右半边必有一侧还有剩余，需要两个 `while` 把尾巴接上。|Drain both leftover tails after the main two-pointer loop.',
      },
    ],
    complexityNote:
      '最好、平均、最坏时间复杂度全都是稳定的 **O(n log n)**；需要一个临时合并数组，辅助空间 **O(n)**；**稳定排序**。|Best, average, and worst time are all **O(n log n)**; requires **O(n)** extra buffer space; **stable**.',
    referenceCode: {
      Python: `def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left = merge_sort(a[:mid])
    right = merge_sort(a[mid:])

    res, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:  # <= 保证稳定
            res.append(left[i]); i += 1
        else:
            res.append(right[j]); j += 1
    res.extend(left[i:])
    res.extend(right[j:])
    return res`,
      C: `#include <stdlib.h>

static void merge_range(int a[], int tmp[], int lo, int mid, int hi) {
    int i = lo, j = mid + 1, k = lo;
    while (i <= mid && j <= hi) {
        if (a[i] <= a[j]) tmp[k++] = a[i++]; /* <= 保持稳定 */
        else tmp[k++] = a[j++];
    }
    while (i <= mid) tmp[k++] = a[i++];
    while (j <= hi)  tmp[k++] = a[j++];
    for (int p = lo; p <= hi; p++) a[p] = tmp[p];
}

static void ms(int a[], int tmp[], int lo, int hi) {
    if (lo >= hi) return;
    int mid = lo + (hi - lo) / 2;
    ms(a, tmp, lo, mid);
    ms(a, tmp, mid + 1, hi);
    merge_range(a, tmp, lo, mid, hi);
}

void merge_sort(int a[], int n) {
    int *tmp = (int *)malloc((size_t)n * sizeof(int));
    if (!tmp) return;
    ms(a, tmp, 0, n - 1);
    free(tmp);
}`,
      'C++': `#include <vector>
using namespace std;

void mergeSort(vector<int>& a, vector<int>& tmp, int lo, int hi) {
    if (lo >= hi) return;
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, tmp, lo, mid);
    mergeSort(a, tmp, mid + 1, hi);
    int i = lo, j = mid + 1, k = lo;
    while (i <= mid && j <= hi) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
    while (i <= mid) tmp[k++] = a[i++];
    while (j <= hi) tmp[k++] = a[j++];
    for (int p = lo; p <= hi; p++) a[p] = tmp[p];
}`,
      JavaScript: `function mergeSort(a) {
  if (a.length <= 1) return a;
  const mid = a.length >> 1;
  const L = mergeSort(a.slice(0, mid));
  const R = mergeSort(a.slice(mid));
  const out = [];
  let i = 0, j = 0;
  while (i < L.length && j < R.length) out.push(L[i] <= R[j] ? L[i++] : R[j++]);
  return out.concat(L.slice(i), R.slice(j));
}`,
    },
  },

  quick: {
    metaphor: {
      title: '找一个同学当标杆：比他矮的站左边，比他高的站右边|Pick a Reference Student: Shorter on the Left, Taller on the Right',
      story:
        '快速排序和归并排序正好反着干：归并是“随便对半切，回来再费劲合”；快排是**“先费劲分好家，回来根本不用合”**！每次随便抓一个基准值 `pivot`（标杆），把所有比它小的赶到左边、比它大的赶到右边。这一趟一完，`pivot` 就已经坐上了自己**天命所归的最终座位**！接着左右两边各自如法炮制，全程原地交换，几乎不占额外内存，实际跑起来快如闪电。|QuickSort is the mirror image of MergeSort: instead of merging after recursion, it **partitions upfront** around a `pivot`—smaller left, larger right. Once partitioned, the pivot sits in its final home forever, and no merge step is needed!',
    },
    intuition: [
      '初学者最容易卡壳的是**分区（Partition）怎么原地完成**。Lomuto 分区非常直观：选末尾元素当 `pivot`，用指针 `i` 标出“小于等于区的右边界”，用 `j` 从左扫到右——每看到 `a[j] <= pivot`，就把它换到 `i` 位置并让 `i++`。扫完后把 `pivot` 换到 `i`，完美分家！|Lomuto partition keeps `i` at the boundary of the `≤ pivot` zone: scan `j` across, swap any `a[j] <= pivot` into `a[i++]`, then place `pivot` at `i`.',
      '快排唯一的死穴是**选到极差的基准**：如果数组本来已经有序，你还每次死板选最右端当 `pivot`，每次只能切掉 1 个元素，退化成 **O(n²)**！解法超简单：**随机选一个基准**（或三数取中），就把最坏概率压到几乎为零。|Picking the last element on an already-sorted array causes O(n²) worst case! **Randomizing the pivot** (or median-of-three) eliminates this trap.',
      '因为分区会把远处的元素跨位置换过来，快排是**不稳定排序**；但它原地操作、缓存命中率极高，平均速度傲视群雄。|QuickSort is **unstable**, but in-place and cache-friendly—making it blazingly fast in practice.',
    ],
    walkthrough: {
      input: '数组 [7, 3, 9, 2, 5]，选末项 pivot = 5|Array [7, 3, 9, 2, 5], pivot = 5',
      steps: [
        { label: 'j=0 (7>5)|j=0', detail: '7 > 5 不动，i=0。|7 > 5: skip, i stays 0.' },
        { label: 'j=1 (3≤5)|j=1', detail: '3 ≤ 5，换到 i=0 → [3, 7, 9, 2, 5]，i 变为 1。|3 ≤ 5: swap into i=0 → [3, 7, 9, 2, 5], i=1.' },
        { label: 'j=2,3|j=2,3', detail: '跳过 9；遇到 2 ≤ 5 换到 i=1 → [3, 2, 9, 7, 5]，i 变为 2。|Skip 9; swap 2 into i=1 → [3, 2, 9, 7, 5], i=2.' },
        { label: '基准归位|Place Pivot', detail: '把 pivot=5 换到 i=2 → [3, 2, 5, 7, 9]！5 已永久就位，递归排 [3,2] 和 [7,9]。|Swap pivot 5 to i=2 → [3, 2, 5, 7, 9]! Recurse on [3,2] and [7,9].' },
      ],
    },
    invariant: '分区结束后，`a[p]` 位于最终排序位置，左侧所有元素 `≤ a[p]`，右侧所有元素 `≥ a[p]`。|After partition, `a[p]` is in its final slot with all elements left `≤ a[p]` and right `≥ a[p]`.',
    pitfalls: [
      {
        wrong: '面对大量**重复元素**（如 `[5,5,5,...,5]`）只用朴素 Lomuto 分区|Using naive Lomuto partition on arrays with many duplicates',
        fix: '大量重复元素会让朴素分区一边倒退化成 O(n²)。遇到多重复值应改用**双路（Hoare）或三路快排**（`< pivot`、`== pivot`、`> pivot`）。|Use Hoare two-way or 3-way Dutch National Flag partition when duplicates are common.',
      },
      {
        wrong: '递归时忘记跳过基准 `p`，写成 `quickSort(lo, p)` 与 `quickSort(p, hi)`|Forgetting to exclude `p` in recursive ranges',
        fix: '基准 `p` 已经归位！Lomuto 必须递归 `(lo, p - 1)` 和 `(p + 1, hi)`，否则必然无限递归爆栈！|Exclude `p`: recurse on `(lo, p - 1)` and `(p + 1, hi)` so subproblems strictly shrink.',
      },
      {
        wrong: '固定选第一个或最后一个元素当基准而不随机化|Always choosing the first/last element as pivot without randomization',
        fix: '只需分区前加一句“把随机下标和 `hi` 交换”，就能防止有序数组触发 O(n²) 退化。|Swap a random index in `[lo, hi]` with `hi` before partitioning.',
      },
    ],
    complexityNote:
      '平均时间 **O(n log n)**，最坏退化 **O(n²)**（随机化基准可极高概率避免）；递归调用栈平均 **O(log n)**、最坏 **O(n)**；**不稳定**。|Average **O(n log n)** time, **O(n²)** worst case (prevented by random pivot), **O(log n)** average stack space, **unstable**.',
    referenceCode: {
      Python: `import random

def quick_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo >= hi:
        return a

    # 随机选基准，防有序数组退化
    r = random.randint(lo, hi)
    a[r], a[hi] = a[hi], a[r]
    pivot = a[hi]

    i = lo
    for j in range(lo, hi):
        if a[j] <= pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]

    quick_sort(a, lo, i - 1)
    quick_sort(a, i + 1, hi)
    return a`,
      C: `static void swap_int(int *x, int *y) {
    int t = *x; *x = *y; *y = t;
}

static int partition(int a[], int lo, int hi) {
    int mid = lo + (hi - lo) / 2;
    swap_int(&a[mid], &a[hi]);   /* 选中点当基准，防有序退化 */
    int pivot = a[hi];
    int i = lo;
    for (int j = lo; j < hi; j++) {
        if (a[j] <= pivot) {
            swap_int(&a[i], &a[j]);
            i++;
        }
    }
    swap_int(&a[i], &a[hi]);
    return i;
}

void quick_sort(int a[], int lo, int hi) {
    if (lo >= hi) return;
    int p = partition(a, lo, hi);
    quick_sort(a, lo, p - 1);
    quick_sort(a, p + 1, hi);
}`,
      'C++': `#include <utility>
#include <vector>
using namespace std;

void quickSort(vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;
    swap(a[lo + (hi - lo) / 2], a[hi]);
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; j++)
        if (a[j] <= pivot) swap(a[i++], a[j]);
    swap(a[i], a[hi]);
    quickSort(a, lo, i - 1);
    quickSort(a, i + 1, hi);
}`,
      JavaScript: `function quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a;
  const mid = (lo + hi) >> 1;
  [a[mid], a[hi]] = [a[hi], a[mid]];
  const pivot = a[hi];
  let i = lo;
  for (let j = lo; j < hi; j++) {
    if (a[j] <= pivot) { [a[i], a[j]] = [a[j], a[i]]; i++; }
  }
  [a[i], a[hi]] = [a[hi], a[i]];
  quickSort(a, lo, i - 1);
  quickSort(a, i + 1, hi);
  return a;
}`,
    },
  },

  heapSort: {
    metaphor: {
      title: '打擂台淘汰赛：每轮把擂主请上领奖台，剩下的再比出新擂主|King-of-the-Hill Tournament: Crown the Champion, Shrink the Arena',
      story:
        '选择排序之所以慢，是因为每找一次最大值都要把全场重新扫一遍。堆排序机智地先把所有人排成一个**大顶堆金字塔**（老板永远站在塔尖 `a[0]`）。第一轮直接把塔尖老大换到数组最末尾“领奖退休”，然后把堆尺寸减 1，让临时顶上来的小兵一路向下比武（下沉 `siftDown`），只需 $\log n$ 次比较就能重新推举出新擂主！|Selection sort rescans everything every round. Heap sort organizes elements into a **max-heap pyramid** (champion at `a[0]`), swaps the champion to the end, shrinks the heap by 1, and runs O(log n) `siftDown` to crown the next champion!',
    },
    intuition: [
      '最妙的是：**你根本不需要建真正的树节点指针！**直接用原数组就能当完全二叉树：下标 `i` 的左孩子在 `2*i + 1`，右孩子在 `2*i + 2`，父亲在 `(i - 1) / 2`，彻底实现 **O(1) 额外空间原地排序**！|No tree pointers needed! In a 0-indexed array, node `i` has children `2i+1` and `2i+2`—giving true **O(1)** in-place sorting.',
      '很多人以为建堆要 O(n log n)，其实从最后一个非叶子节点 `n/2 - 1` 倒着向上执行 `siftDown` 建堆，数学上竟然只要 **O(n)**（因为一半节点是叶子不用沉，1/4 只沉 1 层）！|Bottom-up heapify from `n/2 - 1` down to `0` builds the heap in linear **O(n)** time!',
      '堆排序结合了归并的“**最坏仍保证 O(n log n)**”和快排的“**O(1) 原地空间**”，因此 C++ `std::sort`（Introsort）在快排递归太深时就会自动切换成堆排序兜底！|Combining O(n log n) worst-case time with O(1) space is why C++ Introsort falls back to heap sort when QuickSort recurses too deeply.',
    ],
    walkthrough: {
      input: '数组 [4, 1, 7, 3]|Array [4, 1, 7, 3]',
      steps: [
        { label: '自底向上建大顶堆|Build Max-Heap', detail: '调整后 7 登上堆顶 → [7, 3, 4, 1]。|Heapify puts 7 on top → [7, 3, 4, 1].' },
        { label: '换出老大 7|Extract 7', detail: '7 与末尾 1 交换 → [1, 3, 4 / 7]；对前 3 个下沉，4 登顶 → [4, 3, 1 / 7]。|Swap 7 to end → [1,3,4 / 7]; siftDown → [4,3,1 / 7].' },
        { label: '换出 4 与 3|Extract 4 & 3', detail: '换出 4 下沉得 [3, 1 / 4, 7]，再换出 3 → [1, 3, 4, 7] 原地排序完成！|Extract 4 → [3,1 / 4,7], then extract 3 → [1, 3, 4, 7]!' },
      ],
    },
    invariant: '每轮抽出阶段，前缀 `a[0..end]` 始终是一个合法大顶堆，后缀 `a[end+1..n-1]` 已是全局最大的若干元素且升序就位。|During extraction, `a[0..end]` remains a valid max-heap while `a[end+1..n-1]` holds the sorted largest elements.',
    pitfalls: [
      {
        wrong: '升序排序却建了**小顶堆**，结果排完变成降序|Building a min-heap for ascending sort',
        fix: '记住规律：**升序建大顶堆**（把老大不断沉到末尾），**降序建小顶堆**！|Use a **max-heap** for ascending order (pushing maxima to the back) and a min-heap for descending.',
      },
      {
        wrong: '`siftDown` 忘记同时检查 `left < size` 和 `right < size` 边界|Forgetting bounds checks against current heap `size` in `siftDown`',
        fix: '已经排好放在末尾的元素绝不能再被抓回堆里！边界必须是当前剩余堆大小 `end`，而不是总长度 `n`。|Always compare child indices against the shrinking heap `size`, not the full array length `n`.',
      },
      {
        wrong: '以为堆排序和归并一样稳定|Assuming heap sort is stable',
        fix: '把堆顶直接换到数组末尾的跨距离交换会打乱相等元素的原有顺序，堆排序**不稳定**。|Long-distance root-to-end swaps break equal-key order → **unstable**.',
      },
    ],
    complexityNote:
      '建堆 **O(n)** + 弹出 `n-1` 次每次下沉 **O(log n)**，最好/平均/最坏时间一律 **O(n log n)**；原地 **O(1)** 空间；**不稳定**。|Build heap **O(n)** + `n` extractions at **O(log n)** → guaranteed **O(n log n)** time, **O(1)** space, **unstable**.',
    referenceCode: {
      Python: `def heap_sort(a):
    n = len(a)

    def sift_down(root, size):
        while True:
            largest = root
            left, right = 2 * root + 1, 2 * root + 2
            if left < size and a[left] > a[largest]:
                largest = left
            if right < size and a[right] > a[largest]:
                largest = right
            if largest == root:
                break
            a[root], a[largest] = a[largest], a[root]
            root = largest

    # 1. O(n) 自底向上建大顶堆
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    # 2. 依次把堆顶最大值换到末尾并修复剩余堆
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(0, end)
    return a`,
      C: `static void sift_down(int a[], int root, int size) {
    while (1) {
        int largest = root;
        int left = 2 * root + 1;
        int right = 2 * root + 2;
        if (left < size && a[left] > a[largest]) largest = left;
        if (right < size && a[right] > a[largest]) largest = right;
        if (largest == root) break;
        int tmp = a[root]; a[root] = a[largest]; a[largest] = tmp;
        root = largest;
    }
}

void heap_sort(int a[], int n) {
    for (int i = n / 2 - 1; i >= 0; i--) sift_down(a, i, n);
    for (int end = n - 1; end > 0; end--) {
        int tmp = a[0]; a[0] = a[end]; a[end] = tmp;
        sift_down(a, 0, end);
    }
}`,
      'C++': `#include <utility>
#include <vector>
using namespace std;

void heapSort(vector<int>& a) {
    int n = a.size();
    auto sift = [&](int r, int sz) {
        while (true) {
            int m = r, l = 2 * r + 1, ri = 2 * r + 2;
            if (l < sz && a[l] > a[m]) m = l;
            if (ri < sz && a[ri] > a[m]) m = ri;
            if (m == r) break;
            swap(a[r], a[m]); r = m;
        }
    };
    for (int i = n / 2 - 1; i >= 0; i--) sift(i, n);
    for (int end = n - 1; end > 0; end--) { swap(a[0], a[end]); sift(0, end); }
}`,
      JavaScript: `function heapSort(a) {
  const siftDown = (root, size) => {
    while (true) {
      let best = root, l = 2 * root + 1, r = 2 * root + 2;
      if (l < size && a[l] > a[best]) best = l;
      if (r < size && a[r] > a[best]) best = r;
      if (best === root) break;
      [a[root], a[best]] = [a[best], a[root]];
      root = best;
    }
  };
  for (let i = (a.length >> 1) - 1; i >= 0; i--) siftDown(i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    siftDown(0, end);
  }
  return a;
}`,
    },
  },
}
