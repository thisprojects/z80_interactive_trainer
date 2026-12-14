// Macros and conditional assembly (MACRO / ENDM, IF / ELSE / ENDIF), handled before a line is
// assembled. `lines()` yields the lines the assembler should see, in order: macro definitions and
// skipped branches are left out, and macro uses are replaced by their bodies.

const MAX_DEPTH = 16
const MAX_LINES = 20000 // after expansion, so a runaway macro cannot hang the page
const WORD_AND_REST = /^([A-Za-z_.][\w.]*)?(:?)\s*(.*)$/
// quoted text is matched first, so that parameter names inside it are left alone
const QUOTED_OR_WORD = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_.][\w.]*/g

export class Preprocessor {
  // `host` supplies the assembler's own evaluate, stripComment, splitOperands, name rules and errors.
  constructor(host) {
    this.host = host
    this.macros = new Map() // name -> { params, body, lineNo }
    this.ifs = [] // open IFs, innermost last: { active, hadElse, lineNo }
    this.defining = null // the macro whose body is being collected
  }

  *lines(source) {
    const queue = source.map((text, i) => ({ text, lineNo: i + 1, depth: 0 }))
    for (let i = 0; i < queue.length; i++) {
      const line = queue[i]
      if (queue.length > MAX_LINES) throw this.host.error('Too many lines after macro expansion', line.lineNo)
      const d = this.directive(line.text)
      if (this.defining) this.collect(d, line)
      else if (d.word === 'if' || d.word === 'else' || d.word === 'endif') this.condition(d, line.lineNo)
      else if (this.ifs.some((c) => !c.active)) continue
      else if (d.word === 'macro') this.define(d, line.lineNo)
      else if (d.word === 'endm') throw this.host.error('ENDM without MACRO', line.lineNo)
      else if (d.word === 'use') queue.splice(i + 1, 0, ...this.expand(d, line))
      else yield line
    }
    if (this.defining) throw this.host.error('MACRO without ENDM', this.defining.lineNo)
    if (this.ifs.length) throw this.host.error('IF without ENDIF', this.ifs.at(-1).lineNo)
  }

  // Which of our own words, or which macro, a line holds: { word, name, args, label }.
  directive(text) {
    const code = this.host.stripComment(text).trimEnd()
    const [, first = '', colon, rest] = WORD_AND_REST.exec(code.trimStart()) ?? []
    const [, second = '', , tail] = WORD_AND_REST.exec(rest ?? '') ?? []
    const name = first.toLowerCase()
    const next = second.toLowerCase()
    if (next === 'macro') return { word: 'macro', name, args: tail }
    if (!colon && ['if', 'else', 'endif', 'endm'].includes(name)) return { word: name, args: rest }
    if (!colon && this.macros.has(name)) return { word: 'use', name, args: rest }
    // a label in front of a macro use: `label: name args`, or `label name args` in the first column
    if ((colon || !/^\s/.test(code)) && this.macros.has(next)) return { word: 'use', name: next, args: tail, label: name }
    return {}
  }

  condition({ word, args }, lineNo) {
    if (word === 'if') {
      const skipped = this.ifs.some((c) => !c.active) // inside a skipped branch nothing is evaluated
      this.ifs.push({ active: !skipped && this.host.evaluate(args, lineNo) !== 0, hadElse: false, lineNo })
      return
    }
    const open = this.ifs.at(-1)
    if (!open) throw this.host.error(`${word.toUpperCase()} without IF`, lineNo)
    if (word === 'endif') this.ifs.pop()
    else {
      if (open.hadElse) throw this.host.error('This IF already has an ELSE', lineNo)
      open.active = !open.active
      open.hadElse = true
    }
  }

  define({ name, args }, lineNo) {
    const { host } = this
    if (!name) throw host.error('MACRO needs a name before it', lineNo)
    if (!host.isMacroName(name)) throw host.error(`"${name.toUpperCase()}" cannot be used as a macro name`, lineNo)
    if (this.macros.has(name)) throw host.error(`Macro "${name}" is defined twice`, lineNo)
    const params = host.splitOperands(args.trim()).map((a) => a.toLowerCase())
    const bad = params.find((p) => !host.isParameterName(p))
    if (bad) throw host.error(`"${bad.toUpperCase()}" is a register or assembler word and cannot name a macro parameter`, lineNo)
    this.defining = { params, body: [], lineNo }
    this.macros.set(name, this.defining)
  }

  collect(d, { text, lineNo }) {
    if (d.word === 'macro') throw this.host.error('A macro cannot be defined inside another', lineNo)
    if (d.word === 'endm') this.defining = null
    else this.defining.body.push(text)
  }

  // The body of a macro with its parameters filled in. Errors in it are reported at the line that used it.
  expand({ name, args, label }, { lineNo, depth }) {
    if (depth >= MAX_DEPTH) throw this.host.error(`Macro "${name}" calls itself too deeply`, lineNo)
    const { params, body } = this.macros.get(name)
    const values = this.host.splitOperands(args.trim())
    const fill = (word) => {
      const i = params.indexOf(word.toLowerCase())
      return i < 0 ? word : values[i] ?? ''
    }
    const lines = body.map((text) => ({ text: this.host.stripComment(text).replace(QUOTED_OR_WORD, fill), lineNo, depth: depth + 1 }))
    return label ? [{ text: `${label}:`, lineNo, depth }, ...lines] : lines
  }
}
