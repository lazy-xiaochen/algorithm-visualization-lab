import { CCompileError, tokenizeC, type Token } from './lexer'

export interface CTypeRef {
  base: string
  pointerDepth: number
  isStruct?: boolean
}

export interface CParam {
  name: string
  type: CTypeRef
  isArray: boolean
  dims: number[]
}

export interface CStructField {
  name: string
  type: CTypeRef
  dims: number[]
}

export interface CStructDef {
  kind: 'struct'
  name: string
  fields: CStructField[]
  line: number
}

export interface CVarDeclItem {
  name: string
  type: CTypeRef
  dims: (CExpr | null)[]
  init?: CExpr
}

export interface CVarDeclStmt {
  kind: 'var-decl'
  items: CVarDeclItem[]
  line: number
}

export interface CFuncDef {
  kind: 'func'
  name: string
  returnType: CTypeRef
  params: CParam[]
  body: CBlockStmt
  line: number
}

export interface CBlockStmt {
  kind: 'block'
  stmts: CStmt[]
  line: number
}

export interface CExprStmt {
  kind: 'expr'
  expr: CExpr
  line: number
}

export interface CIfStmt {
  kind: 'if'
  test: CExpr
  consequent: CStmt
  alternate?: CStmt
  line: number
}

export interface CForStmt {
  kind: 'for'
  init?: CVarDeclStmt | CExpr
  test?: CExpr
  update?: CExpr
  body: CStmt
  line: number
}

export interface CWhileStmt {
  kind: 'while'
  test: CExpr
  body: CStmt
  line: number
}

export interface CDoWhileStmt {
  kind: 'do-while'
  body: CStmt
  test: CExpr
  line: number
}

export interface CSwitchCase {
  test?: CExpr // undefined for default
  stmts: CStmt[]
}

export interface CSwitchStmt {
  kind: 'switch'
  discriminant: CExpr
  cases: CSwitchCase[]
  line: number
}

export interface CReturnStmt {
  kind: 'return'
  value?: CExpr
  line: number
}

export interface CBreakStmt {
  kind: 'break'
  line: number
}

export interface CContinueStmt {
  kind: 'continue'
  line: number
}

export interface CEmptyStmt {
  kind: 'empty'
  line: number
}

export type CStmt =
  | CBlockStmt
  | CVarDeclStmt
  | CExprStmt
  | CIfStmt
  | CForStmt
  | CWhileStmt
  | CDoWhileStmt
  | CSwitchStmt
  | CReturnStmt
  | CBreakStmt
  | CContinueStmt
  | CEmptyStmt

export type CExpr =
  | { kind: 'number'; value: number; isFloat: boolean; line: number }
  | { kind: 'char'; value: number; raw: string; line: number }
  | { kind: 'string'; value: string; line: number }
  | { kind: 'null'; line: number }
  | { kind: 'ident'; name: string; line: number }
  | { kind: 'init-list'; items: CExpr[]; line: number }
  | { kind: 'sizeof'; targetType?: string; expr?: CExpr; line: number }
  | { kind: 'cast'; targetType: CTypeRef; expr: CExpr; line: number }
  | { kind: 'unary'; op: string; expr: CExpr; line: number }
  | { kind: 'postfix'; op: '++' | '--'; expr: CExpr; line: number }
  | { kind: 'binary'; op: string; left: CExpr; right: CExpr; line: number }
  | { kind: 'assign'; op: string; left: CExpr; right: CExpr; line: number }
  | { kind: 'ternary'; test: CExpr; consequent: CExpr; alternate: CExpr; line: number }
  | { kind: 'index'; target: CExpr; index: CExpr; line: number }
  | { kind: 'member'; target: CExpr; prop: string; arrow: boolean; line: number }
  | { kind: 'call'; callee: string; args: CExpr[]; line: number }

export interface CProgram {
  structs: Map<string, CStructDef>
  globals: CVarDeclStmt[]
  functions: Map<string, CFuncDef>
}

const PRIMITIVE_TYPES = new Set([
  'void', 'bool', 'char', 'short', 'int', 'long', 'float', 'double',
  'signed', 'unsigned', 'size_t',
])

const QUALIFIERS = new Set(['const', 'static', 'signed', 'unsigned'])

export function parseCProgram(source: string): CProgram {
  const tokens = tokenizeC(source)
  let pos = 0

  const structs = new Map<string, CStructDef>()
  const typedefs = new Map<string, string>() // alias -> structName or base type
  const globals: CVarDeclStmt[] = []
  const functions = new Map<string, CFuncDef>()

  const peek = (offset = 0): Token => tokens[Math.min(tokens.length - 1, pos + offset)]
  const next = (): Token => tokens[pos++] ?? tokens[tokens.length - 1]
  const match = (kind: Token['kind'], value?: string): boolean => {
    const t = peek()
    if (t.kind === kind && (value === undefined || t.value === value)) {
      pos++
      return true
    }
    return false
  }
  const expect = (kind: Token['kind'], value?: string): Token => {
    const t = peek()
    if (t.kind === kind && (value === undefined || t.value === value)) {
      pos++
      return t
    }
    throw new CCompileError(
      `Expected ${value ?? kind}, got '${t.value || t.kind}'`,
      t.line,
      t.column,
    )
  }

  function isTypeStart(offset = 0): boolean {
    const t = peek(offset)
    if (t.kind === 'keyword') {
      if (PRIMITIVE_TYPES.has(t.value) || QUALIFIERS.has(t.value) || t.value === 'struct') return true
    }
    if (t.kind === 'ident') {
      if (t.value === 'size_t' || typedefs.has(t.value) || structs.has(t.value)) return true
    }
    return false
  }

  function parseBaseType(): CTypeRef {
    while (peek().kind === 'keyword' && QUALIFIERS.has(peek().value)) next()

    let isStruct = false
    let base = 'int'

    if (match('keyword', 'struct')) {
      isStruct = true
      const nameTok = expect('ident')
      base = nameTok.value
    } else if (peek().kind === 'keyword' && PRIMITIVE_TYPES.has(peek().value)) {
      const parts: string[] = []
      while (peek().kind === 'keyword' && (PRIMITIVE_TYPES.has(peek().value) || QUALIFIERS.has(peek().value))) {
        parts.push(next().value)
      }
      base = parts.includes('double')
        ? 'double'
        : parts.includes('float')
          ? 'float'
          : parts.includes('char')
            ? 'char'
            : parts.includes('void')
              ? 'void'
              : parts.includes('bool')
                ? 'bool'
                : 'int'
    } else if (peek().kind === 'ident' && (typedefs.has(peek().value) || structs.has(peek().value) || peek().value === 'size_t')) {
      const name = next().value
      const resolved = typedefs.get(name) ?? name
      isStruct = structs.has(resolved)
      base = resolved
    } else {
      const t = peek()
      throw new CCompileError(`Expected type name, got '${t.value || t.kind}'`, t.line, t.column)
    }

    while (peek().kind === 'keyword' && peek().value === 'const') next()
    let pointerDepth = 0
    while (match('op', '*')) {
      pointerDepth++
      while (peek().kind === 'keyword' && peek().value === 'const') next()
    }
    return { base, pointerDepth, isStruct }
  }

  function parseStructBody(name: string, startLine: number): CStructDef {
    expect('punct', '{')
    const fields: CStructField[] = []
    while (!match('punct', '}')) {
      if (peek().kind === 'eof') throw new CCompileError('Unterminated struct definition', startLine)
      const baseType = parseBaseType()
      do {
        let ptr = baseType.pointerDepth
        while (match('op', '*')) ptr++
        const fieldName = expect('ident').value
        const dims: number[] = []
        while (match('punct', '[')) {
          const numTok = expect('number')
          dims.push(Number(numTok.value))
          expect('punct', ']')
        }
        fields.push({ name: fieldName, type: { ...baseType, pointerDepth: ptr }, dims })
      } while (match('punct', ','))
      expect('punct', ';')
    }
    const def: CStructDef = { kind: 'struct', name, fields, line: startLine }
    structs.set(name, def)
    return def
  }

  function parseTopLevel() {
    while (peek().kind !== 'eof') {
      const startLine = peek().line

      // typedef struct ...
      if (match('keyword', 'typedef')) {
        if (match('keyword', 'struct')) {
          const tagName = peek().kind === 'ident' ? next().value : `__anon_struct_${startLine}`
          // Register early so self-referential `struct ListNode *next;` resolves cleanly!
          if (!structs.has(tagName)) {
            structs.set(tagName, { kind: 'struct', name: tagName, fields: [], line: startLine })
          }
          if (peek().kind === 'punct' && peek().value === '{') {
            parseStructBody(tagName, startLine)
          }
          const alias = expect('ident').value
          typedefs.set(alias, tagName)
          const existing = structs.get(tagName)
          if (existing) structs.set(alias, existing)
          expect('punct', ';')
          continue
        }
        const base = parseBaseType()
        const alias = expect('ident').value
        typedefs.set(alias, base.base)
        expect('punct', ';')
        continue
      }

      // struct Tag { ... };
      if (peek().kind === 'keyword' && peek().value === 'struct' && peek(2).kind === 'punct' && peek(2).value === '{') {
        next()
        const tag = expect('ident').value
        if (!structs.has(tag)) {
          structs.set(tag, { kind: 'struct', name: tag, fields: [], line: startLine })
        }
        parseStructBody(tag, startLine)
        expect('punct', ';')
        continue
      }

      // Either function definition/prototype or global variable declaration
      const retType = parseBaseType()
      const nameTok = expect('ident')

      if (match('punct', '(')) {
        const params: CParam[] = []
        if (!match('punct', ')')) {
          if (peek().kind === 'keyword' && peek().value === 'void' && peek(1).kind === 'punct' && peek(1).value === ')') {
            next()
            expect('punct', ')')
          } else {
            do {
              const pType = parseBaseType()
              const pName = expect('ident').value
              const dims: number[] = []
              let isArray = false
              while (match('punct', '[')) {
                isArray = true
                if (peek().kind === 'number') {
                  dims.push(Number(next().value))
                } else {
                  dims.push(-1)
                }
                expect('punct', ']')
              }
              params.push({ name: pName, type: pType, isArray, dims })
            } while (match('punct', ','))
            expect('punct', ')')
          }
        }
        // Function prototype (declaration without body)
        if (match('punct', ';')) continue
        const body = parseBlock()
        functions.set(nameTok.value, {
          kind: 'func',
          name: nameTok.value,
          returnType: retType,
          params,
          body,
          line: startLine,
        })
        continue
      }

      // Global variable declaration
      const first = parseVarDeclaratorTail(nameTok.value, retType)
      const items: CVarDeclItem[] = [first]
      while (match('punct', ',')) {
        let ptr = 0
        while (match('op', '*')) ptr++
        const nextName = expect('ident').value
        items.push(parseVarDeclaratorTail(nextName, { ...retType, pointerDepth: ptr }))
      }
      expect('punct', ';')
      globals.push({ kind: 'var-decl', items, line: startLine })
    }
  }

  function parseVarDeclaratorTail(name: string, type: CTypeRef): CVarDeclItem {
    const dims: (CExpr | null)[] = []
    while (match('punct', '[')) {
      if (peek().kind === 'punct' && peek().value === ']') {
        dims.push(null)
      } else {
        dims.push(parseExpr())
      }
      expect('punct', ']')
    }
    let init: CExpr | undefined
    if (match('op', '=')) {
      init = parseInitializer()
    }
    return { name, type, dims, init }
  }

  function parseInitializer(): CExpr {
    if (peek().kind === 'punct' && peek().value === '{') {
      const tok = next()
      const items: CExpr[] = []
      if (!match('punct', '}')) {
        do {
          if (peek().kind === 'punct' && peek().value === '}') break
          items.push(parseInitializer())
        } while (match('punct', ','))
        expect('punct', '}')
      }
      return { kind: 'init-list', items, line: tok.line }
    }
    return parseAssign()
  }

  function parseVarDecl(expectSemi = true): CVarDeclStmt {
    const startLine = peek().line
    const base = parseBaseType()
    const items: CVarDeclItem[] = []
    let first = true
    do {
      let ptr = first ? base.pointerDepth : 0
      if (!first) {
        while (match('op', '*')) ptr++
      }
      first = false
      const name = expect('ident').value
      items.push(parseVarDeclaratorTail(name, { ...base, pointerDepth: ptr }))
    } while (match('punct', ','))
    if (expectSemi) expect('punct', ';')
    return { kind: 'var-decl', items, line: startLine }
  }

  function parseBlock(): CBlockStmt {
    const open = expect('punct', '{')
    const stmts: CStmt[] = []
    while (!match('punct', '}')) {
      if (peek().kind === 'eof') throw new CCompileError('Expected } to close block', open.line)
      stmts.push(parseStmt())
    }
    return { kind: 'block', stmts, line: open.line }
  }

  function parseStmt(): CStmt {
    const t = peek()
    if (t.kind === 'punct' && t.value === '{') return parseBlock()
    if (match('punct', ';')) return { kind: 'empty', line: t.line }

    if (match('keyword', 'if')) {
      expect('punct', '(')
      const test = parseExpr()
      expect('punct', ')')
      const consequent = parseStmt()
      const alternate = match('keyword', 'else') ? parseStmt() : undefined
      return { kind: 'if', test, consequent, alternate, line: t.line }
    }

    if (match('keyword', 'while')) {
      expect('punct', '(')
      const test = parseExpr()
      expect('punct', ')')
      const body = parseStmt()
      return { kind: 'while', test, body, line: t.line }
    }

    if (match('keyword', 'do')) {
      const body = parseStmt()
      expect('keyword', 'while')
      expect('punct', '(')
      const test = parseExpr()
      expect('punct', ')')
      expect('punct', ';')
      return { kind: 'do-while', body, test, line: t.line }
    }

    if (match('keyword', 'for')) {
      expect('punct', '(')
      let init: CVarDeclStmt | CExpr | undefined
      if (!match('punct', ';')) {
        if (isTypeStart()) {
          init = parseVarDecl(true)
        } else {
          init = parseExpr()
          expect('punct', ';')
        }
      }
      const test = peek().kind === 'punct' && peek().value === ';' ? undefined : parseExpr()
      expect('punct', ';')
      const update = peek().kind === 'punct' && peek().value === ')' ? undefined : parseExpr()
      expect('punct', ')')
      const body = parseStmt()
      return { kind: 'for', init, test, update, body, line: t.line }
    }

    if (match('keyword', 'switch')) {
      expect('punct', '(')
      const discriminant = parseExpr()
      expect('punct', ')')
      expect('punct', '{')
      const cases: CSwitchCase[] = []
      while (!match('punct', '}')) {
        if (match('keyword', 'case')) {
          const test = parseExpr()
          expect('op', ':')
          const stmts: CStmt[] = []
          while (
            peek().kind !== 'eof' &&
            !(peek().kind === 'keyword' && (peek().value === 'case' || peek().value === 'default')) &&
            !(peek().kind === 'punct' && peek().value === '}')
          ) {
            stmts.push(parseStmt())
          }
          cases.push({ test, stmts })
        } else if (match('keyword', 'default')) {
          expect('op', ':')
          const stmts: CStmt[] = []
          while (
            peek().kind !== 'eof' &&
            !(peek().kind === 'keyword' && (peek().value === 'case' || peek().value === 'default')) &&
            !(peek().kind === 'punct' && peek().value === '}')
          ) {
            stmts.push(parseStmt())
          }
          cases.push({ stmts })
        } else {
          throw new CCompileError('Expected case or default inside switch', peek().line)
        }
      }
      return { kind: 'switch', discriminant, cases, line: t.line }
    }

    if (match('keyword', 'return')) {
      if (match('punct', ';')) return { kind: 'return', line: t.line }
      const value = parseExpr()
      expect('punct', ';')
      return { kind: 'return', value, line: t.line }
    }

    if (match('keyword', 'break')) {
      expect('punct', ';')
      return { kind: 'break', line: t.line }
    }

    if (match('keyword', 'continue')) {
      expect('punct', ';')
      return { kind: 'continue', line: t.line }
    }

    if (isTypeStart()) {
      return parseVarDecl(true)
    }

    const expr = parseExpr()
    expect('punct', ';')
    return { kind: 'expr', expr, line: t.line }
  }

  function parseExpr(): CExpr {
    let left = parseAssign()
    while (match('punct', ',')) {
      const right = parseAssign()
      left = { kind: 'binary', op: ',', left, right, line: left.line }
    }
    return left
  }

  function parseAssign(): CExpr {
    const left = parseTernary()
    const t = peek()
    if (
      t.kind === 'op' &&
      (t.value === '=' || t.value === '+=' || t.value === '-=' || t.value === '*=' || t.value === '/=' || t.value === '%=')
    ) {
      next()
      const right = parseAssign()
      return { kind: 'assign', op: t.value, left, right, line: t.line }
    }
    return left
  }

  function parseTernary(): CExpr {
    const test = parseLogicalOr()
    if (match('op', '?')) {
      const consequent = parseExpr()
      expect('op', ':')
      const alternate = parseTernary()
      return { kind: 'ternary', test, consequent, alternate, line: test.line }
    }
    return test
  }

  function parseBinary(nextLevel: () => CExpr, ops: string[]): CExpr {
    let left = nextLevel()
    while (peek().kind === 'op' && ops.includes(peek().value)) {
      const op = next()
      const right = nextLevel()
      left = { kind: 'binary', op: op.value, left, right, line: op.line }
    }
    return left
  }

  const parseLogicalOr = () => parseBinary(parseLogicalAnd, ['||'])
  const parseLogicalAnd = () => parseBinary(parseBitOr, ['&&'])
  const parseBitOr = () => parseBinary(parseBitXor, ['|'])
  const parseBitXor = () => parseBinary(parseBitAnd, ['^'])
  const parseBitAnd = () => parseBinary(parseEquality, ['&'])
  const parseEquality = () => parseBinary(parseRelational, ['==', '!='])
  const parseRelational = () => parseBinary(parseShift, ['<', '<=', '>', '>='])
  const parseShift = () => parseBinary(parseAdd, ['<<', '>>'])
  const parseAdd = () => parseBinary(parseMul, ['+', '-'])
  const parseMul = () => parseBinary(parseUnary, ['*', '/', '%'])

  function parseUnary(): CExpr {
    const t = peek()
    if (match('keyword', 'sizeof')) {
      if (match('punct', '(')) {
        if (isTypeStart()) {
          const ty = parseBaseType()
          expect('punct', ')')
          return { kind: 'sizeof', targetType: ty.base, line: t.line }
        }
        const expr = parseExpr()
        expect('punct', ')')
        return { kind: 'sizeof', expr, line: t.line }
      }
      const expr = parseUnary()
      return { kind: 'sizeof', expr, line: t.line }
    }

    // C-style cast: (Type *) expr
    if (t.kind === 'punct' && t.value === '(' && isTypeStart(1)) {
      const saved = pos
      try {
        next()
        const targetType = parseBaseType()
        if (match('punct', ')')) {
          const expr = parseUnary()
          return { kind: 'cast', targetType, expr, line: t.line }
        }
      } catch {
        // Fallback to parenthesized expression
      }
      pos = saved
    }

    if (
      t.kind === 'op' &&
      (t.value === '-' || t.value === '+' || t.value === '!' || t.value === '~' || t.value === '++' || t.value === '--' || t.value === '*' || t.value === '&')
    ) {
      next()
      const expr = parseUnary()
      return { kind: 'unary', op: t.value, expr, line: t.line }
    }
    return parsePostfix()
  }

  function parsePostfix(): CExpr {
    let expr = parsePrimary()
    while (true) {
      if (match('punct', '[')) {
        const index = parseExpr()
        expect('punct', ']')
        expr = { kind: 'index', target: expr, index, line: expr.line }
      } else if (match('op', '.')) {
        const prop = expect('ident').value
        expr = { kind: 'member', target: expr, prop, arrow: false, line: expr.line }
      } else if (match('op', '->')) {
        const prop = expect('ident').value
        expr = { kind: 'member', target: expr, prop, arrow: true, line: expr.line }
      } else if (peek().kind === 'op' && (peek().value === '++' || peek().value === '--')) {
        const op = next().value as '++' | '--'
        expr = { kind: 'postfix', op, expr, line: expr.line }
      } else {
        break
      }
    }
    return expr
  }

  function parsePrimary(): CExpr {
    const t = peek()
    if (t.kind === 'number') {
      next()
      const isFloat = t.value.includes('.')
      const value = t.value.startsWith('0x') || t.value.startsWith('0X')
        ? parseInt(t.value, 16)
        : Number(t.value)
      return { kind: 'number', value, isFloat, line: t.line }
    }
    if (t.kind === 'char') {
      next()
      return { kind: 'char', value: t.value.charCodeAt(0) || 0, raw: t.value, line: t.line }
    }
    if (t.kind === 'string') {
      next()
      return { kind: 'string', value: t.value, line: t.line }
    }
    if (match('keyword', 'true')) return { kind: 'number', value: 1, isFloat: false, line: t.line }
    if (match('keyword', 'false')) return { kind: 'number', value: 0, isFloat: false, line: t.line }
    if (match('keyword', 'NULL')) return { kind: 'null', line: t.line }

    if (t.kind === 'ident') {
      next()
      if (match('punct', '(')) {
        const args: CExpr[] = []
        if (!match('punct', ')')) {
          do {
            args.push(parseAssign())
          } while (match('punct', ','))
          expect('punct', ')')
        }
        return { kind: 'call', callee: t.value, args, line: t.line }
      }
      return { kind: 'ident', name: t.value, line: t.line }
    }

    if (match('punct', '(')) {
      const inner = parseExpr()
      expect('punct', ')')
      return inner
    }

    throw new CCompileError(`Unexpected token '${t.value || t.kind}'`, t.line, t.column)
  }

  parseTopLevel()
  return { structs, globals, functions }
}
