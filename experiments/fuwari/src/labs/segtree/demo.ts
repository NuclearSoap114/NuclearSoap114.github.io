import './demo.css'
import { stepKeys } from '../step-keys'

type Peak = { value: number; count: number }
type Segment = Peak & { l: number; r: number }
type Phase = 'before' | 'change' | 'after'
const original = [8, 4, 7, 1, 9, 3, 6, 9]
const span = (p: Segment) => '[' + p.l + ', ' + p.r + ']'
const result = (p: Peak) => p.value + ' 出现 ' + p.count + ' 次'

function combine(a: Peak, b: Peak): Peak {
  if (a.value === b.value) return { value: a.value, count: a.count + b.count }
  return a.value > b.value ? a : b
}

function build() {
  const tree: Segment[] = []
  function visit(p: number, l: number, r: number): Segment {
    if (l === r) return tree[p] = { l, r, value: original[l - 1]!, count: 1 }
    const m = (l + r) >> 1
    const { value, count } = combine(visit(p * 2, l, m), visit(p * 2 + 1, m + 1, r))
    return tree[p] = { l, r, value, count }
  }
  visit(1, 1, original.length)
  return tree
}

// 一个结点被整个收下后停止下探。按从左到右的顺序合并这些不交段。
function cover(tree: Segment[], l: number, r: number) {
  const parts: number[] = []
  function visit(p: number) {
    const node = tree[p]!
    if (l <= node.l && node.r <= r) {
      parts.push(p)
      return
    }
    const middle = (node.l + node.r) >> 1
    if (l <= middle) visit(p * 2)
    if (r > middle) visit(p * 2 + 1)
  }
  visit(1)
  return parts
}

type Frame = {
  phase: Phase
  tree: Segment[]
  focus: number
  taken: number[]
  waiting: number[]
  title: string
  reason: string
}

function trace(l: number, r: number): Frame[] {
  const tree = build()
  const parts = cover(tree, l, r)
  const frames: Frame[] = []
  const range = '[' + l + ', ' + r + ']'
  function query(phase: 'before' | 'after') {
    const why = parts.length === 1
      ? '刚好有一段盖住全部 ' + (r - l + 1) + ' 项，直接读它。'
      : '虚线框里的 ' + parts.length + ' 段刚好拼成 ' + range + '，每一项只算一次。'
    frames.push({ phase, tree: tree.slice(), focus: 0, taken: [], waiting: parts.slice(),
      title: (phase === 'after' ? '再查 ' : '先查 ') + range, reason: why })
    let best: Peak | undefined
    parts.forEach((p, index) => {
      const node = tree[p]!
      let reason = '先记下这段的最大值和次数。'
      if (best) {
        if (node.value === best.value) {
          reason = '两边最大值都是 ' + node.value + '，次数相加，' +
            best.count + ' + ' + node.count + ' = ' + (best.count + node.count) + '。'
        } else if (node.value > best.value) {
          reason = node.value + ' 比 ' + best.value + ' 大，前面记的次数也要换掉。'
        } else {
          reason = node.value + ' 比 ' + best.value + ' 小，保留前面的结果。'
        }
      } else if (parts.length === 1) {
        reason = node.l === node.r ? '只查一个位置，读这一片叶子就够了。' :
          '整段都在范围内，读完这个结点就停，不再看孩子。'
      }
      best = best ? combine(best, node) : node
      const prefix = index + 1 === parts.length ? '答案 ' : '暂得 '
      frames.push({ phase, tree: tree.slice(), focus: p, taken: parts.slice(0, index),
        waiting: parts.slice(index + 1), title: '收下 ' + span(node) + '　' + prefix + result(best), reason })
    })
  }
  query('before')

  // 使用同一棵树逐个覆盖，旧快照中的对象保持不变。
  const route = [1]
  while (tree[route[0]!]!.l !== tree[route[0]!]!.r) {
    const p = route[0]!, node = tree[p]!
    route.unshift(2 * p + (3 > (node.l + node.r) / 2 ? 1 : 0))
  }
  route.forEach((p, index) => {
    const prior = tree[p]!
    const a = tree[2 * p], b = tree[2 * p + 1]
    const peak = a && b ? combine(a, b) : { value: 9, count: 1 }
    tree[p] = { l: prior.l, r: prior.r, value: peak.value, count: peak.count }
    const reason = !a || !b ? '先把第 3 项从 7 改成 9。上面划掉的旧统计还得重算。'
      : a.value === b.value ? '两个孩子都报 ' + a.value + '，次数相加，' +
        a.count + ' + ' + b.count + ' = ' + peak.count + '。其余结点没变。'
      : '两个孩子分别报 ' + a.value + ' 和 ' + b.value + '，只取 ' + peak.value + ' 和它的次数。'
    frames.push({ phase: 'change', tree: tree.slice(), focus: p, taken: route.slice(0, index),
      waiting: route.slice(index + 1), title: '重算 ' + span(prior) + '　' + result(peak), reason })
  })
  query('after')
  return frames
}

export function mount(host: HTMLElement): () => void {
  const doc = host.ownerDocument
  const controller = new AbortController()
  const options = { signal: controller.signal }
  function box(cls: string, text = '') {
    const node = doc.createElement('div')
    node.className = 'sg-' + cls
    node.textContent = text
    return node
  }
  function button(text: string, action: () => void) {
    const node = doc.createElement('button')
    node.textContent = text
    node.type = 'button'
    node.addEventListener('click', action, options)
    return node
  }
  function select(label: string, value: number) {
    const node = doc.createElement('select')
    node.setAttribute('aria-label', label)
    original.forEach((_, i) => {
      const option = doc.createElement('option')
      option.value = option.textContent = String(i + 1)
      node.append(option)
    })
    node.value = String(value)
    return node
  }
  const root = box('root')
  const inputs = box('inputs')
  const range = box('range')
  const left = select('查询左端点', 2)
  const right = select('查询右端点', 7)
  const whole = button('整段', () => changeRange(1, 8))
  left.addEventListener('change', () => changeRange(+left.value, Math.max(+left.value, +right.value)), options)
  right.addEventListener('change', () => changeRange(Math.min(+left.value, +right.value), +right.value), options)
  range.append('查第', left, '至', right, '项', whole)
  const phases = box('phases')
  const names = { before: '先查', change: '第 3 项改成 9', after: '再查' }
  const jumps = (Object.keys(names) as Phase[]).map(phase => {
    const node = button(names[phase], () => go(frames.findIndex(f => f.phase === phase)))
    phases.append(node)
    return { node, phase }
  })
  inputs.append(range, phases)
  const ruler = box('ruler')
  const guide = box('guide', '段内写「最大值 · 次数」，底部是下标。')
  const track = box('track')
  const tree = box('tree')
  const rows: HTMLElement[] = []
  for (let depth = 0; depth < 4; depth++) {
    const row = box('level')
    tree.append(row)
    rows.push(row)
  }
  const indices = original.map((_, index) => {
    const node = box('index', String(index + 1))
    ruler.append(node)
    return node
  })
  const note = box('note')
  note.setAttribute('role', 'status')
  note.setAttribute('aria-atomic', 'true')
  const title = box('title')
  const reason = box('reason')
  note.append(title, reason)
  const controls = box('controls')
  const reset = button('重来', () => {
    left.value = '2'
    right.value = '7'
    frames = trace(2, 7)
    go(0)
  })
  const progress = box('progress')
  const back = button('上一步', () => go(step - 1))
  const next = button('下一步', () => go(step + 1))
  controls.append(reset, progress, back, next)
  stepKeys(controls, () => step, () => frames.length, go, options)
  root.append(inputs, guide, tree, ruler, track, note, controls)
  host.append(root)

  let frames = trace(2, 7)
  let step = frames.findIndex(f => f.phase === 'change') - 1
  function changeRange(l: number, r: number) {
    left.value = String(l)
    right.value = String(r)
    const previous = frames[step]!
    frames = trace(l, r)
    // 改完数组后默认看新答案，原数组阶段则直接比较旧答案。
    go(previous.phase === 'before' ? frames.findIndex(f => f.phase === 'change') - 1 : frames.length - 1)
  }
  function go(target: number) {
    const frame = frames[target]
    if (!frame) return
    step = target
    const editing = frame.phase === 'change'
    jumps.forEach(({ node, phase }) => node.setAttribute('aria-pressed', String(frame.phase === phase)))
    for (const row of rows) row.replaceChildren()
    frame.tree.forEach((segment, p) => {
      const leaf = segment.l === segment.r
      const text = String(segment.value) + (leaf ? '' : ' · ' + segment.count)
      const node = box('segment', text)
      const state = frame.focus === p ? 'focus' : frame.taken.includes(p) ? 'done' :
        frame.waiting.includes(p) ? (editing ? 'stale' : 'waiting') : 'idle'
      node.dataset.state = state
      const role = { focus: editing ? '刚重算' : '刚收下', done: editing ? '已重算' : '已收下',
        waiting: '待查询', stale: '待重算，旧值', idle: '' }[state]
      node.style.gridColumn = segment.l + ' / span ' + (segment.r - segment.l + 1)
      node.setAttribute('role', 'img')
      node.setAttribute('aria-label', span(segment) + ' ' + role + ' ' + result(segment))
      rows[Math.floor(Math.log2(p))]!.append(node)
    })
    indices.forEach((node, index) => {
      node.classList.toggle('sg-active', editing ? index === 2 :
        index + 1 >= +left.value && index + 1 <= +right.value)
    })
    const order = [...frame.taken, ...(frame.focus ? [frame.focus] : []), ...frame.waiting]
    track.replaceChildren()
    order.forEach((p, i) => {
      if (i) track.append('→')
      const part = box('part', span(frame.tree[p]!).replace(' ', ''))
      part.dataset.state = frame.focus === p ? 'focus' : frame.taken.includes(p) ? 'done' : 'waiting'
      track.append(part)
    })
    title.textContent = frame.title
    reason.textContent = frame.reason
    progress.textContent = step + ' / ' + (frames.length - 1)
    reset.setAttribute('aria-disabled', String(!step && left.value === '2' && right.value === '7'))
    back.setAttribute('aria-disabled', String(!step))
    next.setAttribute('aria-disabled', String(step === frames.length - 1))
  }
  go(step)
  return () => { controller.abort(); root.remove() }
}
