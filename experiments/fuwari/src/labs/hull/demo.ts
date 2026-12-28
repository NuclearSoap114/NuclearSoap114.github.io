import './demo.css'
import { stepKeys } from '../step-keys'

type Point = [number, number]
type Triple = [Point, Point, Point]
const sample: Point[] = [[0, 0], [1, 1], [2, 0], [2, 2], [0, 2], [1, 0], [0, 0]]
const presets: Point[][] = [
  sample,
  sample.map((p, i): Point => i === 5 ? [1, -1] : p),
  [[2, 4], [2, 1], [2, 3], [2, 1]],
]
const name = ([x, y]: Point) => '(' + x + ',' + y + ')'
const sequence = (ps: Point[]) => ps.map(name).join(' → ')
function cross([a, b, c]: Triple) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

type Frame = {
  phase: 'lower' | 'upper' | 'end'
  action: 'sort' | 'push' | 'pop' | 'join'
  lower: Point[]
  upper: Point[]
  triple?: Triple
  title: string
  reason: string
  result?: Point[]
  wrong?: boolean
  extra?: Point
}

function trace(input: Point[], strict: boolean) {
  const points = [...new Map(input.map(p => [name(p), p])).values()]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const frames: Frame[] = []
  const lower: Point[] = [], upper: Point[] = []
  const duplicate = input.find((p, i) => input.slice(0, i).some(q => name(q) === name(p)))
  frames.push({ phase: 'lower', action: 'sort', lower: [], upper: [],
    title: '先排序，再去重', reason: (duplicate ? name(duplicate) + ' 重复了，只留一枚。' : '') +
      '先按横坐标排，同列从低到高排。' })
  function scan(phase: 'lower' | 'upper', order: Point[], path: Point[]) {
    function record(action: 'pop' | 'push', title: string, reason: string, triple?: Triple) {
      frames.push({ phase, action, lower: lower.slice(), upper: upper.slice(), triple, title, reason })
    }
    for (const c of order) {
      let triple: Triple | undefined
      while (path.length >= 2) {
        const a = path[path.length - 2]!, b = path[path.length - 1]!
        triple = [a, b, c]
        const value = cross(triple)
        if (value > 0 || (!strict && value === 0)) break
        path.pop()
        const next = path.length >= 2 ? '新点 C 先别动，换一对末尾点再算。' :
          '链上只剩一个点，下一步就能接上 C。'
        record('pop', (value < 0 ? '右转' : '共线') + '，删掉 B ' + name(b),
          (value === 0 ? 'B 夹在 A 和 C 之间。' : '沿 A 到 B 走，C 落在右手边。') + next, triple)
        triple = undefined
      }
      path.push(c)
      if (triple) {
        if (cross(triple) === 0) {
          record('push', '共线，仍接上 C ' + name(c), '只删右转，B 就留下了。它在边上，却没有拐弯。', triple)
        } else {
          record('push', '左转，接上 C ' + name(c), '沿 A 到 B 走，C 在左手边。保留 B，把 C 放到链尾。', triple)
        }
      } else {
        const reason = path.length === 1 ? (phase === 'lower' ? '从最左列的最低点出发，先走下链。' :
          '从另一头倒着走上链。下链删过的点也有机会回来。') : '刚才不足两个点，不用判方向，直接连上。'
        record('push', '放入 ' + name(c), reason)
      }
    }
  }
  scan('lower', points, lower)
  if (points.length > 1) scan('upper', points.slice().reverse(), upper)
  const result = points.length === 1 ? lower : [...lower.slice(0, -1), ...upper.slice(0, -1)]
  const interior = result.find((p, i) => result.length > 2 &&
    cross([result[(i + result.length - 1) % result.length]!, p, result[(i + 1) % result.length]!]) === 0)
  const repeated = result.find((p, i) => result.indexOf(p) !== i)
  const wrong = Boolean(interior || repeated)
  let reason = '上下链各去掉最后一个点，从最小点出发，逆时针走一圈。'
  if (repeated) reason = name(repeated) + ' 在上下链里各留了一次。把共线中点也删掉试试。'
  else if (interior) reason = name(interior) + ' 在边上却没拐弯。只要顶点时，共线中点也得删。'
  else if (result.length === 2) reason = '所有点在一条直线上，两条链拼起来只留两个端点。'
  else if (result.length === 1) reason = '去重后只有一个点，直接保留。'
  frames.push({ phase: 'end', action: 'join', lower, upper, result, wrong, extra: repeated || interior,
    title: wrong ? '多留了点，输出有误' : '拼好后有 ' + result.length + ' 个顶点', reason })
  return { points, frames }
}

// 坐标等比例，纵轴向上。虚线画出刚被否决的拐弯，实线保留栈里的路径。
function plot(points: Point[], frame: Frame) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const unit = 186 / Math.max(x1 - x0, y1 - y0, 1)
  const X = (x: number) => 146 + (x - (x0 + x1) / 2) * unit
  const Y = (y: number) => 119 - (y - (y0 + y1) / 2) * unit
  const xy = ([x, y]: Point) => X(x) + ',' + Y(y)
  const { phase, lower, upper, action, triple, result } = frame
  const active = result || (phase === 'lower' ? lower : upper)
  const ink: string[] = []
  for (let i = x0 - Number(x0 === x1); i <= x1 + Number(x0 === x1); i++) {
    ink.push(`<path d="M${X(i)} 12V228"/><text x="${X(i)}" y="249">${i}</text>`)
  }
  for (let i = y0; i <= y1; i++) {
    ink.push(`<path d="M36 ${Y(i)}H262"/><text x="19" y="${Y(i) + 5}">${i}</text>`)
  }
  function line(path: Point[], cls: string) {
    if (path.length < 2) return ''
    return `<polyline class="hl-${cls}" points="${path.map(xy).join(' ')}"/>`
  }
  function arrow(a: Point, b: Point, cls: string) {
    // 长边中点常有一枚共线的图钉，把方向标记放在空隙里。
    const middle = points.some(p => 2 * p[0] === a[0] + b[0] && 2 * p[1] === a[1] + b[1])
    const t = middle ? 0.72 : 0.5
    const x = X(a[0] + t * (b[0] - a[0])), y = Y(a[1] + t * (b[1] - a[1]))
    const angle = Math.atan2(Y(b[1]) - Y(a[1]), X(b[0]) - X(a[0])) * 180 / Math.PI
    return `<path class="hl-${cls}" transform="translate(${x} ${y}) rotate(${angle})" d="M-4 -4L3 0 -4 4"/>`
  }
  const path = result && result.length > 2 && !frame.wrong ? [...result, result[0]!] : active
  const pop = action === 'pop'
  const pins = points.map(p => {
    const i = triple?.indexOf(p) ?? -1
    const hot = pop && i === 1
    const focus = p === frame.extra || i === 2 || (!triple && !result && active[active.length - 1] === p)
    const cls = hot || focus ? 'hl-hot' : active.includes(p) ? 'hl-ink' : ''
    const marker = hot ? '<path class="hl-cross" d="M-5 -5L5 5M-5 5L5 -5"/>' :
      `<circle r="${active.includes(p) ? 5 : 4}"/>`
    const letter = i < 0 ? '' : `<text x="13" y="-10">${'ABC'[i]}</text>`
    return `<g transform="translate(${xy(p)})" class="${cls}">${focus ? '<circle class="hl-ring" r="9"/>' : ''}${marker}${letter}</g>`
  })
  const background = phase === 'upper' ? line(lower, 'saved') : ''
  const triangle = triple ? `<polygon class="hl-area" points="${triple.map(xy).join(' ')}"/>` : ''
  const failed = pop && triple ? line(triple, 'dropped') +
    arrow(triple[0], triple[1], 'dropped') + arrow(triple[1], triple[2], 'dropped') : ''
  const arrows = frame.wrong ? '' : path.slice(1).map((p, i) => arrow(path[i]!, p, 'path')).join('')
  return `<svg viewBox="0 0 280 257" text-anchor="middle" aria-hidden="true">
    <g class="hl-grid">${ink.join('')}</g>${background}${triangle}${line(path, 'path')}${arrows}${failed}
    <g class="hl-pins">${pins.join('')}</g></svg>`
}

export function mount(host: HTMLElement): () => void {
  const doc = host.ownerDocument
  const controller = new AbortController()
  const options = { signal: controller.signal }
  function box(cls: string, text = '') {
    const node = doc.createElement('div')
    node.className = 'hl-' + cls
    node.textContent = text
    return node
  }
  function button(label: string, action: () => void) {
    const node = doc.createElement('button')
    node.type = 'button'
    node.textContent = label
    node.addEventListener('click', action, options)
    return node
  }
  const root = box('root')
  const switches = box('switches')
  const choices = box('choices')
  const presetButtons = ['正文七枚', '下移一枚', '竖直共线'].map((label, i) => {
    const control = button(label, () => {
      if (i === example) return
      const end = step === data.frames.length - 1
      example = i
      data = trace(presets[i]!, check.checked)
      go(end ? data.frames.length - 1 : 0)
    })
    choices.append(control)
    return control
  })
  const rule = doc.createElement('label')
  const check = doc.createElement('input')
  check.type = 'checkbox'
  check.checked = true
  check.addEventListener('change', () => {
    const old = data.frames[step]!
    data = trace(presets[example]!, check.checked)
    if (old.phase === 'end') return go(data.frames.length - 1)
    const same = data.frames.findIndex(f => f.phase === old.phase && f.triple && old.triple &&
      sequence(old.triple) === sequence(f.triple))
    go(same >= 0 ? same : Math.min(step, data.frames.length - 1))
  }, options)
  rule.append(check, '也删共线中点')
  switches.append(choices, rule)
  const board = box('board')
  const graph = box('graph')
  graph.setAttribute('role', 'img')
  const calculation = box('calc')
  const head = box('head')
  const coords = box('coords')
  const vectors = box('vectors')
  const formula = box('formula')
  const stack = box('stack')
  calculation.append(head, coords, vectors, formula, stack)
  board.append(graph, calculation)
  const phases = box('phases')
  const steps = (['lower', 'upper', 'end'] as const).map((phase, i) => {
    const node = button(['走下链', '走上链', '拼起来'][i]!, () => go(data.frames.findIndex(f => f.phase === phase)))
    phases.append(node)
    return { node, phase }
  })
  const note = box('note')
  note.setAttribute('role', 'status')
  note.setAttribute('aria-atomic', 'true')
  const title = box('title')
  const reason = box('reason')
  note.append(title, reason)
  const controls = box('controls')
  const reset = button('重来', () => go(0))
  const back = button('上一步', () => go(step - 1))
  const next = button('下一步', () => go(step + 1))
  const progress = box('progress')
  controls.append(reset, progress, back, next)
  stepKeys(controls, () => step, () => data.frames.length, go, options)
  root.append(switches, phases, board, note, controls)
  host.append(root)
  let example = 0
  let data = trace(presets[0]!, true)
  let step = data.frames.findIndex(f => f.action === 'pop' && f.triple?.[2][0] === 2)

  function go(target: number) {
    const f = data.frames[target]
    if (!f) return
    step = target
    const { points, frames } = data
    const { triple, lower, upper, phase, result, action } = f
    graph.innerHTML = plot(points, f)
    graph.setAttribute('aria-label', '图钉坐标 ' + sequence(points) + '。下链 ' +
      (sequence(lower) || '空') + '，上链 ' + (sequence(upper) || '空'))
    presetButtons.forEach((node, i) => node.setAttribute('aria-pressed', String(i === example)))
    steps.forEach(({ node, phase: id }) => node.setAttribute('aria-pressed', String(id === phase)))
    const active = phase === 'lower' ? lower : upper
    const direction = phase === 'lower' ? '下链' : '上链'
    head.textContent = result ? '下链和上链' : triple ? '刚才的末两点 A、B 和新点 C' : '去重后的顺序'
    coords.replaceChildren()
    if (result) {
      coords.append(box('walk', sequence(lower)), box('walk', sequence(upper)))
    } else if (triple) {
      triple.forEach((p, i) => coords.append(box('letter', 'ABC'[i] + ' ' + name(p))))
    } else {
      coords.textContent = sequence(phase === 'lower' ? points : points.slice().reverse())
    }
    if (triple) {
      const [a, b, c] = triple
      vectors.textContent = 'AB = ' + name([b[0] - a[0], b[1] - a[1]]) + '　AC = ' + name([c[0] - a[0], c[1] - a[1]])
      const factor = (n: number) => n < 0 ? '(' + n + ')' : String(n)
      const first = factor(b[0] - a[0]) + ' × ' + factor(c[1] - a[1])
      const second = factor(b[1] - a[1]) + ' × ' + factor(c[0] - a[0])
      formula.textContent = '叉积　' + first + ' − ' + second + ' = ' + cross(triple)
    } else {
      vectors.textContent = ''
      formula.textContent = result ? (f.wrong ? '错误输出' : '输出顶点') :
        action === 'sort' && example === 1 ? '把 (1,0) 移到 (1,-1)' : direction + ' · ' + active.length + ' 个点'
    }
    const path = result || active
    stack.textContent = (triple ? direction + '　' : '') + (sequence(path) || '还没放入点')
    title.textContent = f.title
    reason.textContent = f.reason
    note.classList.toggle('hl-alert', Boolean(f.wrong || action === 'pop'))
    progress.textContent = step + ' / ' + (frames.length - 1)
    reset.setAttribute('aria-disabled', String(!step))
    back.setAttribute('aria-disabled', String(!step))
    next.setAttribute('aria-disabled', String(step === frames.length - 1))
  }
  go(step)
  return () => { controller.abort(); root.remove() }
}
