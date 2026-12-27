import './demo.css'

// 每个二进制位对应一个槽。sources 的第 j 位表示用过第 j 个原数。
const presets = [[3, 5, 6], [3, 5, 4], [0, 3, 3, 2]]
const bits = [2, 1, 0]
type Vector = { value: number; sources: number }
type Slots = (Vector | undefined)[]
type Frame = {
  action: 'start' | 'write' | 'xor' | 'zero'
  index: number
  bit: number
  before: number
  x: number
  terms: number[]
  slots: Slots
}

function highest(value: number): number {
  return 31 - Math.clz32(value) // 零返回 -1，没有最高位
}

function combine(a: Vector, b: Vector): Vector {
  return { value: a.value ^ b.value, sources: a.sources ^ b.sources }
}

function trace(input: number[]): Frame[] {
  const slots: Slots = Array(bits.length).fill(undefined)
  const frames: Frame[] = []
  input.forEach((value, index) => {
    let current = { value, sources: 1 << index }
    const terms = [value]
    function record(action: Frame['action'], before: number) {
      frames.push({ action, index, bit: highest(before), before, x: current.value,
        terms: terms.slice(), slots: slots.slice() })
    }

    if (index === 0) record('start', value)
    if (value === 0) record('zero', value)
    while (current.value !== 0) {
      const before = current.value
      const bit = highest(before)
      const vector = slots[bit]
      if (!vector) {
        slots[bit] = current
        record('write', before)
        break
      }
      current = combine(current, vector)
      terms.push(vector.value)
      record('xor', before)
    }
  })
  return frames
}

function maximum(slots: Slots): Vector {
  let best = { value: 0, sources: 0 }
  for (const bit of bits) {
    const vector = slots[bit]
    if (vector && (best.value ^ vector.value) > best.value) {
      best = combine(best, vector)
    }
  }
  return best
}

function selection(input: number[], sources: number): string {
  return input.filter((_, i) => (sources & (1 << i)) !== 0).join(' ⊕ ')
}

function showBest(input: number[], best: Vector): string {
  if (best.sources === 0) return '不选，得 0'
  const chosen = selection(input, best.sources)
  return chosen === String(best.value) ? '只选 ' + chosen : chosen + ' = ' + best.value
}

function explain(frame: Frame, input: number[]): [string, string] {
  const { action, x, bit, terms, index, slots } = frame
  const original = input[index]!
  if (action === 'start') {
    return ['从空表开始', x ? '位号从右往左数，从 0 开始。先找最左边的 1。' : '0 的三位全是 0，没有可以对齐的 1。']
  }
  if (action === 'zero') return ['0 = 000₂', '空集就能得到 0，跳过这个数。']
  const formula = terms.join(' ⊕ ') + ' = ' + x
  if (action === 'write') {
    // 新写入最低位时，先求其余槽的最大值，再判断这一位是否要选。
    if (bit === 0 && terms.length > 1) {
      const higher = slots.slice()
      higher[0] = undefined
      const prior = maximum(higher)
      const candidate = prior.value ^ x
      if (candidate < prior.value) {
        return [formula, prior.value + ' ⊕ ' + x + ' = ' + candidate + '，反而变小。最大值仍是 ' + prior.value + '。']
      }
      const shared = prior.sources & slots[0]!.sources
      if (shared) {
        const expanded = selection(input, prior.sources) + ' ⊕ (' + terms.join(' ⊕ ') + ')'
        const result = selection(input, prior.sources ^ slots[0]!.sources)
        return [formula, expanded.replace(/ /g, '\u00a0') + ' 里的两个 ' +
          selection(input, shared) + ' 抵消，剩下 ' + result + '。']
      }
    }
    if (terms.length > 1) return [formula, '把剩下的 ' + x + ' 存入 basis[' + bit + ']。']
    return [original + ' = ' + x.toString(2).padStart(3, '0') + '₂',
      '最高位是第 ' + bit + ' 位。basis[' + bit + '] 为空，直接存入 ' + x + '。']
  }
  if (x === 0) {
    const used = terms.slice(1).reverse()
    if (used.length === 1) return [formula, '两个 ' + original + ' 异或得 0，重复的数不用再存。']
    return [formula, '第 ' + bit + ' 位也消掉了。' + original + ' = ' + used.join(' ⊕ ') + '，不用再存。']
  }
  const next = highest(x)
  const follow = slots[next] ? '再用' : '下一步把 ' + x + ' 写入'
  return [formula, '第 ' + bit + ' 位的两个 1 抵消。最高位降到第 ' + next +
    ' 位，' + follow + ' basis[' + next + ']。']
}

export function mount(host: HTMLElement): () => void {
  const doc = host.ownerDocument
  function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
    const node = doc.createElement(tag)
    if (cls) node.className = 'basis-' + cls
    if (text) node.textContent = text
    return node
  }
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  function button(label: string, action: () => void) {
    const node = el('button', '', label)
    node.type = 'button'
    node.addEventListener('click', action, options)
    return node
  }

  let example = 0
  let input = presets[example]!
  let frames = trace(input)
  // 正文讲到 6 时直接展示第一次消元，仍可退回空表。
  let step = frames.findIndex(f => f.action === 'xor')
  const root = el('div', 'root')
  const choices = el('div', 'choices')
  choices.setAttribute('role', 'group')
  choices.setAttribute('aria-label', '选择插入顺序')
  choices.append(el('span', 'label', '插入顺序'))
  const switches = presets.map((numbers, i) => {
    const control = button(numbers.join('→'), () => {
      if (example === i) return
      // 前两个例子只有最后一个数不同，可以在同一进度对照。
      const compare = example < 2 && i < 2
      example = i
      input = numbers
      frames = trace(input)
      step = compare ? Math.min(step, frames.length - 1) : 0
      render()
    })
    control.setAttribute('aria-label', numbers.join(' → '))
    choices.append(control)
    return control
  })

  const diagrams = el('div', 'diagrams')
  const note = el('div', 'note')
  const formula = el('span', 'formula')
  const reason = el('span', 'reason')
  note.append(formula, reason)
  const result = el('div', 'result')
  const combo = el('span', 'combo')
  const rank = el('span', 'rank')
  result.append(el('span', '', '已存的最大异或'), combo, rank)
  const controls = el('div', 'controls')
  const progress = el('span', 'progress')
  const restart = button('重来', () => go(0))
  const back = button('上一步', () => go(step - 1))
  const forward = button('下一步', () => go(step + 1))
  controls.append(restart, progress, back, forward)
  controls.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    go(step + (e.key === 'ArrowLeft' ? -1 : 1))
  }, options)
  const status = el('div', 'status')
  status.setAttribute('role', 'status')
  status.setAttribute('aria-atomic', 'true')
  root.append(choices, diagrams, note, result, controls, status)
  host.append(root)

  function go(target: number) {
    if (target < 0 || target >= frames.length || target === step) return
    step = target
    render()
  }

  function grid(title: string, label: string) {
    const table = el('table')
    table.setAttribute('aria-label', label)
    const header = table.createTHead().insertRow()
    for (const name of [title, ...bits.map(i => '第' + i + '位'), '值']) {
      const th = el('th', '', name)
      th.scope = 'col'
      header.append(th)
    }
    return table.createTBody()
  }

  function row(body: HTMLTableSectionElement, label: string) {
    const tr = body.insertRow()
    const th = el('th', '', label)
    th.scope = 'row'
    tr.append(th)
    return tr
  }

  function numberRow(body: HTMLTableSectionElement, label: string, value?: number, mark = -1) {
    const tr = row(body, label)
    for (const bit of bits) {
      const cell = tr.insertCell()
      cell.textContent = value === undefined ? '·' : String((value >> bit) & 1)
      if (mark === bit) cell.className = 'basis-bit'
    }
    tr.insertCell().textContent = value === undefined ? '空' : String(value)
    if (value === undefined) tr.className = 'basis-empty'
    return tr
  }

  function detail(body: HTMLTableSectionElement, label: string, text: string) {
    const cell = row(body, label).insertCell()
    cell.colSpan = 4
    cell.className = 'basis-detail'
    cell.textContent = text
  }

  function render() {
    const f = frames[step]!
    const { action, bit, slots, x, index, before } = f
    const title = '插入 ' + input[index]
    const left = grid(title, title + ' 的消元过程')
    const right = grid('基向量', '按最高位存放的基向量')
    const slot = 'basis[' + bit + ']'
    const xor = action === 'xor'
    if (xor) {
      numberRow(left, f.terms.length === 2 ? '原数 x' : '上一步 x', before, bit)
      numberRow(left, '⊕ ' + slot, slots[bit]!.value, bit)
      numberRow(left, '当前 x', x, bit).className = 'basis-total'
    } else {
      numberRow(left, '当前 x', x, bit)
      detail(left, '最高位', bit < 0 ? '无' : '第 ' + bit + ' 位')
      detail(left, action === 'start' ? '下一步' : '操作',
        bit < 0 ? '跳过 0' : (action === 'start' ? '查找 ' : '写入 ') + slot)
    }
    for (const i of bits) {
      const tr = numberRow(right, 'basis[' + i + ']', slots[i]?.value)
      if (bit === i && action !== 'start') tr.className = 'basis-slot'
    }
    diagrams.classList.toggle('basis-xor', xor)
    diagrams.replaceChildren(left.parentElement!, right.parentElement!)
    const [math, message] = explain(f, input)
    formula.textContent = math
    reason.textContent = message
    const best = maximum(slots)
    combo.textContent = showBest(input, best)
    rank.textContent = '秩 ' + slots.filter(Boolean).length
    progress.textContent = step + ' / ' + (frames.length - 1)
    switches.forEach((node, i) => node.setAttribute('aria-pressed', String(i === example)))
    restart.setAttribute('aria-disabled', String(!step))
    back.setAttribute('aria-disabled', String(!step))
    forward.setAttribute('aria-disabled', String(step === frames.length - 1))
    const operation = xor ? '用 ' + slot + ' 中的 ' + slots[bit]!.value + ' 消元。' :
      action === 'write' ? '把 ' + x + ' 写入 ' + slot + '。' : ''
    const state = step ? '第 ' + step + ' 步，' : '准备'
    status.textContent = state + title + '。' + operation + math + '。' + message +
      ' 已存的最大异或，' + combo.textContent + '，' + rank.textContent + '。'
  }
  render()
  return () => {
    listeners.abort()
    root.remove()
  }
}
