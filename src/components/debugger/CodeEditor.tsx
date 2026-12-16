import { useEffect, useRef } from 'react'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { cpp } from '@codemirror/lang-cpp'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { bracketMatching, defaultHighlightStyle, HighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language'
import { Compartment, EditorState, RangeSet, StateEffect, StateField } from '@codemirror/state'
import {
  Decoration,
  EditorView,
  gutter,
  GutterMarker,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view'
import type { DecorationSet } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import type { SandboxLanguage } from '../../sandbox/types'

function buildLanguageExtension(language: SandboxLanguage) {
  if (language === 'c') return cpp()
  if (language === 'python') return python()
  return javascript({ typescript: language !== 'javascript' })
}

const setActiveLineEffect = StateEffect.define<number | null>()
const setErrorLineEffect = StateEffect.define<number | null>()
const setBreakpointsEffect = StateEffect.define<number[]>()

class BreakpointMarker extends GutterMarker {
  toDOM() {
    const dot = document.createElement('span')
    dot.className = 'cm-bp-dot'
    dot.textContent = '●'
    return dot
  }
}

const bpMarker = new BreakpointMarker()

const activeLineDeco = Decoration.line({ class: 'cm-exec-line' })
const errorLineDeco = Decoration.line({ class: 'cm-error-line' })

const activeLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, tr) {
    let next = value.map(tr.changes)
    for (const effect of tr.effects) {
      if (effect.is(setActiveLineEffect)) {
        const lineNum = effect.value
        if (lineNum && lineNum >= 1 && lineNum <= tr.state.doc.lines) {
          const line = tr.state.doc.line(lineNum)
          next = Decoration.set([activeLineDeco.range(line.from)])
        } else {
          next = Decoration.none
        }
      }
    }
    return next
  },
  provide: f => EditorView.decorations.from(f),
})

const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, tr) {
    let next = value.map(tr.changes)
    for (const effect of tr.effects) {
      if (effect.is(setErrorLineEffect)) {
        const lineNum = effect.value
        if (lineNum && lineNum >= 1 && lineNum <= tr.state.doc.lines) {
          const line = tr.state.doc.line(lineNum)
          next = Decoration.set([errorLineDeco.range(line.from)])
        } else {
          next = Decoration.none
        }
      }
    }
    return next
  },
  provide: f => EditorView.decorations.from(f),
})

const breakpointsField = StateField.define<RangeSet<GutterMarker>>({
  create: () => RangeSet.empty,
  update(set, tr) {
    let next = set.map(tr.changes)
    for (const effect of tr.effects) {
      if (effect.is(setBreakpointsEffect)) {
        const lines = [...new Set(effect.value)]
          .filter(n => n >= 1 && n <= tr.state.doc.lines)
          .sort((a, b) => a - b)
        next = RangeSet.of(lines.map(n => bpMarker.range(tr.state.doc.line(n).from)))
      }
    }
    return next
  },
})

const darkHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#7de6c8', fontWeight: '600' },
  { tag: [tags.name, tags.deleted, tags.character, tags.macroName], color: '#d7ebe9' },
  { tag: [tags.function(tags.variableName), tags.labelName], color: '#8ac2ff' },
  { tag: [tags.color, tags.constant(tags.name), tags.standard(tags.name)], color: '#f6c177' },
  { tag: [tags.definition(tags.name), tags.separator], color: '#e1eeec' },
  { tag: [tags.typeName, tags.className, tags.number, tags.changed, tags.annotation, tags.modifier, tags.self, tags.namespace], color: '#f3c677' },
  { tag: [tags.operator, tags.operatorKeyword, tags.url, tags.escape, tags.regexp, tags.link, tags.special(tags.string)], color: '#9ad5df' },
  { tag: [tags.meta, tags.comment], color: '#7c969b', fontStyle: 'italic' },
  { tag: tags.string, color: '#a8e39a' },
  { tag: tags.bool, color: '#ff9eb1' },
])

function buildTheme(dark: boolean) {
  return [
    EditorView.theme(
      {
        '&': {
          height: '100%',
          fontSize: '13.5px',
          backgroundColor: dark ? '#122026' : '#fbfdfd',
          color: dark ? '#e1eeec' : '#172e32',
        },
        '.cm-scroller': {
          fontFamily: '"Cascadia Mono", Consolas, "Fira Code", monospace',
          lineHeight: '1.6',
        },
        '.cm-content': {
          padding: '10px 0',
          caretColor: dark ? '#59d9b8' : '#087b61',
        },
        '.cm-gutters': {
          backgroundColor: dark ? '#16262d' : '#f1f6f6',
          color: dark ? '#7e999e' : '#6c8086',
          borderRight: dark ? '1px solid #2b3f45' : '1px solid #dfe8e7',
          userSelect: 'none',
        },
        '.cm-activeLine': {
          backgroundColor: dark ? '#1c313a88' : '#e6f3ef55',
        },
        '.cm-activeLineGutter': {
          backgroundColor: dark ? '#203842' : '#e1f0ec',
          color: dark ? '#c2e4dd' : '#087b61',
        },
        '.cm-selectionBackground, ::selection': {
          backgroundColor: dark ? '#265c52 !important' : '#bfe8dc !important',
        },
        '.cm-cursor': {
          borderLeftColor: dark ? '#59d9b8' : '#087b61',
          borderLeftWidth: '2px',
        },
        '.cm-bp-gutter': {
          width: '18px',
          cursor: 'pointer',
        },
        '.cm-bp-gutter .cm-gutterElement': {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 2px',
          cursor: 'pointer',
        },
        '.cm-bp-dot': {
          color: '#e04f64',
          fontSize: '12px',
          lineHeight: '1',
        },
        '.cm-exec-line': {
          backgroundColor: dark ? '#1f5348cc !important' : '#c8f0e4 !important',
          boxShadow: dark ? 'inset 3px 0 0 #59d9b8' : 'inset 3px 0 0 #087b61',
        },
        '.cm-error-line': {
          backgroundColor: dark ? '#5d2330aa !important' : '#fde2e6 !important',
          boxShadow: 'inset 3px 0 0 #dc405b',
        },
      },
      { dark },
    ),
    syntaxHighlighting(dark ? darkHighlight : defaultHighlightStyle),
  ]
}

export function CodeEditor({
  value,
  onChange,
  language = 'typescript',
  activeLine,
  errorLine,
  breakpoints,
  onToggleBreakpoint,
  onRun,
  dark,
}: {
  value: string
  onChange: (next: string) => void
  language?: SandboxLanguage
  activeLine: number | null
  errorLine: number | null
  breakpoints: number[]
  onToggleBreakpoint: (line: number) => void
  onRun: () => void
  dark: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const themeComp = useRef(new Compartment())
  const langComp = useRef(new Compartment())
  const callbacksRef = useRef({ onChange, onToggleBreakpoint, onRun })
  callbacksRef.current = { onChange, onToggleBreakpoint, onRun }

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const bpGutter = gutter({
      class: 'cm-bp-gutter',
      markers: view => view.state.field(breakpointsField),
      initialSpacer: () => bpMarker,
      domEventHandlers: {
        mousedown(view, line) {
          const lineNum = view.state.doc.lineAt(line.from).number
          callbacksRef.current.onToggleBreakpoint(lineNum)
          return true
        },
      },
    })

    const state = EditorState.create({
      doc: value,
      extensions: [
        bpGutter,
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        indentOnInput(),
        bracketMatching(),
        langComp.current.of(buildLanguageExtension(language)),
        activeLineField,
        errorLineField,
        breakpointsField,
        themeComp.current.of(buildTheme(dark)),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              callbacksRef.current.onRun()
              return true
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            callbacksRef.current.onChange(update.state.doc.toString())
          }
        }),
      ],
    })

    const view = new EditorView({ state, parent: host })
    viewRef.current = view
    return () => {
      view.destroy()
      viewRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync external document replacements (e.g. template switch / load snippet)
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const current = view.state.doc.toString()
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      })
    }
  }, [value])

  // Sync theme
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({
      effects: themeComp.current.reconfigure(buildTheme(dark)),
    })
  }, [dark])

  // Sync syntax language
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({
      effects: langComp.current.reconfigure(buildLanguageExtension(language)),
    })
  }, [language])

  // Sync active execution line & scroll into view
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const effects: StateEffect<unknown>[] = [setActiveLineEffect.of(activeLine)]
    if (activeLine && activeLine >= 1 && activeLine <= view.state.doc.lines) {
      const pos = view.state.doc.line(activeLine).from
      view.dispatch({ effects, scrollIntoView: false })
      view.dispatch({ effects: EditorView.scrollIntoView(pos, { y: 'nearest' }) })
    } else {
      view.dispatch({ effects })
    }
  }, [activeLine])

  // Sync error line
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({ effects: setErrorLineEffect.of(errorLine) })
  }, [errorLine])

  // Sync breakpoints
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({ effects: setBreakpointsEffect.of(breakpoints) })
  }, [breakpoints])

  return <div ref={hostRef} className="cm-host" />
}
