// Two-pass Z80 assembler for the trainer's subset (see docs/assembler.md). Emits real Z80 machine code.

import { Preprocessor } from './preprocessor.js'

export class AsmError extends Error {
  constructor(message, line) {
    super(line ? `Line ${line}: ${message}` : message)
    this.name = 'AsmError'
    this.line = line
  }
}

export const DEFAULT_ORIGIN = 0x8000

const REG8 = { b: 0, c: 1, d: 2, e: 3, h: 4, l: 5, a: 7 }
const REG16 = { bc: 0, de: 1, hl: 2, sp: 3 }
const COND = { nz: 0, z: 1, nc: 2, c: 3, po: 4, pe: 5, p: 6, m: 7 }
const ALU_OPS = { add: 0, adc: 1, sub: 2, sbc: 3, and: 4, xor: 5, or: 6, cp: 7 }
const SHIFT_OPS = { rlc: 0, rrc: 1, rl: 2, rr: 3, sla: 4, sra: 5, sll: 6, srl: 7 }
const BIT_OPS = { bit: 1, res: 2, set: 3 }
const SIMPLE = {
  nop: [0x00], halt: [0x76], rlca: [0x07], rrca: [0x0f], rla: [0x17], rra: [0x1f],
  cpl: [0x2f], scf: [0x37], ccf: [0x3f], neg: [0xed, 0x44], ldir: [0xed, 0xb0],
  lddr: [0xed, 0xb8], ret: [0xc9], daa: [0x27], exx: [0xd9],
  ldi: [0xed, 0xa0], ldd: [0xed, 0xa8], cpi: [0xed, 0xa1], cpd: [0xed, 0xa9],
  cpir: [0xed, 0xb1], cpdr: [0xed, 0xb9],
  di: [0xf3], ei: [0xfb],
  rld: [0xed, 0x6f], rrd: [0xed, 0x67], reti: [0xed, 0x4d], retn: [0xed, 0x45],
}
const INDEX_PREFIX = { ix: 0xdd, iy: 0xfd }
// Real Z80 instructions this trainer does not implement. Naming them explicitly stops an
// un-indented one (e.g. `ini`) from being silently read as a label.
const UNSUPPORTED = new Set([
  'ini', 'ind', 'inir', 'indr', 'outi', 'outd', 'otir', 'otdr',
])
const RESERVED_LABELS = new Set([...Object.keys(REG8), ...Object.keys(REG16), ...Object.keys(COND), 'af', 'ix', 'iy'])
// Words pasmo will not take as a label: instructions, directives, operators and the other register names.
const RESERVED_WORDS = `nop halt rlca rrca rla rra cpl scf ccf neg ldir lddr ret daa exx ldi ldd cpi cpd cpir cpdr di ei
  add adc sub sbc and xor or cp rlc rrc rl rr sla sra sll srl bit res set ld inc dec jp jr djnz call push pop rst
  out in ex im ini ind inir indr outi outd otir otdr retn reti rld rrd org equ db defb dw defw ds defs end defm
  defl if else endif local proc endp macro endm rept irp irpc exitm include incbin public .shift .error .warning
  high low mod not shl shr eq ne lt le gt ge nul defined i r ixh ixl iyh iyl`
const PASMO_WORDS = new Set(RESERVED_WORDS.split(/\s+/))
const MAX_ADDRESS = 0x10000
const DIRECTIVES = new Set(['org', 'equ', 'defl', 'db', 'defb', 'dw', 'defw', 'ds', 'defs', 'end'])
export const MNEMONICS = new Set([
  ...Object.keys(SIMPLE), ...Object.keys(ALU_OPS), ...Object.keys(SHIFT_OPS),
  ...Object.keys(BIT_OPS), 'ld', 'inc', 'dec', 'jp', 'jr', 'djnz', 'call', 'push',
  'pop', 'rst', 'out', 'in', 'ex', 'im',
])

// ---------- expression evaluation ----------

function tokenizeExpr(text, line) {
  const tokens = []
  const re = /\s*(?:(0x[0-9a-f]+|\$[0-9a-f]+(?![\w])|[0-9][0-9a-f]*h(?![\w])|0b[01]+|%[01]+|[0-9]+)|('(?:[^'\\]|\\.)')|("(?:[^"\\]|\\.)")|([a-z_.][\w.]*)|(\$)|(<<|>>|[-+*/&|^~()]))/iy
  let pos = 0
  while (pos < text.length) {
    re.lastIndex = pos
    const m = re.exec(text)
    if (!m) {
      if (text.slice(pos).trim() === '') break
      throw new AsmError(`Cannot parse expression "${text.trim()}"`, line)
    }
    pos = re.lastIndex
    if (m[1] !== undefined) tokens.push({ t: 'num', v: parseNumber(m[1]) })
    else if (m[2] !== undefined || m[3] !== undefined) {
      const body = (m[2] || m[3]).slice(1, -1)
      tokens.push({ t: 'num', v: unescape(body).charCodeAt(0) })
    } else if (m[4] !== undefined) tokens.push({ t: 'id', v: m[4].toLowerCase() })
    else if (m[5] !== undefined) tokens.push({ t: 'here' })
    else tokens.push({ t: 'op', v: m[6] })
  }
  return tokens
}

function parseNumber(s) {
  const l = s.toLowerCase()
  if (l.startsWith('0x')) return parseInt(l.slice(2), 16)
  if (l.startsWith('$')) return parseInt(l.slice(1), 16)
  if (l.startsWith('%')) return parseInt(l.slice(1), 2)
  if (/h$/.test(l)) return parseInt(l.slice(0, -1), 16) // before 0b: 0BFh is hexadecimal
  if (l.startsWith('0b')) return parseInt(l.slice(2), 2)
  return parseInt(l, 10)
}

function unescape(s) {
  if (s[0] !== '\\') return s
  return { n: '\n', r: '\r', t: '\t', 0: '\0', '\\': '\\', "'": "'", '"': '"' }[s[1]] ?? s[1]
}

// Evaluates an expression. `symbols` is a Map; `here` is the current address.
// Returns undefined when a symbol is not (yet) defined and `allowUndefined` is set.
export function evaluate(text, symbols, here, line, allowUndefined = false) {
  const tokens = tokenizeExpr(text, line)
  if (tokens.length === 0) throw new AsmError('Missing expression', line)
  let i = 0
  let undef = false

  const primary = () => {
    const tok = tokens[i++]
    if (!tok) throw new AsmError(`Unexpected end of expression "${text.trim()}"`, line)
    if (tok.t === 'num') return tok.v
    if (tok.t === 'here') return here
    if (tok.t === 'id' && (tok.v === 'high' || tok.v === 'low')) {
      const v = primary()
      // HIGH and LOW bind very loosely in pasmo, so ask for brackets rather than guess
      if (tokens[i]?.t === 'op' && tokens[i].v !== ')') throw new AsmError(`Add brackets to show what ${tok.v.toUpperCase()} applies to in "${text.trim()}"`, line)
      return tok.v === 'high' ? (v >> 8) & 0xff : v & 0xff
    }
    if (tok.t === 'id') {
      if (symbols.has(tok.v)) return symbols.get(tok.v)
      if (allowUndefined) { undef = true; return 0 }
      throw new AsmError(`Unknown symbol "${tok.v}"`, line)
    }
    if (tok.v === '(') {
      const v = or()
      if (tokens[i++]?.v !== ')') throw new AsmError('Missing ")"', line)
      return v
    }
    // a sign after an operator, as in 2*-3 (one at the start of a sum is handled by add)
    if (tok.v === '-') return -primary()
    if (tok.v === '+') return primary()
    if (tok.v === '~') return ~primary()
    throw new AsmError(`Unexpected "${tok.v}" in expression`, line)
  }
  const binary = (next, ops) => () => {
    let v = next()
    while (tokens[i]?.t === 'op' && ops[tokens[i].v]) {
      const f = ops[tokens[i++].v]
      v = f(v, next())
    }
    return v
  }
  // As in pasmo, / and >> treat their operands as unsigned 16-bit numbers.
  const word = (v) => v & 0xffff
  const divide = (a, b) => {
    if (word(b) === 0) throw new AsmError('Division by zero', line)
    return Math.floor(word(a) / word(b))
  }
  const shiftBy = (f) => (a, b) => {
    if (b < 0 || b > 31) throw new AsmError(`Shift count ${b} must be between 0 and 31`, line)
    return f(a, b)
  }
  const mul = binary(primary, {
    '*': (a, b) => a * b, '/': divide, '<<': shiftBy((a, b) => a << b), '>>': shiftBy((a, b) => word(a) >>> b),
  })
  const sums = { '+': (a, b) => a + b, '-': (a, b) => a - b }
  // pasmo applies a leading - or ~ to everything up to the end of the sum, so -1+2 is -3 there (as is +-1+2).
  // Rather than give either answer silently, ask for brackets.
  const add = () => {
    if (tokens[i]?.v === '+' && ['-', '~'].includes(tokens[i + 1]?.v)) i++
    const sign = ['-', '~'].includes(tokens[i]?.v) ? tokens[i++].v : null
    let v = mul()
    if (sign) {
      if (sums[tokens[i]?.v]) throw new AsmError(`Add brackets to show what the leading "${sign}" applies to in "${text.trim()}"`, line)
      v = sign === '-' ? -v : ~v
    }
    while (sums[tokens[i]?.v]) v = sums[tokens[i++].v](v, mul())
    return v
  }
  const and = binary(add, { '&': (a, b) => a & b })
  const xor = binary(and, { '^': (a, b) => a ^ b })
  const or = binary(xor, { '|': (a, b) => a | b })

  const value = or()
  if (i < tokens.length) throw new AsmError(`Unexpected "${tokens[i].v ?? '$'}" in expression`, line)
  return undef ? undefined : value
}

// ---------- line parsing ----------

// True when the apostrophe at text[i] is the one in the register name AF' (not a character literal).
const isAltAf = (text, i) => text[i] === "'" && /(?:^|[^\w.])af$/i.test(text.slice(0, i))

function stripComment(line) {
  let quote = null
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
    } else if (ch === "'" && isAltAf(line, i)) continue
    else if (ch === '"' || ch === "'") quote = ch
    else if (ch === ';') return line.slice(0, i)
  }
  return line
}

function splitOperands(text) {
  const out = []
  let depth = 0
  let quote = null
  let cur = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      cur += ch
      if (ch === '\\') cur += text[++i] ?? ''
      else if (ch === quote) quote = null
    } else if (ch === "'" && isAltAf(text, i)) cur += ch
    else if (ch === '"' || ch === "'") { quote = ch; cur += ch }
    else if (ch === '(') { depth++; cur += ch }
    else if (ch === ')') { depth--; cur += ch }
    else if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = '' }
    else cur += ch
  }
  if (cur.trim() !== '' || out.length) out.push(cur.trim())
  return out
}

function parseLine(raw, lineNo) {
  const text = stripComment(raw).replace(/\s+$/, '')
  if (text.trim() === '') return null
  let rest = text
  let label = null
  let bare = null // a first-column word with no colon, read as a label
  const m = /^([A-Za-z_.][\w.]*)(:?)/.exec(text)
  if (m && text[0] !== ' ' && text[0] !== '\t') {
    const word = m[1].toLowerCase()
    const isOp = (MNEMONICS.has(word) || DIRECTIVES.has(word)) && !m[2]
    if (UNSUPPORTED.has(word) && !m[2]) {
      // `ini` alone is the unsupported instruction; in `ini EQU 5` it is being used as a label, which is refused later
      const next = /^\s*(\S+)/.exec(text.slice(m[0].length))?.[1]?.toLowerCase()
      if (!(next && (MNEMONICS.has(next) || DIRECTIVES.has(next)))) {
        throw new AsmError(`${word.toUpperCase()} is not supported by this trainer`, lineNo)
      }
    }
    if (!isOp) {
      label = word
      if (!m[2]) bare = m[1]
      rest = text.slice(m[0].length)
    }
  } else if (/^\s*[A-Za-z_.][\w.]*:/.test(text)) {
    const mm = /^\s*([A-Za-z_.][\w.]*):/.exec(text)
    label = mm[1].toLowerCase()
    rest = text.slice(mm[0].length)
  }
  rest = rest.trim()
  if (rest === '') return { label, lineNo }
  const sp = /^(\S+)\s*(.*)$/.exec(rest)
  let mnemonic = sp[1].toLowerCase()
  let args = sp[2]
  if (UNSUPPORTED.has(mnemonic)) throw new AsmError(`${mnemonic.toUpperCase()} is not supported by this trainer`, lineNo)
  if (!MNEMONICS.has(mnemonic) && !DIRECTIVES.has(mnemonic)) {
    const why = bare ? `. "${bare}" is in the first column, so it was read as a label: is it a mistyped instruction?` : ''
    throw new AsmError(`Unknown instruction "${sp[1]}"${why}`, lineNo)
  }
  if (label && (mnemonic === 'equ' || mnemonic === 'defl')) return { label, mnemonic, operands: [args.trim()], lineNo }
  return { label, mnemonic, operands: splitOperands(args), lineNo }
}

// ---------- operand classification ----------

function classify(op) {
  const l = op.trim().toLowerCase()
  if (l in REG8) return { kind: 'r8', n: REG8[l], name: l }
  if (l === '(hl)') return { kind: 'r8', n: 6, name: '(hl)' }
  if (l === 'af') return { kind: 'af' }
  if (l === "af'") return { kind: 'afalt' }
  if (l === 'ix' || l === 'iy') return { kind: 'idx', name: l }
  const indexed = /^\(\s*(ix|iy)\s*(?:([+-].*))?\)$/i.exec(op.trim())
  if (indexed) return { kind: 'ixmem', reg: indexed[1].toLowerCase(), expr: indexed[2] ?? '0' }
  if (l in REG16) return { kind: 'r16', n: REG16[l], name: l }
  if (l === '(bc)' || l === '(de)') return { kind: 'ind', name: l }
  if (l === '(sp)') return { kind: 'ind', name: l }
  if (l === '(c)') return { kind: 'portc' }
  if (l === 'i' || l === 'r') return { kind: 'special', name: l }
  if (l in COND) return { kind: 'cond', n: COND[l], name: l }
  if (l.startsWith('(') && wrapsWhole(op.trim())) return { kind: 'mem', expr: op.trim().slice(1, -1) }
  return { kind: 'imm', expr: op.trim() }
}

function wrapsWhole(s) {
  if (!s.endsWith(')')) return false
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++
    else if (s[i] === ')' && --depth === 0 && i < s.length - 1) return false
  }
  return depth === 0
}

// ---------- encoder ----------

function encode(ins, ctx) {
  const { mnemonic: mn, operands, lineNo } = ins
  const fail = (msg) => { throw new AsmError(msg, lineNo) }
  // "C" is the carry condition (not register C) in jumps, calls and returns
  const condC = ['jp', 'jr', 'call', 'ret'].includes(mn)
  const ops = operands.map((o, i) =>
    condC && i === 0 && o.trim().toLowerCase() === 'c' ? { kind: 'cond', n: COND.c, name: 'c' } : classify(o))
  const val = (expr) => ctx.eval(expr)
  const n8 = (expr) => {
    const v = val(expr)
    if (v === undefined) return 0
    if (v < -128 || v > 255) fail(`Value ${v} does not fit in 8 bits`)
    return v & 0xff
  }
  const n16 = (expr) => {
    const v = val(expr)
    if (v === undefined) return [0, 0]
    if (v < -32768 || v > 65535) fail(`Value ${v} does not fit in 16 bits`)
    return [v & 0xff, (v >> 8) & 0xff]
  }
  const rel = (expr) => {
    const target = val(expr)
    if (target === undefined) return 0
    const d = target - (ctx.pc + 2)
    if (d < -128 || d > 127) fail(`Jump target out of range for relative jump (${d})`)
    return d & 0xff
  }
  // displacement of (IX+d) / (IY+d). As in pasmo, the sign after IX belongs to the first term only,
  // so (IX-2+1) is -1.
  const disp = (expr) => {
    const v = val(/^[+-]\s*[^\s+\-~]/.test(expr) ? `0${expr}` : expr)
    if (v === undefined) return 0
    if (v < -128 || v > 127) fail(`Index offset ${v} must be between -128 and 127`)
    return v & 0xff
  }
  const need = (count) => {
    if (ops.length !== count) fail(`"${mn.toUpperCase()}" needs ${count} operand${count === 1 ? '' : 's'}`)
  }
  const bad = () => fail(`Invalid operands for ${mn.toUpperCase()}`)

  if (mn in SIMPLE) {
    if (mn === 'ret' && ops.length === 1) {
      if (ops[0].kind !== 'cond') bad()
      return [0xc0 | (ops[0].n << 3)]
    }
    need(0)
    return [...SIMPLE[mn]]
  }

  if (mn in ALU_OPS) {
    // As in pasmo: ADD, ADC and SBC always name their destination ("ADD A,x"), because they also have
    // 16-bit forms. SUB, AND, XOR, OR and CP take the one operand only ("SUB x", never "SUB A,x").
    const NAME = mn.toUpperCase()
    let [dst, src] = ops
    if (mn === 'add' || mn === 'adc' || mn === 'sbc') {
      if (ops.length === 1) fail(`${NAME} needs a destination: write "${NAME} A,x", not "${NAME} x"`)
      need(2)
    } else {
      if (ops.length === 2) fail(`${NAME} takes one operand: write "${NAME} x", not "${NAME} A,x"`)
      need(1)
      src = dst
      dst = null
    }
    if (mn === 'add' && dst?.kind === 'r16' && dst.name === 'hl') {
      if (src.kind !== 'r16') bad()
      return [0x09 | (src.n << 4)]
    }
    if ((mn === 'adc' || mn === 'sbc') && dst?.kind === 'r16' && dst.name === 'hl') {
      if (src.kind !== 'r16') bad()
      return [0xed, (mn === 'adc' ? 0x4a : 0x42) | (src.n << 4)]
    }
    if (mn === 'add' && dst?.kind === 'idx') {
      // ADD IX,rr where rr is BC, DE, SP or IX itself (not HL, not the other index register)
      const code = src.kind === 'r16' && src.name !== 'hl' ? src.n : src.kind === 'idx' && src.name === dst.name ? 2 : -1
      if (code < 0) bad()
      return [INDEX_PREFIX[dst.name], 0x09 | (code << 4)]
    }
    if (dst && !(dst.kind === 'r8' && dst.n === 7)) bad()
    if (src.kind === 'ixmem') return [INDEX_PREFIX[src.reg], 0x86 | (ALU_OPS[mn] << 3), disp(src.expr)]
    if (src.kind === 'r8') return [0x80 | (ALU_OPS[mn] << 3) | src.n]
    if (src.kind === 'imm') return [0xc6 | (ALU_OPS[mn] << 3), n8(src.expr)]
    bad()
  }

  if (mn in SHIFT_OPS) {
    need(1)
    if (ops[0].kind === 'ixmem') return [INDEX_PREFIX[ops[0].reg], 0xcb, disp(ops[0].expr), (SHIFT_OPS[mn] << 3) | 6]
    if (ops[0].kind !== 'r8') bad()
    return [0xcb, (SHIFT_OPS[mn] << 3) | ops[0].n]
  }

  if (mn in BIT_OPS) {
    need(2)
    if (ops[0].kind !== 'imm' || (ops[1].kind !== 'r8' && ops[1].kind !== 'ixmem')) bad()
    const b = val(ops[0].expr)
    const indexed = ops[1].kind === 'ixmem'
    const target = indexed ? 6 : ops[1].n
    const wrap = (second) => (indexed ? [INDEX_PREFIX[ops[1].reg], 0xcb, disp(ops[1].expr), second] : [0xcb, second])
    if (b === undefined && !ctx.final) return wrap((BIT_OPS[mn] << 6) | target)
    if (b === undefined || b < 0 || b > 7) fail('Bit number must be 0-7')
    return wrap((BIT_OPS[mn] << 6) | (b << 3) | target)
  }

  switch (mn) {
    case 'ld': return encodeLd(ops, { need, bad, n8, n16, disp, fail })
    case 'inc':
    case 'dec': {
      need(1)
      const o = ops[0]
      const dec = mn === 'dec'
      if (o.kind === 'r8') return [0x04 | (o.n << 3) | (dec ? 1 : 0)]
      if (o.kind === 'r16') return [0x03 | (o.n << 4) | (dec ? 8 : 0)]
      if (o.kind === 'idx') return [INDEX_PREFIX[o.name], dec ? 0x2b : 0x23]
      if (o.kind === 'ixmem') return [INDEX_PREFIX[o.reg], dec ? 0x35 : 0x34, disp(o.expr)]
      bad()
      break
    }
    case 'jp': {
      if (ops.length === 1) {
        if (ops[0].kind === 'r8' && ops[0].n === 6) return [0xe9]
        if (ops[0].kind === 'r16' && ops[0].name === 'hl') return [0xe9]
        if (ops[0].kind === 'ixmem' && ops[0].expr === '0') return [INDEX_PREFIX[ops[0].reg], 0xe9]
        if (ops[0].kind === 'imm') return [0xc3, ...n16(ops[0].expr)]
        bad()
      }
      need(2)
      if (ops[0].kind !== 'cond' || ops[1].kind !== 'imm') bad()
      return [0xc2 | (ops[0].n << 3), ...n16(ops[1].expr)]
    }
    case 'jr': {
      if (ops.length === 1) {
        if (ops[0].kind !== 'imm') bad()
        return [0x18, rel(ops[0].expr)]
      }
      need(2)
      if (ops[0].kind !== 'cond' || ops[0].n > 3 || ops[1].kind !== 'imm') {
        fail('JR only supports conditions NZ, Z, NC and C')
      }
      return [0x20 | (ops[0].n << 3), rel(ops[1].expr)]
    }
    case 'djnz':
      need(1)
      if (ops[0].kind !== 'imm') bad()
      return [0x10, rel(ops[0].expr)]
    case 'call': {
      if (ops.length === 1) {
        if (ops[0].kind !== 'imm') bad()
        return [0xcd, ...n16(ops[0].expr)]
      }
      need(2)
      if (ops[0].kind !== 'cond' || ops[1].kind !== 'imm') bad()
      return [0xc4 | (ops[0].n << 3), ...n16(ops[1].expr)]
    }
    case 'push':
    case 'pop': {
      need(1)
      const o = ops[0]
      if (o.kind === 'idx') return [INDEX_PREFIX[o.name], mn === 'push' ? 0xe5 : 0xe1]
      let code
      if (o.kind === 'af') code = 3
      else if (o.kind === 'r16' && o.name !== 'sp') code = o.n
      else bad()
      return [(mn === 'push' ? 0xc5 : 0xc1) | (code << 4)]
    }
    case 'rst': {
      need(1)
      if (ops[0].kind !== 'imm' && ops[0].kind !== 'mem') bad()
      const v = val(ops[0].expr ?? '')
      if (v === undefined && !ctx.final) return [0xc7]
      if (v === undefined || v < 0 || v > 0x38 || v % 8) fail('RST target must be 0, 8, 16 ... 56')
      return [0xc7 | v]
    }
    case 'im': {
      need(1)
      if (ops[0].kind !== 'imm' && ops[0].kind !== 'mem') bad()
      const v = val(ops[0].expr ?? '')
      if (v === undefined && !ctx.final) return [0xed, 0x46]
      if (v === 0) return [0xed, 0x46]
      if (v === 1) return [0xed, 0x56]
      if (v === 2) return [0xed, 0x5e]
      return fail('Supported forms: IM 0  IM 1  IM 2')
    }
    case 'out': {
      need(2)
      if (ops[0].kind === 'mem' && ops[1].kind === 'r8' && ops[1].n === 7) return [0xd3, n8(ops[0].expr)]
      if (ops[0].kind === 'portc' && ops[1].kind === 'r8' && ops[1].n !== 6) return [0xed, 0x41 | (ops[1].n << 3)]
      return bad()
    }
    case 'in': {
      need(2)
      if (ops[0].kind === 'r8' && ops[0].n === 7 && ops[1].kind === 'mem') return [0xdb, n8(ops[1].expr)]
      if (ops[0].kind === 'r8' && ops[0].n !== 6 && ops[1].kind === 'portc') return [0xed, 0x40 | (ops[0].n << 3)]
      return bad()
    }
    case 'ex': {
      need(2)
      if (ops[0].kind === 'r16' && ops[0].name === 'de' && ops[1].kind === 'r16' && ops[1].name === 'hl') return [0xeb]
      if (ops[0].kind === 'af' && ops[1].kind === 'afalt') return [0x08]
      if (ops[0].kind === 'ind' && ops[0].name === '(sp)') {
        if (ops[1].kind === 'r16' && ops[1].name === 'hl') return [0xe3]
        if (ops[1].kind === 'idx') return [INDEX_PREFIX[ops[1].name], 0xe3]
      }
      return fail("Supported forms: EX DE,HL  EX AF,AF'  EX (SP),HL  EX (SP),IX  EX (SP),IY")
    }
    default:
      return fail(`Cannot encode "${mn}"`)
  }
  return fail(`Cannot encode "${mn}"`)
}

function encodeLd(ops, { need, bad, n8, n16, disp, fail }) {
  need(2)
  const [d, s] = ops
  // the interrupt vector and refresh registers, only to and from A
  if (d.kind === 'special' || s.kind === 'special') {
    if (d.kind === 'special' && s.kind === 'r8' && s.n === 7) return [0xed, d.name === 'i' ? 0x47 : 0x4f]
    if (s.kind === 'special' && d.kind === 'r8' && d.n === 7) return [0xed, s.name === 'i' ? 0x57 : 0x5f]
    return bad()
  }
  // index registers
  if (d.kind === 'idx') {
    const pre = INDEX_PREFIX[d.name]
    if (s.kind === 'imm') return [pre, 0x21, ...n16(s.expr)]
    if (s.kind === 'mem') return [pre, 0x2a, ...n16(s.expr)]
    return bad()
  }
  if (s.kind === 'idx') {
    if (d.kind === 'mem') return [INDEX_PREFIX[s.name], 0x22, ...n16(d.expr)]
    if (d.kind === 'r16' && d.name === 'sp') return [INDEX_PREFIX[s.name], 0xf9]
    return bad()
  }
  if (s.kind === 'ixmem') {
    if (d.kind !== 'r8' || d.n === 6) return bad()
    return [INDEX_PREFIX[s.reg], 0x46 | (d.n << 3), disp(s.expr)]
  }
  if (d.kind === 'ixmem') {
    if (s.kind === 'r8' && s.n !== 6) return [INDEX_PREFIX[d.reg], 0x70 | s.n, disp(d.expr)]
    if (s.kind === 'imm') return [INDEX_PREFIX[d.reg], 0x36, disp(d.expr), n8(s.expr)]
    return bad()
  }
  // LD r,r'
  if (d.kind === 'r8' && s.kind === 'r8') {
    if (d.n === 6 && s.n === 6) fail('LD (HL),(HL) is not a valid instruction')
    return [0x40 | (d.n << 3) | s.n]
  }
  // LD r,n
  if (d.kind === 'r8' && s.kind === 'imm') return [0x06 | (d.n << 3), n8(s.expr)]
  // LD rr,nn
  if (d.kind === 'r16' && s.kind === 'imm') return [0x01 | (d.n << 4), ...n16(s.expr)]
  if (d.kind === 'r16' && d.name === 'sp' && s.kind === 'r16' && s.name === 'hl') return [0xf9]
  // accumulator indirect
  if (d.kind === 'r8' && d.n === 7 && s.kind === 'ind') {
    if (s.name === '(bc)') return [0x0a]
    if (s.name === '(de)') return [0x1a]
  }
  if (s.kind === 'r8' && s.n === 7 && d.kind === 'ind') {
    if (d.name === '(bc)') return [0x02]
    if (d.name === '(de)') return [0x12]
  }
  // direct memory
  if (d.kind === 'r8' && d.n === 7 && s.kind === 'mem') return [0x3a, ...n16(s.expr)]
  if (d.kind === 'mem' && s.kind === 'r8' && s.n === 7) return [0x32, ...n16(d.expr)]
  if (d.kind === 'r16' && d.name === 'hl' && s.kind === 'mem') return [0x2a, ...n16(s.expr)]
  if (d.kind === 'mem' && s.kind === 'r16' && s.name === 'hl') return [0x22, ...n16(d.expr)]
  if (d.kind === 'r16' && s.kind === 'mem') return [0xed, 0x4b | (d.n << 4), ...n16(s.expr)] // BC, DE, SP
  if (d.kind === 'mem' && s.kind === 'r16') return [0xed, 0x43 | (s.n << 4), ...n16(d.expr)]
  return bad()
}

// ---------- main entry ----------

// Assemble source text. Returns { segments: [{addr, bytes}], entry, symbols, size }.
export function assemble(source) {
  const lines = source.split(/\r?\n/)
  const parsed = []
  const symbols = new Map()
  let pc = DEFAULT_ORIGIN
  let entry = null
  let endExpr = null
  const pendingEqu = []

  const sizeOf = (ins) => {
    switch (ins.mnemonic) {
      case 'db': case 'defb': {
        let n = 0
        for (const o of ins.operands) n += isString(o) ? stringBytes(o, ins.lineNo).length : 1
        return n
      }
      case 'dw': case 'defw': return ins.operands.length * 2
      default: return null
    }
  }

  // Evaluate during pass 1, where the value is needed at once (ORG, DS). An EQU that
  // depends on a later definition is still unresolved here, so say that, not "unknown".
  const evalNow = (expr, here, lineNo) => {
    try {
      return evaluate(expr, symbols, here, lineNo)
    } catch (err) {
      const name = /^.*Unknown symbol "(.+)"$/.exec(err.message)?.[1]
      if (name && pendingEqu.some((e) => e.label === name)) {
        throw new AsmError(`"${name}" is an EQU that depends on a later definition, so it cannot be used here; define it after the symbols it uses`, lineNo)
      }
      throw err
    }
  }

  let defls = new Map() // DEFL values in force; replaced on each change, so every line keeps its own
  // Macros and IF are dealt with line by line during pass 1, so an IF can use any symbol defined above it
  const preprocessor = new Preprocessor({
    evaluate: (text, lineNo) => evalNow(text, pc, lineNo),
    stripComment,
    splitOperands,
    isMacroName: (name) => !MNEMONICS.has(name) && !PASMO_WORDS.has(name),
    isParameterName: (name) => !RESERVED_LABELS.has(name) && !PASMO_WORDS.has(name),
    error: (message, lineNo) => new AsmError(message, lineNo),
  })

  for (const { text: raw, lineNo } of preprocessor.lines(lines)) {
    const ins = parseLine(raw, lineNo)
    if (!ins) continue
    ins.defls = defls
    if (ins.mnemonic === 'defl') {
      if (!ins.label) throw new AsmError('DEFL needs a label', lineNo)
      if (symbols.has(ins.label) && !defls.has(ins.label)) throw new AsmError(`Label "${ins.label}" is defined twice`, lineNo)
      const v = evalNow(ins.operands[0] ?? '', pc, lineNo)
      symbols.set(ins.label, v)
      defls = new Map(defls).set(ins.label, v)
      continue
    }
    if (ins.label) {
      if (RESERVED_LABELS.has(ins.label)) {
        throw new AsmError(`"${ins.label.toUpperCase()}" is a register or condition name and cannot be used as a label`, lineNo)
      }
      if (PASMO_WORDS.has(ins.label)) {
        throw new AsmError(`"${ins.label.toUpperCase()}" is a word the assembler keeps for itself and cannot be used as a label`, lineNo)
      }
      if (symbols.has(ins.label) || pendingEqu.some((e) => e.label === ins.label)) {
        throw new AsmError(`Label "${ins.label}" is defined twice`, lineNo)
      }
    }
    if (ins.mnemonic === 'equ') {
      if (!ins.label) throw new AsmError('EQU needs a label', lineNo)
      // resolve now when possible so later ORG/DS/BIT can use it; else wait for forward references
      const known = evaluate(ins.operands[0] ?? '', symbols, pc, lineNo, true)
      if (known === undefined) pendingEqu.push({ label: ins.label, expr: ins.operands[0], lineNo })
      else symbols.set(ins.label, known)
      continue
    }
    if (ins.label) symbols.set(ins.label, pc)
    if (!ins.mnemonic) continue
    ins.pc = pc
    if (ins.mnemonic === 'org') {
      const v = evalNow(ins.operands[0] ?? '', pc, lineNo)
      if (!Number.isInteger(v) || v < 0 || v >= MAX_ADDRESS) throw new AsmError(`ORG address ${v} is outside memory (0-65535)`, lineNo)
      pc = v
      ins.pc = pc
      if (ins.label) symbols.set(ins.label, pc)
    } else if (ins.mnemonic === 'end') {
      endExpr = ins.operands[0] || null
      parsed.push(ins)
      continue
    } else if (['ds', 'defs'].includes(ins.mnemonic)) {
      const v = evalNow(ins.operands[0] ?? '', pc, lineNo)
      if (!Number.isInteger(v) || v < 0 || v > MAX_ADDRESS) throw new AsmError(`DS size ${v} is not between 0 and 65536`, lineNo)
      ins.count = v
      pc += v
    } else if (sizeOf(ins) !== null) {
      pc += sizeOf(ins)
    } else {
      // instruction: encode with unknown symbols to measure its size
      const bytes = encode(ins, { pc, final: false, eval: (e) => evaluate(e, symbols, pc, lineNo, true) })
      ins.size = bytes.length
      pc += bytes.length
    }
    if (pc > MAX_ADDRESS) throw new AsmError('Program runs past the end of memory (address 65535)', lineNo)
    parsed.push(ins)
  }

  // resolve EQUs (may reference labels defined later)
  let remaining = pendingEqu
  while (remaining.length) {
    const next = []
    for (const e of remaining) {
      const v = evaluate(e.expr, symbols, 0, e.lineNo, true)
      if (v === undefined) next.push(e)
      else symbols.set(e.label, v)
    }
    if (next.length === remaining.length) {
      throw new AsmError(`Cannot resolve "${next[0].label}"`, next[0].lineNo)
    }
    remaining = next
  }

  // pass 2: emit bytes
  const segments = []
  let current = null
  let firstByte = null
  const used = new Uint8Array(MAX_ADDRESS)
  const emit = (addr, bytes, lineNo) => {
    if (!bytes.length) return
    for (let i = 0; i < bytes.length; i++) {
      if (used[addr + i]) {
        throw new AsmError(`Bytes at address 0x${(addr + i).toString(16).toUpperCase()} overlap earlier code or data (check your ORG)`, lineNo)
      }
      used[addr + i] = 1
    }
    if (!current || current.addr + current.bytes.length !== addr) {
      current = { addr, bytes: [] }
      segments.push(current)
    }
    for (const b of bytes) current.bytes.push(b) // not push(...bytes): huge DS blocks overflow the argument limit in some engines
    if (firstByte === null) firstByte = addr
  }

  for (const ins of parsed) {
    const { mnemonic: mn, lineNo, pc: at } = ins
    const known = ins.defls.size ? new Map([...symbols, ...ins.defls]) : symbols
    const ev = (e) => evaluate(e, known, at, lineNo)
    if (mn === 'org' || mn === 'end') continue
    if (mn === 'db' || mn === 'defb') {
      const bytes = []
      for (const o of ins.operands) {
        if (isString(o)) bytes.push(...stringBytes(o, lineNo))
        else {
          const v = ev(o)
          if (v < -128 || v > 255) throw new AsmError(`Value ${v} does not fit in a byte`, lineNo)
          bytes.push(v & 0xff)
        }
      }
      emit(at, bytes, lineNo)
    } else if (mn === 'dw' || mn === 'defw') {
      const bytes = []
      for (const o of ins.operands) {
        const v = ev(o)
        if (v < -32768 || v > 65535) throw new AsmError(`Value ${v} does not fit in a word`, lineNo)
        bytes.push(v & 0xff, (v >> 8) & 0xff)
      }
      emit(at, bytes, lineNo)
    } else if (mn === 'ds' || mn === 'defs') {
      const fill = ins.operands[1] !== undefined ? ev(ins.operands[1]) & 0xff : 0
      emit(at, new Array(ins.count).fill(fill), lineNo)
    } else {
      const bytes = encode(ins, { pc: at, final: true, eval: ev })
      if (entry === null) entry = at // the program starts at its first instruction, not at leading data
      emit(at, bytes, lineNo)
    }
  }

  if (endExpr) entry = evaluate(endExpr, symbols, 0, 0) & 0xffff
  if (entry === null) entry = firstByte // data-only program: start at the first byte
  if (entry === null) throw new AsmError('Program is empty')
  const size = segments.reduce((n, s) => n + s.bytes.length, 0)
  return { segments, entry, symbols, size }
}

// A DB operand that is text. In single quotes it takes two or more characters: one character, including
// an escape such as '\n', is an ordinary value that can be used in a sum. So is "A" in "A"+128.
function isString(op) {
  const oneCharSum = /^"(?:\\.|[^"\\])"\s*[-+*/&|^<>]/.test(op)
  return (op.startsWith('"') && !oneCharSum) || (/^'(?:[^']|'')+'$/.test(op) && !/^'(?:\\.|[^'\\])'$/.test(op))
}

function stringBytes(op, lineNo) {
  // as in pasmo, a backslash means nothing inside single quotes, and '' is one quote
  if (op.startsWith("'")) return Array.from(op.slice(1, -1).replaceAll("''", "'"), (c) => c.charCodeAt(0))
  if (!/^"(?:[^"\\]|\\.)*"$/.test(op)) throw new AsmError(`Bad string ${op}`, lineNo)
  const out = []
  const body = op.slice(1, -1)
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '\\') { out.push(unescape(body.slice(i, i + 2)).charCodeAt(0)); i++ }
    else out.push(body.charCodeAt(i))
  }
  return out
}
