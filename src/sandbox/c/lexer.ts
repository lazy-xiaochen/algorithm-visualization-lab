export type TokenKind =
  | 'number'
  | 'char'
  | 'string'
  | 'ident'
  | 'keyword'
  | 'op'
  | 'punct'
  | 'eof'

export interface Token {
  kind: TokenKind
  value: string
  line: number
  column: number
}

export class CCompileError extends Error {
  line: number
  column: number
  constructor(message: string, line = 1, column = 1) {
    super(message)
    this.name = 'CCompileError'
    this.line = line
    this.column = column
  }
}

export const C_KEYWORDS = new Set([
  'void', 'bool', 'char', 'short', 'int', 'long', 'float', 'double',
  'signed', 'unsigned', 'const', 'static', 'struct', 'typedef',
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default',
  'break', 'continue', 'return', 'sizeof', 'true', 'false', 'NULL',
])

const TWO_CHAR_OPS = new Set([
  '==', '!=', '<=', '>=', '&&', '||', '++', '--',
  '+=', '-=', '*=', '/=', '%=', '<<', '>>', '->',
])

const ONE_CHAR_OPS = new Set([
  '+', '-', '*', '/', '%', '=', '<', '>', '!', '&', '|', '^', '~', '?', ':', '.',
])

const PUNCTS = new Set(['(', ')', '{', '}', '[', ']', ';', ','])

export function tokenizeC(source: string): Token[] {
  const macros = new Map<string, Token[]>()
  const tokens: Token[] = []
  let i = 0
  let line = 1
  let col = 1
  const len = source.length

  const advance = () => {
    const ch = source[i++]
    if (ch === '\n') {
      line++
      col = 1
    } else {
      col++
    }
    return ch
  }

  while (i < len) {
    const ch = source[i]

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      advance()
      continue
    }

    // Line comment
    if (ch === '/' && source[i + 1] === '/') {
      while (i < len && source[i] !== '\n') advance()
      continue
    }

    // Block comment
    if (ch === '/' && source[i + 1] === '*') {
      const startLine = line
      const startCol = col
      advance()
      advance()
      let closed = false
      while (i < len) {
        if (source[i] === '*' && source[i + 1] === '/') {
          advance()
          advance()
          closed = true
          break
        }
        advance()
      }
      if (!closed) throw new CCompileError('Unterminated block comment', startLine, startCol)
      continue
    }

    // Preprocessor directives (#include, #define)
    if (ch === '#') {
      let directive = ''
      while (i < len && source[i] !== '\n') {
        directive += advance()
      }
      const defMatch = directive.match(/^#\s*define\s+([A-Za-z_]\w*)\s+(.+)$/)
      if (defMatch) {
        const macroName = defMatch[1]
        const macroBody = defMatch[2].replace(/\/\/.*$/, '').trim()
        if (macroBody) {
          const bodyTokens = tokenizeC(macroBody).filter(t => t.kind !== 'eof')
          macros.set(macroName, bodyTokens)
        }
      }
      continue
    }

    const startLine = line
    const startCol = col

    // String literal
    if (ch === '"') {
      advance()
      let out = ''
      let closed = false
      while (i < len) {
        const c = advance()
        if (c === '"') {
          closed = true
          break
        }
        if (c === '\\' && i < len) {
          const esc = advance()
          if (esc === 'n') out += '\n'
          else if (esc === 't') out += '\t'
          else if (esc === 'r') out += '\r'
          else if (esc === '0') out += '\0'
          else out += esc
        } else {
          out += c
        }
      }
      if (!closed) throw new CCompileError('Unterminated string literal', startLine, startCol)
      tokens.push({ kind: 'string', value: out, line: startLine, column: startCol })
      continue
    }

    // Char literal
    if (ch === "'") {
      advance()
      let val = ''
      if (i < len) {
        const c = advance()
        if (c === '\\' && i < len) {
          const esc = advance()
          if (esc === 'n') val = '\n'
          else if (esc === 't') val = '\t'
          else if (esc === '0') val = '\0'
          else val = esc
        } else {
          val = c
        }
      }
      if (source[i] !== "'") throw new CCompileError('Unterminated char literal', startLine, startCol)
      advance()
      tokens.push({ kind: 'char', value: val, line: startLine, column: startCol })
      continue
    }

    // Number literal (decimal, float, hex)
    if (/[0-9]/.test(ch)) {
      let raw = ''
      if (ch === '0' && (source[i + 1] === 'x' || source[i + 1] === 'X')) {
        raw += advance() + advance()
        while (i < len && /[0-9a-fA-F]/.test(source[i])) raw += advance()
      } else {
        while (i < len && /[0-9]/.test(source[i])) raw += advance()
        if (source[i] === '.' && /[0-9]/.test(source[i + 1] ?? '')) {
          raw += advance()
          while (i < len && /[0-9]/.test(source[i])) raw += advance()
        }
      }
      // Consume optional C integer/float suffixes like L, LL, U, f
      while (i < len && /[uUlLfF]/.test(source[i])) advance()
      tokens.push({ kind: 'number', value: raw, line: startLine, column: startCol })
      continue
    }

    // Identifier / keyword / macro expansion
    if (/[A-Za-z_]/.test(ch)) {
      let id = ''
      while (i < len && /[A-Za-z0-9_]/.test(source[i])) id += advance()
      const expanded = macros.get(id)
      if (expanded) {
        for (const t of expanded) {
          tokens.push({ ...t, line: startLine, column: startCol })
        }
      } else {
        tokens.push({
          kind: C_KEYWORDS.has(id) ? 'keyword' : 'ident',
          value: id,
          line: startLine,
          column: startCol,
        })
      }
      continue
    }

    // Two-char operator
    const two = source.slice(i, i + 2)
    if (TWO_CHAR_OPS.has(two)) {
      advance()
      advance()
      tokens.push({ kind: 'op', value: two, line: startLine, column: startCol })
      continue
    }

    if (ONE_CHAR_OPS.has(ch)) {
      advance()
      tokens.push({ kind: 'op', value: ch, line: startLine, column: startCol })
      continue
    }

    if (PUNCTS.has(ch)) {
      advance()
      tokens.push({ kind: 'punct', value: ch, line: startLine, column: startCol })
      continue
    }

    throw new CCompileError(`Unexpected character '${ch}'`, startLine, startCol)
  }

  tokens.push({ kind: 'eof', value: '', line, column: col })
  return tokens
}
