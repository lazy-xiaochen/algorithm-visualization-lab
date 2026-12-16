import { parse } from 'acorn'
import type { AnyNode, Expression, Pattern, Statement } from 'acorn'
import { transform } from 'sucrase'

export interface InstrumentResult {
  code: string
  userLineCount: number
}

export class CompileSyntaxError extends Error {
  line?: number
  column?: number
  constructor(message: string, line?: number, column?: number) {
    super(message)
    this.name = 'CompileSyntaxError'
    this.line = line
    this.column = column
  }
}

function stripTypeScript(source: string): string {
  try {
    return transform(source, {
      transforms: ['typescript'],
      disableESTransforms: true,
    }).code
  } catch (err) {
    const e = err as { message?: string; loc?: { line?: number; column?: number } }
    throw new CompileSyntaxError(e.message ?? 'TypeScript syntax error', e.loc?.line, e.loc?.column)
  }
}

function extractPatternNames(pattern: Pattern | AnyNode | null | undefined, out: Set<string>) {
  if (!pattern) return
  switch (pattern.type) {
    case 'Identifier':
      if (!pattern.name.startsWith('__')) out.add(pattern.name)
      break
    case 'ArrayPattern':
      for (const el of pattern.elements) extractPatternNames(el, out)
      break
    case 'ObjectPattern':
      for (const prop of pattern.properties) {
        if (prop.type === 'RestElement') extractPatternNames(prop.argument, out)
        else extractPatternNames(prop.value, out)
      }
      break
    case 'AssignmentPattern':
      extractPatternNames(pattern.left, out)
      break
    case 'RestElement':
      extractPatternNames(pattern.argument, out)
      break
  }
}

function buildSnapshotFn(names: Iterable<string>): string {
  const unique = [...new Set(names)].filter(n => !n.startsWith('__'))
  if (!unique.length) return 'null'
  const lines = unique.map(name => `try{__o[${JSON.stringify(name)}]=${name}}catch{}`)
  return `()=>{const __o={};${lines.join(';')};return __o}`
}

function nodeLine(node: AnyNode): number {
  return node.loc?.start.line ?? 1
}

function nodeEndLine(node: AnyNode): number {
  return node.loc?.end.line ?? nodeLine(node)
}

interface ScopeContext {
  inFunction: boolean
  locals: Set<string>
  globals: Set<string>
}

export function instrumentCode(userSource: string, inputSource = ''): InstrumentResult {
  const userLineCount = userSource.split(/\r?\n/).length
  const jsUser = stripTypeScript(userSource)

  let program: AnyNode
  try {
    program = parse(jsUser, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      locations: true,
    })
  } catch (err) {
    const e = err as { message?: string; loc?: { line?: number; column?: number } }
    throw new CompileSyntaxError(e.message ?? 'Syntax error', e.loc?.line, e.loc?.column)
  }

  let inputCompiled = ''
  if (inputSource.trim()) {
    const jsInput = stripTypeScript(inputSource)
    let inputAst: AnyNode
    try {
      inputAst = parse(jsInput, {
        ecmaVersion: 'latest',
        sourceType: 'script',
        locations: true,
      })
    } catch (err) {
      const e = err as { message?: string; loc?: { line?: number; column?: number } }
      throw new CompileSyntaxError(
        `Test input error: ${e.message ?? 'Syntax error'}`,
        e.loc?.line,
        e.loc?.column,
      )
    }
    if (inputAst.type === 'Program') {
      const body = inputAst.body
      const last = body[body.length - 1]
      if (last && last.type === 'ExpressionStatement') {
        const before = jsInput.slice(0, last.start)
        const expr = jsInput.slice(last.expression.start, last.expression.end)
        const after = jsInput.slice(last.end)
        inputCompiled = `${before}__rt.result = (${expr});${after}`
      } else {
        inputCompiled = jsInput
      }
    }
  }

  const src = jsUser
  const slice = (node: AnyNode) => src.slice(node.start, node.end)

  function stepCall(line: number, scope: ScopeContext): string {
    const localSnap = scope.inFunction ? buildSnapshotFn(scope.locals) : 'null'
    const globalSnap = buildSnapshotFn(scope.globals)
    return `__rt.step(${line},${localSnap},${globalSnap});`
  }

  function collectImmediateBindings(stmts: readonly (Statement | AnyNode)[], out: Set<string>) {
    for (const stmt of stmts) {
      if (stmt.type === 'FunctionDeclaration' && stmt.id) {
        if (!stmt.id.name.startsWith('__')) out.add(stmt.id.name)
      } else if (stmt.type === 'VariableDeclaration' && stmt.kind === 'var') {
        for (const decl of stmt.declarations) extractPatternNames(decl.id, out)
      }
    }
  }

  function transformExpr(node: Expression | AnyNode, scope: ScopeContext): string {
    // Reconstruct expressions while descending into nested block functions / classes
    const replacements: { start: number; end: number; text: string }[] = []

    function walk(n: AnyNode) {
      if (n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression') {
        if (n.body.type === 'BlockStatement') {
          const fnName = n.type === 'FunctionExpression' && n.id ? n.id.name : 'anonymous'
          replacements.push({
            start: n.start,
            end: n.end,
            text: transformFunctionLike(n, fnName, scope),
          })
          return
        }
      }
      if (n.type === 'ClassExpression') {
        replacements.push({
          start: n.start,
          end: n.end,
          text: transformClass(n, scope),
        })
        return
      }
      for (const value of Object.values(n)) {
        if (!value || typeof value !== 'object') continue
        if (Array.isArray(value)) {
          for (const item of value) {
            if (item && typeof item === 'object' && 'type' in item) walk(item as AnyNode)
          }
        } else if ('type' in value) {
          walk(value as AnyNode)
        }
      }
    }

    walk(node)
    if (!replacements.length) return slice(node)
    replacements.sort((a, b) => a.start - b.start)
    let out = ''
    let cursor = node.start
    for (const rep of replacements) {
      if (rep.start < cursor) continue
      out += src.slice(cursor, rep.start) + rep.text
      cursor = rep.end
    }
    out += src.slice(cursor, node.end)
    return out
  }

  function transformFunctionLike(
    node: Extract<AnyNode, { type: 'FunctionDeclaration' | 'FunctionExpression' | 'ArrowFunctionExpression' }>,
    name: string,
    parentScope: ScopeContext,
  ): string {
    if (node.body.type !== 'BlockStatement') return slice(node)
    const params = new Set<string>()
    for (const p of node.params) extractPatternNames(p, params)
    const locals = new Set<string>(params)
    const outerVars = new Set<string>(parentScope.globals)
    if (parentScope.inFunction) {
      for (const v of parentScope.locals) {
        if (!params.has(v)) outerVars.add(v)
      }
    }
    const fnScope: ScopeContext = {
      inFunction: true,
      locals,
      globals: outerVars,
    }
    const header = src.slice(node.start, node.body.start)
    const bodyInner = transformStatementList(node.body.body, fnScope)
    const line = nodeLine(node)
    const endLine = nodeEndLine(node)
    const argSnap = buildSnapshotFn(params)
    const globalSnap = buildSnapshotFn(fnScope.globals)
    return `${header}{__rt.enter(${JSON.stringify(name)},${line},${argSnap},${globalSnap});try{${bodyInner}}finally{__rt.exit(${JSON.stringify(name)},${endLine},${globalSnap});}}`
  }

  function transformClass(
    node: Extract<AnyNode, { type: 'ClassDeclaration' | 'ClassExpression' }>,
    scope: ScopeContext,
  ): string {
    const replacements: { start: number; end: number; text: string }[] = []
    for (const item of node.body.body) {
      if (item.type === 'MethodDefinition' && item.value.type === 'FunctionExpression') {
        const methodName = item.key.type === 'Identifier' ? item.key.name : 'method'
        const clsName = node.id?.name ? `${node.id.name}.${methodName}` : methodName
        const fn = item.value
        const params = new Set<string>()
        for (const p of fn.params) extractPatternNames(p, params)
        const fnScope: ScopeContext = {
          inFunction: true,
          locals: new Set(params),
          globals: scope.globals,
        }
        const header = src.slice(item.start, fn.body.start)
        const bodyInner = transformStatementList(fn.body.body, fnScope)
        const line = nodeLine(item)
        const endLine = nodeEndLine(item)
        const argSnap = buildSnapshotFn(params)
        const globalSnap = buildSnapshotFn(fnScope.globals)
        replacements.push({
          start: item.start,
          end: item.end,
          text: `${header}{__rt.enter(${JSON.stringify(clsName)},${line},${argSnap},${globalSnap});try{${bodyInner}}finally{__rt.exit(${JSON.stringify(clsName)},${endLine},${globalSnap});}}`,
        })
      }
    }
    if (!replacements.length) return slice(node)
    replacements.sort((a, b) => a.start - b.start)
    let out = ''
    let cursor = node.start
    for (const rep of replacements) {
      out += src.slice(cursor, rep.start) + rep.text
      cursor = rep.end
    }
    out += src.slice(cursor, node.end)
    return out
  }

  function addBinding(name: string, scope: ScopeContext) {
    if (scope.inFunction) scope.locals.add(name)
    else scope.globals.add(name)
  }

  function transformLoopBody(body: Statement, loopLine: number, scope: ScopeContext): string {
    const guard = `__rt.guard(${loopLine});${stepCall(loopLine, scope)}`
    if (body.type === 'BlockStatement') {
      const childScope: ScopeContext = {
        inFunction: scope.inFunction,
        locals: new Set(scope.locals),
        globals: scope.globals,
      }
      return `{${guard}${transformStatementList(body.body, childScope)}}`
    }
    const childScope: ScopeContext = {
      inFunction: scope.inFunction,
      locals: new Set(scope.locals),
      globals: scope.globals,
    }
    return `{${guard}${transformStatement(body, childScope)}}`
  }

  function transformBranch(stmt: Statement, scope: ScopeContext): string {
    if (stmt.type === 'BlockStatement') return transformStatement(stmt, scope)
    const childScope: ScopeContext = {
      inFunction: scope.inFunction,
      locals: new Set(scope.locals),
      globals: scope.globals,
    }
    return `{${transformStatement(stmt, childScope)}}`
  }

  function transformStatement(stmt: Statement, scope: ScopeContext): string {
    const line = nodeLine(stmt)
    switch (stmt.type) {
      case 'EmptyStatement':
        return ';'

      case 'BlockStatement': {
        const childScope: ScopeContext = {
          inFunction: scope.inFunction,
          locals: new Set(scope.locals),
          globals: scope.globals,
        }
        return `{${transformStatementList(stmt.body, childScope)}}`
      }

      case 'FunctionDeclaration': {
        const name = stmt.id?.name ?? 'anonymous'
        return transformFunctionLike(stmt, name, scope)
      }

      case 'ClassDeclaration': {
        if (stmt.id) addBinding(stmt.id.name, scope)
        return transformClass(stmt, scope)
      }

      case 'VariableDeclaration': {
        const names = new Set<string>()
        const declParts = stmt.declarations.map(decl => {
          extractPatternNames(decl.id, names)
          const idCode = slice(decl.id)
          if (!decl.init) return idCode
          return `${idCode} = ${transformExpr(decl.init, scope)}`
        })
        for (const name of names) addBinding(name, scope)
        return `${stmt.kind} ${declParts.join(', ')};${stepCall(line, scope)}`
      }

      case 'ExpressionStatement': {
        const exprCode = transformExpr(stmt.expression, scope)
        return `${exprCode};${stepCall(line, scope)}`
      }

      case 'IfStatement': {
        const testCode = transformExpr(stmt.test, scope)
        const consCode = transformBranch(stmt.consequent, scope)
        const altCode = stmt.alternate ? ` else ${transformBranch(stmt.alternate, scope)}` : ''
        return `${stepCall(line, scope)}if (${testCode}) ${consCode}${altCode}`
      }

      case 'ForStatement': {
        const loopScope: ScopeContext = {
          inFunction: scope.inFunction,
          locals: new Set(scope.locals),
          globals: scope.globals,
        }
        let initCode = ''
        if (stmt.init) {
          if (stmt.init.type === 'VariableDeclaration') {
            const names = new Set<string>()
            const declParts = stmt.init.declarations.map(decl => {
              extractPatternNames(decl.id, names)
              const idCode = slice(decl.id)
              if (!decl.init) return idCode
              return `${idCode} = ${transformExpr(decl.init, loopScope)}`
            })
            for (const name of names) addBinding(name, loopScope)
            initCode = `${stmt.init.kind} ${declParts.join(', ')}`
          } else {
            initCode = transformExpr(stmt.init, loopScope)
          }
        }
        const testCode = stmt.test ? transformExpr(stmt.test, loopScope) : ''
        const updateCode = stmt.update ? transformExpr(stmt.update, loopScope) : ''
        const bodyCode = transformLoopBody(stmt.body, line, loopScope)
        return `for (${initCode}; ${testCode}; ${updateCode}) ${bodyCode}`
      }

      case 'WhileStatement': {
        const testCode = transformExpr(stmt.test, scope)
        const bodyCode = transformLoopBody(stmt.body, line, scope)
        return `while (${testCode}) ${bodyCode}`
      }

      case 'DoWhileStatement': {
        const testCode = transformExpr(stmt.test, scope)
        const bodyCode = transformLoopBody(stmt.body, line, scope)
        return `do ${bodyCode} while (${testCode});`
      }

      case 'ForInStatement':
      case 'ForOfStatement': {
        const loopScope: ScopeContext = {
          inFunction: scope.inFunction,
          locals: new Set(scope.locals),
          globals: scope.globals,
        }
        if (stmt.left.type === 'VariableDeclaration') {
          const names = new Set<string>()
          for (const decl of stmt.left.declarations) extractPatternNames(decl.id, names)
          for (const name of names) addBinding(name, loopScope)
        }
        const op = stmt.type === 'ForInStatement' ? 'in' : 'of'
        const leftCode = slice(stmt.left)
        const rightCode = transformExpr(stmt.right, loopScope)
        const bodyCode = transformLoopBody(stmt.body, line, loopScope)
        return `for (${leftCode} ${op} ${rightCode}) ${bodyCode}`
      }

      case 'ReturnStatement': {
        const localSnap = scope.inFunction ? buildSnapshotFn(scope.locals) : 'null'
        const globalSnap = buildSnapshotFn(scope.globals)
        if (!stmt.argument) {
          return `{__rt.ret(${line},undefined,${localSnap},${globalSnap});return;}`
        }
        const argCode = transformExpr(stmt.argument, scope)
        return `{const __ret=(${argCode});__rt.ret(${line},__ret,${localSnap},${globalSnap});return __ret;}`
      }

      case 'ThrowStatement': {
        const argCode = transformExpr(stmt.argument, scope)
        return `${stepCall(line, scope)}throw ${argCode};`
      }

      case 'SwitchStatement': {
        const disc = transformExpr(stmt.discriminant, scope)
        const cases = stmt.cases.map(c => {
          const head = c.test ? `case ${transformExpr(c.test, scope)}:` : 'default:'
          return `${head}${transformStatementList(c.consequent, scope)}`
        }).join('')
        return `${stepCall(line, scope)}switch (${disc}) {${cases}}`
      }

      case 'TryStatement': {
        const blockCode = transformStatement(stmt.block, scope)
        let catchCode = ''
        if (stmt.handler) {
          const catchScope: ScopeContext = {
            inFunction: scope.inFunction,
            locals: new Set(scope.locals),
            globals: scope.globals,
          }
          if (stmt.handler.param) {
            const names = new Set<string>()
            extractPatternNames(stmt.handler.param, names)
            for (const name of names) addBinding(name, catchScope)
          }
          const param = stmt.handler.param ? `(${slice(stmt.handler.param)})` : ''
          catchCode = ` catch ${param} {${transformStatementList(stmt.handler.body.body, catchScope)}}`
        }
        const finalCode = stmt.finalizer ? ` finally ${transformStatement(stmt.finalizer, scope)}` : ''
        return `try ${blockCode}${catchCode}${finalCode}`
      }

      case 'LabeledStatement': {
        const label = stmt.label.name
        return `${label}: ${transformStatement(stmt.body, scope)}`
      }

      case 'BreakStatement':
      case 'ContinueStatement':
        return `${stepCall(line, scope)}${slice(stmt)}`

      default:
        return slice(stmt)
    }
  }

  function transformStatementList(stmts: readonly Statement[], scope: ScopeContext): string {
    collectImmediateBindings(stmts, scope.inFunction ? scope.locals : scope.globals)
    return stmts.map(stmt => transformStatement(stmt, scope)).join('\n')
  }

  const topGlobals = new Set<string>()
  const rootScope: ScopeContext = { inFunction: false, locals: new Set(), globals: topGlobals }
  const transformedUser = program.type === 'Program'
    ? transformStatementList(program.body as Statement[], rootScope)
    : jsUser

  const combined = inputCompiled
    ? `${transformedUser}\n;__rt.inputMode = true;\n${inputCompiled}\n;__rt.inputMode = false;`
    : transformedUser

  return { code: combined, userLineCount }
}
