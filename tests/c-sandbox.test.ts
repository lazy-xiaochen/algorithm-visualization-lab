import { describe, expect, it } from 'vitest'
import { executeCCode } from '../src/sandbox/c/interpreter'
import { inferStepView } from '../src/sandbox/infer'
import { parseSnippetFragment, snippetShareFragment } from '../src/sandbox/share'
import { debuggerTemplates, getTemplateById } from '../src/sandbox/templates'
import type { SerializedValue } from '../src/sandbox/types'

function extractNumbers(val?: SerializedValue): number[] {
  if (!val || val.kind !== 'array') return []
  return val.items.map(it => (it.kind === 'primitive' && typeof it.value === 'number' ? it.value : NaN))
}

describe('C99 offline step interpreter', () => {
  it('provides runnable C99 variants for all 12 built-in debugger templates', () => {
    expect(debuggerTemplates.length).toBe(12)
    for (const tpl of debuggerTemplates) {
      expect(tpl.c, `Template ${tpl.id} missing C variant`).toBeDefined()
      expect(tpl.c!.cases.length).toBeGreaterThan(0)
      for (const tc of tpl.c!.cases) {
        const res = executeCCode(tpl.c!.code, { inputCode: tc.inputCode, maxSteps: 3000 })
        expect(res.ok, `${tpl.id}/${tc.id} failed: ${res.error?.message}`).toBe(true)
        expect(res.steps.length, `${tpl.id}/${tc.id} produced no steps`).toBeGreaterThan(0)
      }
    }
  })

  it('executes binary search with exact return values, printf logs, and pointer inference', () => {
    const tpl = getTemplateById('binary-search').c!
    const hit = executeCCode(tpl.code, { inputCode: tpl.cases[0].inputCode })
    expect(hit.ok).toBe(true)
    expect(hit.returnValue).toEqual({ kind: 'primitive', value: 5 })
    expect(hit.logs.length).toBeGreaterThan(0)
    expect(hit.logs[0].text).toContain('check nums[')

    const miss = executeCCode(tpl.code, { inputCode: tpl.cases[2].inputCode })
    expect(miss.ok).toBe(true)
    expect(miss.returnValue).toEqual({ kind: 'primitive', value: -1 })

    const midStep = hit.steps.find(s => s.stack[0]?.locals?.mid !== undefined)
    expect(midStep).toBeDefined()
    const view = inferStepView(midStep, undefined)
    const arrCard = view.cards.find(c => c.kind === 'array')
    expect(arrCard).toBeDefined()
    if (arrCard && arrCard.kind === 'array') {
      expect(arrCard.pointers.left).toBeTypeOf('number')
      expect(arrCard.pointers.right).toBeTypeOf('number')
      expect(arrCard.pointers.mid).toBeTypeOf('number')
    }
  })

  it('sorts arrays accurately in C quickSort (with pointer swap) and mergeSort', () => {
    const qs = getTemplateById('quicksort').c!
    const qsRes = executeCCode(qs.code, { inputCode: qs.cases[0].inputCode, maxSteps: 3000 })
    expect(qsRes.ok).toBe(true)
    expect(extractNumbers(qsRes.returnValue)).toEqual([1, 2, 3, 4, 6, 7, 8, 9])

    const ms = getTemplateById('mergesort').c!
    const msRes = executeCCode(ms.code, { inputCode: ms.cases[0].inputCode, maxSteps: 3000 })
    expect(msRes.ok).toBe(true)
    expect(extractNumbers(msRes.returnValue)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('detects cyclic struct ListNode* and infers linked-list visualization with cycle edge', () => {
    const tpl = getTemplateById('linked-list-cycle').c!
    const cyclic = executeCCode(tpl.code, { inputCode: tpl.cases[0].inputCode })
    expect(cyclic.ok).toBe(true)
    expect(cyclic.returnValue).toEqual({ kind: 'primitive', value: 1 })
    expect(cyclic.logs.some(l => l.text.includes('Met at node'))).toBe(true)

    const listStep = cyclic.steps.find(s => {
      const view = inferStepView(s, undefined)
      return view.cards.some(c => c.kind === 'list' && c.cycleTo === 1)
    })
    expect(listStep).toBeDefined()

    const acyclic = executeCCode(tpl.code, { inputCode: tpl.cases[1].inputCode })
    expect(acyclic.ok).toBe(true)
    expect(acyclic.returnValue).toEqual({ kind: 'primitive', value: 0 })
  })

  it('infers struct TreeNode* binary tree during recursive C DFS and returns depth 3', () => {
    const tpl = getTemplateById('binary-tree-dfs').c!
    const res = executeCCode(tpl.code, { inputCode: tpl.cases[0].inputCode })
    expect(res.ok).toBe(true)
    expect(res.returnValue).toEqual({ kind: 'primitive', value: 3 })
    expect(res.steps.some(s => s.stack.length >= 3)).toBe(true)

    const treeStep = res.steps.find(s => inferStepView(s, undefined).cards.some(c => c.kind === 'tree'))
    expect(treeStep).toBeDefined()
  })

  it('computes exact answers and infers 2D matrices for Knapsack, LCS, N-Queens, and Dijkstra', () => {
    const ks = getTemplateById('knapsack-dp').c!
    const ksRes = executeCCode(ks.code, { inputCode: ks.cases[0].inputCode, maxSteps: 3000 })
    expect(ksRes.ok).toBe(true)
    expect(ksRes.returnValue).toEqual({ kind: 'primitive', value: 12 })
    expect(ksRes.steps.some(s => inferStepView(s, undefined).cards.some(c => c.kind === 'matrix'))).toBe(true)

    const lcs = getTemplateById('lcs-dp').c!
    const lcsRes = executeCCode(lcs.code, { inputCode: lcs.cases[0].inputCode })
    expect(lcsRes.ok).toBe(true)
    expect(lcsRes.returnValue).toEqual({ kind: 'primitive', value: 3 })

    const nq = getTemplateById('n-queens').c!
    const nqRes = executeCCode(nq.code, { inputCode: nq.cases[0].inputCode, maxSteps: 3000 })
    expect(nqRes.ok).toBe(true)
    expect(nqRes.returnValue).toEqual({ kind: 'primitive', value: 1 })
    const queenStep = nqRes.steps.find(s => {
      const mat = inferStepView(s, undefined).cards.find(c => c.kind === 'matrix')
      return mat && mat.kind === 'matrix' && mat.values.some(row => row.includes('Q'))
    })
    expect(queenStep).toBeDefined()

    const dj = getTemplateById('graph-dijkstra').c!
    const djRes = executeCCode(dj.code, { inputCode: dj.cases[0].inputCode })
    expect(djRes.ok).toBe(true)
    expect(djRes.returnValue).toEqual({ kind: 'primitive', value: 8 })
  })

  it('runs main() automatically when inputCode is empty and supports viz_note', () => {
    const code = `#include <stdio.h>
int main(void) {
  int sum = 0;
  for (int i = 1; i <= 5; i++) {
    sum += i;
    viz_note("accumulate");
  }
  printf("sum=%d\\n", sum);
  return sum;
}`
    const res = executeCCode(code, { inputCode: '' })
    expect(res.ok).toBe(true)
    expect(res.returnValue).toEqual({ kind: 'primitive', value: 15 })
    expect(res.logs[0]?.text).toBe('sum=15')
    expect(res.steps.some(s => s.note === 'accumulate')).toBe(true)
  })

  it('reports array out-of-bounds, null dereference, and infinite-loop step limits safely', () => {
    const oob = executeCCode(`int main(void) {
  int a[3] = {1, 2, 3};
  return a[5];
}`)
    expect(oob.ok).toBe(false)
    expect(oob.error?.phase).toBe('runtime')
    expect(oob.error?.message).toMatch(/out of bounds/i)
    expect(oob.error?.line).toBe(3)

    const nullDeref = executeCCode(`typedef struct Node { int val; } Node;
int main(void) {
  Node *p = NULL;
  return p->val;
}`)
    expect(nullDeref.ok).toBe(false)
    expect(nullDeref.error?.phase).toBe('runtime')
    expect(nullDeref.error?.message).toMatch(/null pointer/i)

    const loop = executeCCode(`int main(void) {
  int x = 0;
  while (1) { x++; }
  return x;
}`, { maxSteps: 120 })
    expect(loop.ok).toBe(false)
    expect(loop.error?.phase).toBe('limit')
    expect(loop.truncated).toBe(true)
  })

  it('preserves C language metadata across share URL round-trips', () => {
    const frag = snippetShareFragment('int main(void) { return 42; }', '', 'c')
    const parsed = parseSnippetFragment(frag)
    expect(parsed.language).toBe('c')
    expect(parsed.code).toContain('return 42')
  })

  it('evaluates sizeof(arr) / sizeof(arr[0]) accurately for 1D, char, and 2D arrays', () => {
    const res = executeCCode(`#include <stdlib.h>
int main(void) {
  int a[] = {10, 20, 30, 40, 50};
  int n1 = sizeof(a) / sizeof(a[0]);
  char s[] = "hello";
  int n2 = sizeof(s) / sizeof(s[0]);
  int mat[3][4];
  int rows = sizeof(mat) / sizeof(mat[0]);
  int cols = sizeof(mat[0]) / sizeof(mat[0][0]);
  char *buf = (char *)malloc(6 * sizeof(char));
  buf[5] = 'z';
  return n1 * 1000 + n2 * 100 + rows * 10 + cols;
}`)
    expect(res.ok, res.error?.message).toBe(true)
    // n1=5, n2=6 ("hello" + '\0'), rows=3, cols=4 -> 5634
    expect(res.returnValue).toEqual({ kind: 'primitive', value: 5634 })
  })

  it('formats C printf length modifiers, widths, hex, and floats cleanly', () => {
    const res = executeCCode(`#include <stdio.h>
int main(void) {
  long a = 42;
  double pi = 3.14159;
  printf("%ld %lld %03d %-3d %.2lf %X 100%%\\n", a, a + 1, 7, 5, pi, 255);
  return 0;
}`)
    expect(res.ok, res.error?.message).toBe(true)
    expect(res.logs[0]?.text).toBe('42 43 007 5   3.14 FF 100%')
  })

  it('initializes pointer array slots to NULL and provides INT_MAX / INT_MIN without cluttering globals', () => {
    const res = executeCCode(`#include <limits.h>
typedef struct Node { int val; } Node;
int main(void) {
  Node *slots[4];
  int isNull = slots[2] == NULL ? 1 : 0;
  int best = INT_MAX;
  int low = INT_MIN;
  return (isNull && best > 1000000 && low < -1000000) ? 1 : 0;
}`)
    expect(res.ok, res.error?.message).toBe(true)
    expect(res.returnValue).toEqual({ kind: 'primitive', value: 1 })
    expect(res.steps[0]?.globals?.INT_MAX).toBeUndefined()
  })
})
