import type { LessonDeepDive } from './types'

export const lookupLessons: Record<'linear' | 'binary', LessonDeepDive> = {
  linear: {
    metaphor: {
      title: '在凌乱的抽屉里找钥匙：只能一件件翻过去|Searching a Messy Drawer: Check One Item at a Time',
      story:
        '如果你的抽屉里东西乱塞一通，没有分类也没有编号，想找一把备用钥匙，再聪明的人也没捷径可走——只能从头翻到尾，翻到就立刻停手，翻完还没见到就确认不在抽屉里。线性查找就是这么直接、零前提！|When a drawer is completely unorganized, even a genius has only one strategy: inspect items one by one until you find the key or hit the bottom.',
    },
    intuition: [
      '线性查找最大的价值在于**没有任何前提条件**：不需要数组排过序，也不要求支持随机下标（链表也能直接线性扫）。|Its superpower is **zero preconditions**: works on unsorted arrays and linked lists alike.',
      '别盲目迷信“先排序再二分”！如果数组只查 **1 次**，排序本身就要 O(n log n)，反而比直接 O(n) 线性扫一遍更慢！只有**反复查很多次**，先排序或建哈希表才划算。|Never blindly "sort then binary search" for a single lookup—sorting costs O(n log n), slower than one O(n) linear scan!',
      '在工程里，线性查找还是小数组（比如几十个元素）上的极快方案，因为 CPU 顺序预取连续内存的速度快到惊人。|On tiny arrays, sequential CPU prefetching makes linear scan surprisingly fast.',
    ],
    walkthrough: {
      input: '乱序数组 [7, 3, 9, 2, 6]，查找目标 x = 2|Unsorted array [7, 3, 9, 2, 6], target x = 2',
      steps: [
        { label: 'i = 0, 1, 2|i = 0, 1, 2', detail: '依次检查 7≠2、3≠2、9≠2，继续右移。|Check 7, 3, 9 — no match yet.' },
        { label: 'i = 3 命中！|i = 3 Hit!', detail: 'a[3] == 2，立刻返回下标 3，无需再看后面的 6。|a[3] == 2 → return index 3 immediately without touching 6.' },
      ],
    },
    invariant: '检查到下标 `i` 时，前缀 `a[0..i-1]` 中必定不存在目标值 `x`。|At index `i`, none of `a[0..i-1]` equals the target `x`.',
    pitfalls: [
      {
        wrong: '找到后忘记 `return` 或 `break`，继续跑完整个数组|Forgetting `return`/`break` after finding the target',
        fix: '如果题目问“第一次出现的位置”，找到后继续跑会把结果覆盖成最后一次出现的位置，还浪费时间。|Return immediately on the first match unless you specifically want the last occurrence.',
      },
      {
        wrong: '找不到时返回 `0` 而不是 `-1`|Returning `0` instead of `-1` when not found',
        fix: '下标 `0` 是合法的首个元素！约定俗成用 `-1` 表示“不存在”。|Index `0` is a valid element! Always return `-1` for "not found".',
      },
      {
        wrong: '对 100 万条数据要做 10 万次查询，还在循环里每次线性扫|Doing 100k linear scans over 1M items',
        fix: '100 万 × 10 万 = 10¹¹ 直接超时！高频多次查询必须先建哈希表（O(1)）或排序后二分（O(log n)）。|For repeated queries on big data, switch to a hash table O(1) or sort + binary search O(log n).',
      },
    ],
    complexityNote:
      '最好第 1 个就命中 **O(1)**，平均与最坏（不在数组中）都要扫完，时间 **O(n)**；只需一个循环变量，空间 **O(1)**。|Best **O(1)**, average/worst **O(n)** time, **O(1)** extra space.',
    referenceCode: {
      Python: `def linear_search(a, target):
    for i, val in enumerate(a):
        if val == target:
            return i
    return -1`,
      C: `int linear_search(const int a[], int n, int target) {
    for (int i = 0; i < n; i++) {
        if (a[i] == target) return i;
    }
    return -1;
}`,
      'C++': `#include <vector>
using namespace std;

int linearSearch(const vector<int>& a, int target) {
    for (int i = 0; i < (int)a.size(); i++)
        if (a[i] == target) return i;
    return -1;
}`,
      JavaScript: `function linearSearch(a, target) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === target) return i;
  }
  return -1;
}`,
    },
  },

  binary: {
    metaphor: {
      title: '玩“猜数字 1 到 100”：每次砍掉一半，40 亿个数最多只要猜 32 次！|Guess a Number 1–100: Cut the Range in Half Every Guess',
      story:
        '我心里想一个 1~100 的数字，你猜 50，我说“小了”，你瞬间排除了 1~50 整整 50 个数！下一次猜 75，又砍掉一半……这就是指数级降维打击：全人类 80 亿人按身份证排好序，用二分查找定位到你，最多只需要 **33 次比较**！|Guess 50 out of 100; if "too low", you wipe out 50 numbers in one shot! Even among all 8 billion people on Earth sorted by ID, binary search finds you in at most **33 comparisons**!',
    },
    intuition: [
      '二分的本质其实不止“找有序数组里的数”，而是**只要问题具有单调性**（左半边全不满足、右半边全满足，像一根黑白分明的界线），就能用二分把搜索空间每次对半砍！这在“二分答案”（如最小化最大负载）里威力无穷。|Binary search works on any **monotonic** predicate (all False then all True), powering "binary search on the answer" optimization problems.',
      '初学者最怕写二分陷入死循环，全是因为**区间定义混了**。先死死咬定一种最稳的写法：**闭区间 `[lo, hi]`**——循环条件是 `lo <= hi`，排除了 `mid` 后左移写成 `hi = mid - 1`、右移写成 `lo = mid + 1`，永远严格缩小区间，绝不死循环！|Avoid infinite loops by committing cleanly to a closed interval `[lo, hi]`: loop `while (lo <= hi)` and update `lo = mid + 1` or `hi = mid - 1`.',
      '记住防溢出写法：**`mid = lo + (hi - lo) / 2`**！在 C/C++/Java 中，如果 `lo` 和 `hi` 都超过 10 亿，直接写 `(lo + hi) / 2` 会先相加溢出成负数！|Always compute `mid = lo + (hi - lo) / 2` in C/C++/Java so `lo + hi` never overflows 32-bit `int`.',
    ],
    walkthrough: {
      input: '有序数组 [1, 3, 5, 7, 9, 11, 15]，查找 target = 11|Sorted array [1, 3, 5, 7, 9, 11, 15], target = 11',
      steps: [
        { label: '第 1 刀|Cut 1', detail: 'lo=0, hi=6, mid=3 → a[3]=7 < 11，左半边 [1,3,5,7] 全排除！lo 跳到 4。|mid=3: a[3]=7 < 11 → drop left half! lo = 4.' },
        { label: '第 2 刀|Cut 2', detail: 'lo=4, hi=6, mid=5 → a[5]=11 == 11，直接命中返回下标 5！仅比较 2 次。|mid=5: a[5]=11 === 11 → found at index 5 in just 2 checks!' },
      ],
    },
    invariant: '如果目标值存在于数组中，它一定始终落在当前候选区间 `[lo, hi]` 内。|If the target exists in the array, it always remains inside `[lo, hi]`.',
    pitfalls: [
      {
        wrong: '在 C/C++ 中写成 `int mid = (lo + hi) / 2;`|Computing `(lo + hi) / 2` in fixed-width integers',
        fix: '当 `lo + hi > 2³¹ - 1` 时会整数溢出！养成肌肉记忆永远写 `lo + (hi - lo) / 2`。|Use `lo + (hi - lo) / 2` to make integer overflow impossible.',
      },
      {
        wrong: '闭区间 `[lo, hi]` 却把循环写成 `while (lo < hi)`|Using `lo < hi` with a closed `[lo, hi]` search',
        fix: '当 `lo == hi` 时区间里还剩最后 1 个元素没查！闭区间查找精确目标必须写 `while (lo <= hi)`。|When `lo == hi`, one candidate remains—use `while (lo <= hi)` for exact match.',
      },
      {
        wrong: '在写“找第一个 ≥ x 的下界”时写成 `lo = mid` 导致剩 2 个元素时死循环|Updating `lo = mid` without rounding `mid` up, causing an infinite loop',
        fix: '当只剩 2 个元素 `[lo, lo+1]` 时，向下取整的 `mid == lo`，写 `lo = mid` 会原地踏步！求下界应保持 `if (a[mid] < x) lo = mid + 1; else hi = mid;`。|With floor division `mid == lo` on 2 items, `lo = mid` loops forever; update `lo = mid + 1` or `hi = mid`.',
      },
    ],
    complexityNote:
      '每比较 1 次，候选规模缩小一半，最多经过 $\lfloor \log_2 n \rfloor + 1$ 次缩到空区间，时间 **O(log n)**；迭代版空间 **O(1)**。|Halving the range each step yields **O(log n)** time and **O(1)** iterative space.',
    referenceCode: {
      Python: `def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
      C: `int binary_search(const int a[], int n, int target) {
    int lo = 0, hi = n - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2; /* 防 lo+hi 溢出 */
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`,
      'C++': `#include <vector>
using namespace std;

int binarySearch(const vector<int>& a, int target) {
    int lo = 0, hi = (int)a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`,
      JavaScript: `function binarySearch(a, target) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
    },
  },
}
