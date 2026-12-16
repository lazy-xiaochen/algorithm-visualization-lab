import { describe, expect, it } from 'vitest'
import { inferStepView } from '../src/sandbox/infer'
import { PythonSandboxRunner } from '../src/sandbox/python/runner'
import { PYTHON_TRACER_SOURCE } from '../src/sandbox/python/tracerSource'
import { parseSnippetFragment, snippetShareFragment } from '../src/sandbox/share'
import { debuggerTemplates, getTemplateById } from '../src/sandbox/templates'
import type { RunResult, SerializedValue } from '../src/sandbox/types'

type SpawnSyncResult = { status: number | null; stdout: string; stderr: string }
type SpawnSyncFn = (
  cmd: string,
  args: string[],
  opts: { input?: string; encoding: 'utf8'; maxBuffer?: number },
) => SpawnSyncResult

async function loadPythonRunner(): Promise<{ bin: string; spawnSync: SpawnSyncFn } | null> {
  try {
    const modName = 'node:' + 'child_process'
    const mod = (await import(/* @vite-ignore */ modName)) as { spawnSync?: SpawnSyncFn }
    if (typeof mod.spawnSync !== 'function') return null
    for (const cmd of ['python3', 'python']) {
      const res = mod.spawnSync(cmd, ['--version'], { encoding: 'utf8' })
      if (res.status === 0 && /Python 3\./i.test(`${res.stdout}${res.stderr}`)) {
        return { bin: cmd, spawnSync: mod.spawnSync }
      }
    }
    return null
  } catch {
    return null
  }
}

function runPythonBatch(
  py: { bin: string; spawnSync: SpawnSyncFn },
  jobs: { id: string; code: string; inputCode: string; maxSteps?: number }[],
): Record<string, RunResult> {
  const driver = `
import json, sys
${PYTHON_TRACER_SOURCE}
jobs = json.loads(sys.stdin.read())
out = {}
for job in jobs:
    raw = run_traced_python(job["code"], job.get("inputCode", ""), job.get("maxSteps", 2000))
    out[job["id"]] = json.loads(raw)
sys.stdout.write(json.dumps(out))
`
  const proc = py.spawnSync(py.bin, ['-c', driver], {
    input: JSON.stringify(jobs),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  if (proc.status !== 0) {
    throw new Error(`Python batch failed: ${proc.stderr || proc.stdout}`)
  }
  return JSON.parse(proc.stdout) as Record<string, RunResult>
}

function extractNumbers(val?: SerializedValue): number[] {
  if (!val || val.kind !== 'array') return []
  return val.items.map(it => (it.kind === 'primitive' && typeof it.value === 'number' ? it.value : NaN))
}

describe('Python 3 tracer & templates', () => {
  it('provides Python 3 variants and cases for all 12 built-in debugger templates', () => {
    expect(debuggerTemplates.length).toBe(12)
    for (const tpl of debuggerTemplates) {
      expect(tpl.python, `Template ${tpl.id} missing Python variant`).toBeDefined()
      expect(tpl.python!.code.trim().length).toBeGreaterThan(20)
      expect(tpl.python!.cases.length).toBeGreaterThan(0)
    }
  })

  it('preserves Python language metadata across share URL round-trips and degrades gracefully without Worker', async () => {
    const frag = snippetShareFragment('def f(x):\n    return x + 1', 'f(41)', 'python')
    const parsed = parseSnippetFragment(frag)
    expect(parsed.language).toBe('python')
    expect(parsed.code).toContain('return x + 1')

    const runner = new PythonSandboxRunner()
    expect(runner.language).toBe('python')
    if (typeof Worker === 'undefined') {
      const res = await runner.run('x = 1')
      expect(res.ok).toBe(false)
      expect(res.error?.message).toMatch(/Web Worker/i)
    }
    runner.dispose()
  })

  it('executes all 12 Python templates end-to-end through PYTHON_TRACER_SOURCE with accurate results & visual inference', async () => {
    const py = await loadPythonRunner()
    if (!py) return

    const jobs: { id: string; code: string; inputCode: string; maxSteps?: number }[] = []
    for (const tpl of debuggerTemplates) {
      for (const tc of tpl.python!.cases) {
        jobs.push({
          id: `${tpl.id}/${tc.id}`,
          code: tpl.python!.code,
          inputCode: tc.inputCode,
          maxSteps: 3000,
        })
      }
    }

    // Add edge-case jobs
    jobs.push(
      { id: 'edge/top-level', code: 'nums = [2, 4, 6]\ntotal = sum(nums)\nprint("sum", total)', inputCode: '' },
      { id: 'edge/syntax', code: 'def broken(:\n    pass', inputCode: '' },
      { id: 'edge/runtime', code: 'def boom():\n    x = 1\n    return x // 0', inputCode: 'boom()' },
      { id: 'edge/limit', code: 'def spin():\n    x = 0\n    while True:\n        x += 1', inputCode: 'spin()', maxSteps: 120 },
    )

    const results = runPythonBatch(py, jobs)

    // 1. All 12 templates × all cases pass cleanly
    for (const tpl of debuggerTemplates) {
      for (const tc of tpl.python!.cases) {
        const key = `${tpl.id}/${tc.id}`
        const res = results[key]
        expect(res.ok, `${key} failed: ${res.error?.message}`).toBe(true)
        expect(res.steps.length, `${key} produced no steps`).toBeGreaterThan(0)
      }
    }

    // 2. Binary search return value, print logs, and pointer inference
    const bsHit = results['binary-search/hit']
    expect(bsHit.returnValue).toEqual({ kind: 'primitive', value: 5 })
    expect(bsHit.logs.length).toBeGreaterThan(0)
    expect(bsHit.logs[0].text).toContain('check nums[')
    const bsMidStep = bsHit.steps.find(s => s.stack[0]?.locals?.mid !== undefined)
    expect(bsMidStep).toBeDefined()
    const bsCard = inferStepView(bsMidStep, undefined).cards.find(c => c.kind === 'array')
    expect(bsCard).toBeDefined()
    if (bsCard && bsCard.kind === 'array') {
      expect(bsCard.pointers.left).toBeTypeOf('number')
      expect(bsCard.pointers.right).toBeTypeOf('number')
      expect(bsCard.pointers.mid).toBeTypeOf('number')
    }

    // 3. Quicksort & Mergesort exact sorted output
    expect(extractNumbers(results['quicksort/mix'].returnValue)).toEqual([1, 2, 3, 4, 6, 7, 8, 9])
    expect(extractNumbers(results['mergesort/std'].returnValue)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])

    // 4. Cyclic ListNode detection & visualization
    const cyc = results['linked-list-cycle/cycle']
    expect(cyc.returnValue).toEqual({ kind: 'primitive', value: true })
    expect(cyc.logs.some(l => l.text.includes('Met at node'))).toBe(true)
    const cycStep = cyc.steps.find(s =>
      inferStepView(s, undefined).cards.some(c => c.kind === 'list' && c.cycleTo === 1),
    )
    expect(cycStep).toBeDefined()
    expect(results['linked-list-cycle/acyclic'].returnValue).toEqual({ kind: 'primitive', value: false })

    // 5. Binary Tree DFS recursion & tree inference
    const treeRes = results['binary-tree-dfs/bal']
    expect(treeRes.returnValue).toEqual({ kind: 'primitive', value: 3 })
    expect(treeRes.steps.some(s => inferStepView(s, undefined).cards.some(c => c.kind === 'tree'))).toBe(true)

    // 6. DP matrices, N-Queens board, and Dijkstra viz.graph SDK
    expect(results['knapsack-dp/std'].returnValue).toEqual({ kind: 'primitive', value: 12 })
    expect(results['lcs-dp/std'].returnValue).toEqual({ kind: 'primitive', value: 3 })
    expect(results['n-queens/q4'].returnValue).toEqual({ kind: 'primitive', value: 1 })
    const dj = results['graph-dijkstra/run']
    expect(dj.steps.some(s => s.viz?.some(v => v.type === 'graph'))).toBe(true)
    expect(dj.steps.some(s => typeof s.note === 'string' && s.note.includes('Relax'))).toBe(true)

    // 7. Blank Two Sum template
    expect(extractNumbers(results['blank/c1'].returnValue)).toEqual([0, 2])

    // 8. Top-level execution, SyntaxError, ZeroDivisionError, and step limit
    const top = results['edge/top-level']
    expect(top.ok).toBe(true)
    expect(top.logs[0]?.text).toBe('sum 12')

    const syn = results['edge/syntax']
    expect(syn.ok).toBe(false)
    expect(syn.error?.phase).toBe('compile')
    expect(syn.error?.line).toBe(1)

    const rt = results['edge/runtime']
    expect(rt.ok).toBe(false)
    expect(rt.error?.phase).toBe('runtime')
    expect(rt.error?.message).toMatch(/ZeroDivisionError/i)
    expect(rt.error?.line).toBe(3)

    const lim = results['edge/limit']
    expect(lim.ok).toBe(false)
    expect(lim.error?.phase).toBe('limit')
    expect(lim.truncated).toBe(true)

    // Sanity check getTemplateById returns python variant cleanly
    expect(getTemplateById('binary-search').python?.code).toContain('def binary_search')
  })
})
