import './demo.css'
import { stepKeys } from '../step-keys'

type Item = readonly [distance: number, vertex: number]
type Edge = readonly [from: number, to: number, weight: number]
type Action = { kind: 'start' | 'done' }
  | { kind: 'pop' | 'stale'; item: Item }
  | { kind: 'edge'; edge: Edge; previous: number }
type Frame = {
  action: Action
  heap: Item[]
  distance: number[]
  settled: number[]
}
const direct = [12, 7, 0]
const locations: Record<number, [number, number]> = {
  1: [23, 83], 2: [112, 143], 3: [112, 23], 4: [201, 83], 5: [240, 23]
}
const vertices = [1, 2, 3, 4, 5]
function roads(weight: number): Edge[] {
  return [[1, 2, weight], [1, 3, 4], [3, 2, 3], [2, 4, 2], [3, 4, 10]]
}
const compare = (a: Item, b: Item) => a[0] - b[0] || a[1] - b[1]
const show = (n: number) => Number.isFinite(n) ? String(n) : '∞'

// 同距时点号小的先出，与正文 C++ 的 pair 比较顺序一致。
function trace(edges: Edge[]): Frame[] {
  const frames: Frame[] = [], settled: number[] = []
  const d: number[] = Array(vertices.length + 1).fill(Infinity)
  const heap: Item[] = [[0, 1]]
  d[1] = 0
  function record(action: Action) {
    // 展示副本按未来出堆顺序排，不能把堆的存储下标当成排序后的名次。
    frames.push({ action, heap: heap.slice().sort(compare), distance: d.slice(), settled: settled.slice() })
  }
  function push(item: Item) {
    let i = heap.push(item) - 1
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2)
      if (compare(heap[parent]!, item) <= 0) break
      heap[i] = heap[parent]!
      i = parent
    }
    heap[i] = item
  }
  function pop(): Item {
    const top = heap[0]!, last = heap.pop()!
    if (!heap.length) return top
    let i = 0
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1
      if (child + 1 < heap.length && compare(heap[child + 1]!, heap[child]!) < 0) child++
      if (compare(last, heap[child]!) <= 0) break
      heap[i] = heap[child]!
      i = child
    }
    heap[i] = last
    return top
  }
  record({ kind: 'start' })
  while (heap.length) {
    const item = pop()
    const [du, u] = item
    if (du !== d[u]) {
      record({ kind: 'stale', item })
      continue
    }
    settled.push(u)
    record({ kind: 'pop', item })
    for (const edge of edges) {
      const [from, v, w] = edge
      if (from !== u) continue
      const previous = d[v]!
      if (du + w < previous) {
        d[v] = du + w
        push([du + w, v])
      }
      record({ kind: 'edge', edge, previous })
    }
  }
  record({ kind: 'done' })
  return frames
}

// 线段止于圆周外，箭头与边权随两端位置一起计算，不使用全局 SVG id。
function drawRoad(edge: Edge, active: boolean) {
  const [u, v, w] = edge
  const [x, y] = locations[u]!, [x2, y2] = locations[v]!
  const length = Math.hypot(x2 - x, y2 - y)
  const dx = (x2 - x) / length, dy = (y2 - y) / length
  const tipX = x2 - 19 * dx, tipY = y2 - 19 * dy
  const baseX = tipX - 7 * dx, baseY = tipY - 7 * dy
  const midX = (x + x2) / 2, midY = (y + y2) / 2
  return `<g class="dijkstra-road${active ? ' dijkstra-active' : ''}">
    <line x1="${x + dx * 17}" y1="${y + dy * 17}" x2="${baseX}" y2="${baseY}"/>
    <path d="M${tipX} ${tipY} L${baseX - 3.4 * dy} ${baseY + 3.4 * dx} L${baseX + 3.4 * dy} ${baseY - 3.4 * dx} Z"/>
    <text x="${midX}" y="${midY}">${w}</text>
  </g>`
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'dijkstra-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.dijkstra-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }
  root.innerHTML = `
    <div class="dijkstra-choice" role="group" aria-label="从 1 直接到 2 的分钟数"><span>1 → 2 用时</span></div>
    <div class="dijkstra-view">
      <div class="dijkstra-map" role="img"></div>
      <div class="dijkstra-panel">
        <div class="dijkstra-heading">当前距离<span>分钟</span></div>
        <div class="dijkstra-dist" role="img"></div>
        <div class="dijkstra-heading">堆中待取<span>（距离，点号）</span></div>
        <div class="dijkstra-heap"></div>
      </div>
    </div>
    <div class="dijkstra-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="dijkstra-nav"></div>
    <div class="dijkstra-links"></div>`
  let example = 0
  let edges = roads(direct[example]!)
  let frames = trace(edges)
  // 先把两份指向 2 的记录摆在一起，重置可从仓库出发。
  let step = frames.findIndex(f => f.action.kind === 'edge' && f.action.edge[0] === 3 && f.action.edge[1] === 2)
  const switches = direct.map((time, i) => button(get('choice'), String(time), () => {
    if (i === example) return
    const old = frames[step]!.action
    example = i
    edges = roads(time)
    frames = trace(edges)
    // 对照同一条边时，尽量停在同一次松弛。
    const match = old.kind === 'edge' ?
      frames.findIndex(f => f.action.kind === 'edge' && f.action.edge[0] === old.edge[0] && f.action.edge[1] === old.edge[1]) : -1
    step = old.kind === 'done' ? frames.length - 1 : Math.max(0, match)
    render()
  }))
  const jump = button(get('links'), '看过期条目', () => {
    const nextStale = frames.findIndex((f, i) => i > step && f.action.kind === 'stale')
    move(nextStale < 0 ? frames.findIndex(f => f.action.kind === 'stale') : nextStale)
  })
  const finish = button(get('links'), '看结果', () => move(frames.length - 1))
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'dijkstra-progress'
  nav.append(progress)
  const prev = button(nav, '上一步', () => move(step - 1))
  const next = button(nav, '下一步', () => move(step + 1))
  function move(to: number) {
    if (to === step || to < 0 || to >= frames.length) return
    step = to
    render()
  }
  stepKeys(nav, () => step, () => frames.length, move, options)
  function describe(title: string, text: string) {
    get('note').querySelector('b')!.textContent = title
    get('note').querySelector('span')!.textContent = text
    progress.textContent = step + ' / ' + (frames.length - 1)
    reset.setAttribute('aria-disabled', String(step === 0))
    prev.setAttribute('aria-disabled', String(step === 0))
    next.setAttribute('aria-disabled', String(step === frames.length - 1))
  }

  function render() {
    const { action, distance, settled, heap } = frames[step]!
    switches.forEach((node, i) => node.setAttribute('aria-pressed', String(i === example)))
    const staleCount = frames.filter(f => f.action.kind === 'stale').length
    const none = staleCount === 0
    jump.textContent = none ? '无过期条目' : '看过期条目'
    jump.setAttribute('aria-disabled', String(none || (staleCount === 1 && action.kind === 'stale')))
    finish.setAttribute('aria-disabled', String(step === frames.length - 1))
    const selected = action.kind === 'edge' ? action.edge[1] : 'item' in action ? action.item[1] : 0
    const nodes = vertices.map(v => {
      const [x, y] = locations[v]!
      return `<g class="dijkstra-node${settled.includes(v) ? ' dijkstra-fixed' : ''}${v === selected ? ' dijkstra-current' : ''}">
        <circle cx="${x}" cy="${y}" r="15"/>
        <text x="${x}" y="${y}">${v}</text>
      </g>`
    }).join('')
    get('map').innerHTML = `<svg viewBox="0 0 260 166" aria-hidden="true">
      ${edges.map(edge => drawRoad(edge, action.kind === 'edge' && edge === action.edge)).join('')}${nodes}
    </svg>`
    get('map').setAttribute('aria-label', edges.map(([u,v,w]) => `${u} 到 ${v} 用 ${w} 分钟`).join('。') +
      '。5 号点孤立。已确定的点依次是' + (settled.join('、') || '空') + '。')
    get('dist').innerHTML = vertices.map(v => `<div class="${v === selected ? 'dijkstra-focus' : ''}">
      <span>${v} 号</span><b>${show(distance[v]!)}</b></div>`).join('')
    get('dist').setAttribute('aria-label', vertices.map(v => `${v} 号 ${show(distance[v]!)}`).join('，'))
    get('heap').innerHTML = heap.map(([du,u]) => {
      const stale = distance[u] !== du
      return `<span class="${stale ? 'dijkstra-old' : ''}"><b>(${du},${u})</b>${stale ? '旧' : ''}</span>`
    }).join('') || '<span>空</span>'

    if (action.kind === 'start') {
      describe('从 1 号仓库出发', '先放入 (0,1)，其余点记作 ∞。图中按出堆顺序排，最近的在最左边。')
    } else if (action.kind === 'done') {
      const answer = vertices.map(v => Number.isFinite(distance[v]) ? distance[v] : -1).join('  ')
      describe('输出　' + answer, '堆已空。实心点的距离都已确定，5 号没有路可到，输出 −1。')
    } else if (action.kind === 'edge') {
      const [u,v,w] = action.edge, candidate = distance[u]! + w
      const old = action.previous
      const math = `${u} → ${v}　${distance[u]} + ${w} = ${candidate}`
      const entry = `(${candidate},${v})`
      if (candidate === old) {
        describe(math, `和 d[${v}] 一样长。只有严格变短才入堆，不再放一份 ${entry}。`)
      } else if (candidate > old) {
        describe(math, `这条路更远，d[${v}] 仍是 ${old}。堆里不用加新记录。`)
      } else if (Number.isFinite(old)) {
        describe(math, `d[${v}] 从 ${old} 改成 ${candidate}。放入 ${entry}，原来的 (${old},${v}) 等出堆再跳过。`)
      } else {
        describe(math, `首次到达 ${v} 号，放入 ${entry}。现在只是暂定距离。`)
      }
    } else if ('item' in action) {
      const [du,u] = action.item
      if (action.kind === 'stale') {
        describe(`跳过 (${du},${u})`, `取出的 ${du} 已经过期，d[${u}] 只有 ${distance[u]}。这一次不再检查出边。`)
      } else {
        describe(`取出 (${du},${u})`, `与 d[${u}] 相符，确定到 ${u} 号要 ${du} 分钟。` +
          (edges.some(([from]) => from === u) ? '接着逐条试它的出边。' : '这里没有出边。'))
      }
    }
  }

  render()
  host.append(root)
  return () => {
    events.abort()
    root.remove()
  }
}
