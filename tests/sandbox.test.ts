import { describe, expect, it } from 'vitest'
import { executeSandboxCode } from '../src/sandbox/execute'
import { inferStepView } from '../src/sandbox/infer'
import { buildRefIndex, formatSerialized } from '../src/sandbox/serialize'
import { parseSnippet, parseSnippetFragment, serializeSnippet, snippetShareFragment } from '../src/sandbox/share'
import { debuggerTemplates } from '../src/sandbox/templates'

describe('sandbox AST instrumentation & execution', () => {
  it('traces TypeScript binary search with line numbers, call stack and return value', () => {
    const code = `
function binarySearch(nums: number[], target: number): number {
  let left = 0, right = nums.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}
`
    const result = executeSandboxCode(code, { inputCode: 'binarySearch([1, 3, 5, 7, 9, 11], 7)' })
    expect(result.ok).toBe(true)
    expect(result.steps.length).toBeGreaterThan(5)
    expect(result.returnValue).toEqual({ kind: 'primitive', value: 3 })
    const returnStep = result.steps.find(step => step.kind === 'return')
    expect(returnStep?.returnValue).toEqual({ kind: 'primitive', value: 3 })
    expect(returnStep?.stack.at(-1)?.name).toBe('binarySearch')
  })

  it('stops infinite loops safely via step limit without crashing', () => {
    const code = `
let x = 0;
while (true) {
  x++;
}
`
    const result = executeSandboxCode(code, { maxSteps: 120 })
    expect(result.ok).toBe(false)
    expect(result.error?.phase).toBe('limit')
    expect(result.truncated).toBe(true)
    expect(result.steps.length).toBeLessThanOrEqual(120)
  })

  it('safely serializes cyclic linked lists and preserves shared object references', () => {
    const code = `
function detectCycle() {
  const a: any = { val: 1, next: null };
  const b: any = { val: 2, next: null };
  const c: any = { val: 3, next: null };
  a.next = b;
  b.next = c;
  c.next = b;
  let slow = a;
  let fast = a.next;
  return slow.val + fast.val;
}
`
    const result = executeSandboxCode(code, { inputCode: 'detectCycle()' })
    expect(result.ok).toBe(true)
    expect(result.returnValue).toEqual({ kind: 'primitive', value: 3 })
    const last = result.steps.at(-1)!
    const locals = last.stack.at(-1)!.locals
    const refs = buildRefIndex(locals)
    expect(locals.slow).toBeDefined()
    expect(locals.fast).toBeDefined()
    expect(refs.size).toBeGreaterThanOrEqual(3)
    expect(formatSerialized(locals.a, refs)).toContain('val: 1')
  })

  it('captures recursive call stack frames and closure updates', () => {
    const code = `
function countWays(n: number) {
  let visited = 0;
  function dfs(k: number): number {
    visited++;
    if (k <= 1) return 1;
    return dfs(k - 1) + dfs(k - 2);
  }
  return dfs(n) + visited * 0;
}
`
    const result = executeSandboxCode(code, { inputCode: 'countWays(4)' })
    expect(result.ok).toBe(true)
    expect(result.returnValue).toEqual({ kind: 'primitive', value: 5 })
    const maxDepth = Math.max(...result.steps.map(s => s.stack.length))
    expect(maxDepth).toBeGreaterThanOrEqual(4)
  })

  it('captures console.log and explicit viz SDK directives', () => {
    const code = `
const arr = [4, 1, 3];
viz.note('start sort');
viz.array(arr, { pointers: { i: 0, j: 1 }, highlight: [0, 1], label: 'arr' });
console.log('first', arr[0]);
[arr[0], arr[1]] = [arr[1], arr[0]];
viz.array(arr, { highlight: [0, 1], sorted: [0], label: 'arr' });
`
    const result = executeSandboxCode(code)
    expect(result.ok).toBe(true)
    expect(result.logs.length).toBe(1)
    expect(result.logs[0].text).toBe('first 4')
    const vizSteps = result.steps.filter(s => s.viz && s.viz.length > 0)
    expect(vizSteps.length).toBeGreaterThanOrEqual(2)
  })

  it('reports compile syntax errors with line information and blocks restricted globals', () => {
    const bad = executeSandboxCode('function f( { return 1 }')
    expect(bad.ok).toBe(false)
    expect(bad.error?.phase).toBe('compile')
    expect(bad.error?.line).toBe(1)

    const blocked = executeSandboxCode('const x = typeof fetch; x;', { inputCode: 'typeof fetch' })
    expect(blocked.ok).toBe(true)
    expect(blocked.returnValue).toEqual({ kind: 'primitive', value: 'undefined' })
  })

  it('infers arrays with pointers, 2D DP matrices with diffs, cyclic lists and binary trees', () => {
    const dpRes = executeSandboxCode(`
function fill() {
  const dp = [[0, 0], [0, 0]];
  dp[1][1] = 5;
  return dp[1][1];
}
`, { inputCode: 'fill()' })
    expect(dpRes.ok).toBe(true)
    const writeStepIdx = dpRes.steps.findIndex((step, i) => {
      if (i === 0) return false
      const view = inferStepView(step, dpRes.steps[i - 1])
      return view.cards.some(c => c.kind === 'matrix' && c.changed.some(([r, col]) => r === 1 && col === 1))
    })
    expect(writeStepIdx).toBeGreaterThan(0)

    const listTpl = debuggerTemplates.find(t => t.id === 'linked-list-cycle')!
    const listRes = executeSandboxCode(listTpl.code, { inputCode: listTpl.cases[0].inputCode })
    expect(listRes.ok).toBe(true)
    const listView = inferStepView(listRes.steps.at(-1), listRes.steps.at(-2))
    const listCard = listView.cards.find(c => c.kind === 'list')
    expect(listCard).toBeDefined()
    if (listCard?.kind === 'list') {
      expect(listCard.cycleTo).toBe(1)
      expect(listCard.nodes.some(n => n.pointers.includes('slow') && n.pointers.includes('fast'))).toBe(true)
    }

    const treeTpl = debuggerTemplates.find(t => t.id === 'binary-tree-dfs')!
    const treeRes = executeSandboxCode(treeTpl.code, { inputCode: treeTpl.cases[0].inputCode })
    expect(treeRes.ok).toBe(true)
    expect(treeRes.returnValue).toEqual({ kind: 'primitive', value: 3 })
    const hasTreeCard = treeRes.steps.some(step => inferStepView(step, undefined).cards.some(c => c.kind === 'tree'))
    expect(hasTreeCard).toBe(true)
  })

  it('executes every built-in starter template cleanly', () => {
    for (const tpl of debuggerTemplates) {
      for (const tc of tpl.cases) {
        const res = executeSandboxCode(tpl.code, { inputCode: tc.inputCode })
        expect(res.ok, `${tpl.id}/${tc.id}: ${res.error?.message}`).toBe(true)
        expect(res.steps.length).toBeGreaterThan(0)
      }
    }
  })

  it('round-trips snippet share URLs and validates payloads', () => {
    const code = 'function add(a: number, b: number) { return a + b; }'
    const inputCode = 'add(2, 3)'
    const fragment = snippetShareFragment(code, inputCode)
    const parsed = parseSnippetFragment(fragment)
    expect(parsed.code).toBe(code)
    expect(parsed.inputCode).toBe(inputCode)
    expect(parseSnippet(serializeSnippet(code, inputCode, 'Add')).name).toBe('Add')
    expect(() => parseSnippetFragment('#share-code/invalid!')).toThrow()
    expect(() => parseSnippet({ version: 2, code: '', inputCode: '' })).toThrow()
  })
})
