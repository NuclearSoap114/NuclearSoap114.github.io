import './demo.css'
import { stepKeys } from '../step-keys'

type Bridge = [number, number]
const islands = [1, 2, 3, 4, 5]
const sample: Bridge[] = [[1, 2], [3, 4], [2, 3], [1, 4]]
const label = ([a, b]: Bridge) => a + '–' + b

function start() {
  return {
    parent: [0, ...islands], missing: 10, bridge: null as Bridge | null,
    left: [] as number[], right: [] as number[], paths: [] as number[][],
    changed: [] as number[], joined: [] as number[], connected: [] as number[],
  }
}
type State = ReturnType<typeof start>

// 只有查桥的两个端点时才压缩。画图、统计岛对都不能偷偷改变父亲。
function path(parent: number[], a: number) {
  const route = [a]
  while (parent[a] !== a) route.push(a = parent[a]!)
  return route
}

function build(before: State, bridge: Bridge): State {
  const parent = before.parent.slice()
  function find(v: number) {
    const route = path(parent, v)
    const root = route[route.length - 1]!
    for (const i of route) parent[i] = root
    return { route, root }
  }
  const a = find(bridge[0])
  const b = find(bridge[1])
  function members(root: number) {
    return islands.filter(i => path(parent, i).includes(root))
  }
  const left = members(a.root)
  const right = members(b.root)
  let missing = before.missing
  if (a.root !== b.root) {
    missing -= left.length * right.length
    if (left.length < right.length) parent[a.root] = b.root
    else parent[b.root] = a.root
  }
  const connected: number[] = []
  for (const i of islands) {
    for (const j of islands) {
      if (i < j && path(parent, i).pop() === path(parent, j).pop()) connected.push(i * 10 + j)
    }
  }
  const joined = connected.filter(n => !before.connected.includes(n))
  const changed = islands.filter(i => parent[i] !== before.parent[i])
  return { parent, missing, bridge, left, right, paths: [a.route, b.route], joined, changed, connected }
}

function explain(s: State): [string, string] {
  if (!s.bridge) return ['5 × 4 ÷ 2 = 10', '每座岛都单独成组。两座岛只算一对，自己到自己不计。']
  const { left, right, paths, joined, missing, parent } = s
  const long = paths.find(p => p.length > 2)
  const compression = long ? '查 ' + long[0] + ' 时把 ' + long.join('→') + ' 压成 ' +
    long[0] + '→' + long[long.length - 1] + '。' : ''
  if (!joined.length) {
    const why = s.bridge[0] === s.bridge[1] ? '两端是同一座岛。' :
      '两端的根都是 ' + parent[s.bridge[0]] + '，原来就通。'
    return [missing + ' − 0 = ' + missing, compression + why + '不扣对数。']
  }
  const x = left.length, y = right.length
  const root = left.concat(right).find(i => parent[i] === i)!
  const child = paths.map(p => p[p.length - 1]!).find(i => i !== root)!
  return [(missing + joined.length) + ' − ' + x + ' × ' + y + ' = ' + missing,
    compression + '从 {' + left.join(', ') + '} 和 {' + right.join(', ') + '} 各选一座，新通 ' +
    joined.length + ' 对。让根 ' + child + ' 指向根 ' + root + '。']
}

// 每片叶子占一列，根放在自己所有叶子的中间。箭头由孩子指向父亲。
function forest(s: State) {
  const { parent, changed } = s
  const points: { i: number; x: number; y: number; count: number }[] = []
  let leaves = 0
  function place(i: number, depth: number): number {
    const start = leaves
    const children = islands.filter(v => v !== i && parent[v] === i)
    if (!children.length) leaves++
    let count = 1
    for (const v of children) count += place(v, depth + 1)
    points.push({ i, x: (start + leaves) / 2, y: depth * 65 + 44, count })
    return count
  }
  for (const i of islands) if (i === parent[i]) place(i, 0)
  const h = Math.max(...points.map(p => p.y))
  for (const p of points) {
    p.x *= 270 / leaves
    p.y += (174 - h) * 0.5
  }
  const arrows: string[] = [], nodes: string[] = []
  for (const p of points) {
    const { i, x, y, count } = p
    const root = parent[i] === i
    if (!root) {
      const to = points.find(q => q.i === parent[i])!
      const angle = Math.atan2(to.y - y, to.x - x) * 180 / Math.PI
      const end = Math.hypot(to.x - x, to.y - y) - (parent[to.i] === to.i ? 22 : 18)
      arrows.push(`<g transform="translate(${x} ${y}) rotate(${angle})" class="${changed.includes(i) ? 'ds-new' : ''}">
        <path d="M16 0H${end - 2}" stroke="currentColor" stroke-width="2"/>
        <path d="M${end} 0l-8 -4v8Z" fill="currentColor"/></g>`)
    }
    nodes.push(`<g transform="translate(${x} ${y})" class="${root ? 'ds-rep' : ''}">
      ${root ? `<circle r="20"/><text y="-26" font-size="14">${count} 岛</text>` : ''}
      <circle r="16"/><text y="6" font-size="18" font-weight="650">${i}</text></g>`)
  }
  return `<svg aria-hidden="true" viewBox="0 0 270 200" text-anchor="middle">${arrows.join('')}${nodes.join('')}</svg>`
}

export function mount(host: HTMLElement): () => void {
  const doc = host.ownerDocument
  const controller = new AbortController()
  const options = { signal: controller.signal }
  function box(cls: string, text = '') {
    const node = doc.createElement('div')
    node.className = 'ds-' + cls
    node.textContent = text
    return node
  }
  function button(text: string, run: () => void) {
    const node = doc.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', run, options)
    return node
  }
  function preset() {
    const states = [start()]
    for (const bridge of sample) states.push(build(states[states.length - 1]!, bridge))
    return states
  }
  let states = preset()
  let step = 3
  let custom = false
  const root = box('root')
  const toolbar = box('toolbar')
  const sequence = box('sequence')
  const legend = box('legend')
  legend.append(box('key-new', '刚连通'), box('key-old', '本来就通'), box('key-off', '还不通'))
  toolbar.append(sequence, legend)
  sequence.append(box('title', '正文'))
  const jumps = sample.map((pair, i) => {
    const node = button(label(pair), () => { states = preset(); custom = false; go(i + 1) })
    node.setAttribute('aria-label', '正文第 ' + (i + 1) + ' 座桥，' + pair.join(' 到 '))
    sequence.append(node)
    return node
  })
  const board = box('board')
  const pairs = box('pairs')
  const grid = box('grid')
  const total = box('total')
  const missing = box('missing')
  total.append(box('title', '还不通'), missing)
  grid.append(total)
  const cells: { node: HTMLButtonElement; i: number; j: number }[] = []
  for (const i of islands) {
    for (const j of islands) {
      if (i > j) continue
      const pair: Bridge = [i, j]
      const node = button(label(pair), () => {
        states = states.slice(0, step + 1)
        states.push(build(states[step]!, pair))
        custom = true
        go(step + 1)
      })
      node.style.gridArea = i + ' / ' + j
      grid.append(node)
      cells.push({ node, i, j })
    }
  }
  pairs.append(box('heading', '点一对岛，接着修桥'), grid)
  const diagram = box('diagram')
  const graph = box('graph')
  graph.setAttribute('role', 'img')
  diagram.append(box('heading', '双圈是根，箭头指向父亲'), graph)
  board.append(pairs, diagram)
  const note = box('note')
  const formula = box('formula')
  const reason = box('reason')
  const bridge = box('bridge')
  const caption = box('caption')
  caption.append(bridge, formula)
  note.append(caption, reason)
  note.setAttribute('role', 'status')
  note.setAttribute('aria-atomic', 'true')
  const controls = box('controls')
  const reset = button('重来', () => { states = preset(); custom = false; go(0) })
  const back = button('上一步', () => go(step - 1))
  const next = button('下一步', () => go(step + 1))
  const progress = box('progress')
  controls.append(reset, progress, back, next)
  stepKeys(controls, () => step, () => states.length, go, options)
  root.append(toolbar, board, note, controls)
  host.append(root)

  function go(target: number) {
    if (!states[target]) return
    step = target
    const s = states[step]!
    jumps.forEach((node, i) => node.setAttribute('aria-pressed', String(!custom && step === i + 1)))
    for (const { node, i, j } of cells) {
      const key = 10 * i + j
      const status = i === j ? 'loop' : s.joined.includes(key) ? 'new' : s.connected.includes(key) ? 'old' : 'off'
      node.dataset.state = status
      node.classList.toggle('ds-selected', s.bridge?.[0] === i && s.bridge?.[1] === j)
      const description = { loop: '同一座岛', new: '刚连通', old: '已连通', off: '还不通' }[status]
      node.setAttribute('aria-label', '修桥 ' + i + ' 到 ' + j + '，' + description)
    }
    missing.textContent = s.missing + ' 对'
    graph.innerHTML = forest(s)
    graph.setAttribute('aria-label', islands.map(i => s.parent[i] === i ? i + ' 是根' :
      i + ' 的父亲是 ' + s.parent[i]).join('，'))
    const [math, text] = explain(s)
    bridge.textContent = s.bridge ? '修桥 ' + label(s.bridge) : '还没修桥'
    formula.textContent = math
    reason.textContent = text
    progress.textContent = step + ' / ' + (states.length - 1)
    reset.setAttribute('aria-disabled', String(!step && !custom))
    back.setAttribute('aria-disabled', String(!step))
    next.setAttribute('aria-disabled', String(step === states.length - 1))
  }
  go(step)
  return () => { controller.abort(); root.remove() }
}
