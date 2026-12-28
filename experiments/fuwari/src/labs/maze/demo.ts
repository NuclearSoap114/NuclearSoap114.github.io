import './demo.css'
import { stepKeys } from '../step-keys'

const sample = ['##...#', 'S..#.T', '##...#']
const width = sample[0]!.length
const board = sample.join('')
const start = board.indexOf('S'), target = board.indexOf('T')
const letters = 'URDL', names = '上右下左'
const offset = [-width, 1, width, -1]
const pos = (v: number) => `(${Math.floor(v / width)},${v % width})`
const original = () => Array.from(board, c => c === '#')

function neighbor(v: number, d: number) {
  if ((d === 1 && v % width === width - 1) || (d === 3 && v % width === 0)) return -1
  const u = v + offset[d]!
  return u >= 0 && u < board.length ? u : -1
}

type Layer = { queue: number[]; merge?: { cell: number; second: number } }

function trace(walls: boolean[]) {
  const enter: number[] = Array(board.length).fill(-1)
  const depth: number[] = Array(board.length).fill(-1)
  enter[start] = 4
  depth[start] = 0
  const layers: Layer[] = [{ queue: [start] }]
  // 每帧恰好处理完一层。记录这一刻的队列，先入队的格子先扩展。
  for (let k = 0; k < layers.length; k++) {
    const next: Layer = { queue: [] }
    for (const v of layers[k]!.queue) {
      for (let d = 0; d < 4; d++) {
        const u = neighbor(v, d)
        if (u < 0 || walls[u]) continue
        if (enter[u] !== -1) {
          if (depth[u] === k + 1 && !next.merge) next.merge = { cell: u, second: v }
          continue
        }
        enter[u] = d
        depth[u] = k + 1
        next.queue.push(u)
      }
    }
    if (next.queue.length) layers.push(next)
  }

  const previous = (v: number) => v - offset[enter[v]!]!
  const trail: number[] = []
  let read = ''
  if (enter[target] !== -1) {
    for (let v = target; v !== start; v = previous(v)) {
      trail.push(v)
      read += letters[enter[v]!]
    }
    trail.push(start)
  }
  const path = Array.from(read).reverse().join('')
  return { enter, depth, layers, previous, trail, read, path, end: layers.length + trail.length }
}

export function mount(host: HTMLElement): () => void {
  const doc = host.ownerDocument
  const root = doc.createElement('div')
  root.className = 'maze-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.maze-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = doc.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }

  root.innerHTML = `
    <div class="maze-map">
      <div class="maze-edit"><span>点格子添墙或拆墙</span><span>方向键选格，空格改墙</span></div>
      <div class="maze-grid" role="group" aria-label="迷宫，方向键选格，回车或空格添墙、拆墙。S 和 T 固定。"></div>
      <div class="maze-key"><span># 墙</span><span>U 上</span><span>R 右</span><span>D 下</span><span>L 左</span></div>
    </div>
    <div class="maze-side" role="status" aria-atomic="true">
      <div class="maze-caption"></div>
      <div class="maze-record"></div>
      <div class="maze-note"><b></b><span></span></div>
    </div>
    <div class="maze-nav"></div>`

  let walls = original()
  let run = trace(walls)
  const opening = Math.max(0, run.layers.findIndex(layer => layer.merge))
  let step = opening

  const restore = button(get('edit'), '还原题图', () => {
    if (restore.getAttribute('aria-disabled') === 'true') return
    walls = original()
    run = trace(walls)
    step = opening
    render()
  })
  const grid = get('grid')
  function index(label: string) {
    const node = doc.createElement('span')
    node.setAttribute('aria-hidden', 'true')
    node.textContent = label
    grid.append(node)
  }
  index('')
  for (let i = 0; i < width; i++) index(String(i))
  const keys = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']
  const cells = Array.from(board, (c, v) => {
    if (v % width === 0) index(String(v / width))
    const fixed = v === start || v === target
    const node = button(grid, '', () => {
      if (fixed) return
      walls[v] = !walls[v]
      run = trace(walls)
      step = run.end
      render()
    })
    if (fixed) {
      node.dataset.fixed = c
      node.setAttribute('aria-disabled', 'true')
    }
    node.tabIndex = v === 0 ? 0 : -1
    node.addEventListener('focus', () => {
      cells.forEach(cell => { cell.tabIndex = cell === node ? 0 : -1 })
    }, options)
    node.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const d = keys.indexOf(event.key)
      if (d < 0) return
      event.preventDefault()
      cells[neighbor(v, d)]?.focus()
    }, options)
    return node
  })

  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const result = button(nav, '看结果', () => move(run.end))
  const progress = doc.createElement('span')
  progress.className = 'maze-progress'
  nav.append(progress)
  const prev = button(nav, '上一步', () => move(step - 1))
  const next = button(nav, '下一步', () => move(step + 1))
  function move(to: number) {
    if (to < 0 || to > run.end || to === step) return
    step = to
    render()
  }
  stepKeys(nav, () => step, () => run.end + 1, move, options)
  function describe(title: string, note: string) {
    get('note').querySelector('b')!.textContent = title
    get('note').querySelector('span')!.textContent = note
  }

  function render() {
    const { enter, depth, layers, previous, trail, read, path, end } = run
    const layer = layers[step], back = step - layers.length
    const done = step === end
    const letter = (v: number) => v === start ? 'S' : letters[enter[v]!]!
    progress.textContent = `${step} / ${end}`
    restore.setAttribute('aria-disabled', String(step === opening && walls.every((w, i) => w === (board[i] === '#'))))
    for (const node of [reset, prev]) node.setAttribute('aria-disabled', String(step === 0))
    for (const node of [result, next]) node.setAttribute('aria-disabled', String(done))

    cells.forEach((node, v) => {
      const seen = depth[v]! >= 0 && depth[v]! <= step
      const i = trail.indexOf(v)
      const onPath = i >= 0 && i <= back
      const active = layer ? depth[v] === step : !done && trail[back] === v
      const fixed = node.dataset.fixed
      node.textContent = walls[v] ? '#' : seen ? letter(v) : fixed || '·'
      node.dataset.state = walls[v] ? 'wall' : active ? 'active' : onPath ? 'path' : seen ? 'seen' : 'empty'
      node.dataset.link = onPath && i < back && v !== start ? letter(v) : ''
      if (!fixed) node.setAttribute('aria-pressed', String(walls[v]))
      const label = v === start ? '起点 S' : v === target ? '终点 T' : walls[v] ? '墙' : '空地'
      const detail = seen && v !== start ? `，第 ${depth[v]} 步向${names[enter[v]!]}进入，记 ${letter(v)}` : ''
      const state = active ? (layer ? '，在队列中' : '，回溯到这里') : onPath ? '，在最短路上' : ''
      node.setAttribute('aria-label', `第 ${Math.floor(v / width)} 行第 ${v % width} 列，${label}${detail}${state}`)
    })

    const record = get('record')
    record.replaceChildren()
    if (layer) {
      const { queue, merge } = layer
      get('caption').textContent = `第 ${step} 层　队首 → 队尾`
      for (const v of queue) {
        const entry = doc.createElement('span')
        entry.textContent = `${pos(v)} ${letter(v)}`
        record.append(entry)
      }
      if (step === 0) {
        describe('先把 S 放进队列', '按上、右、下、左试走。每格第一次入队时，记下走进来的方向。')
      } else if (merge) {
        const { cell, second } = merge
        // 两个来源同层，同时向前找，直到找到两条路分开的那个岔口。
        let a = previous(cell), b = second
        while (previous(a) !== previous(b)) {
          a = previous(a)
          b = previous(b)
        }
        describe(`两条路在 ${pos(cell)} 汇合`,
          `在 ${pos(previous(a))} 先试 ${letter(a)}，后试 ${letter(b)}。${pos(previous(cell))} 先出队，所以只记 ${letter(cell)}。`)
      } else if (queue.includes(target)) {
        describe(`到 T 最少走 ${step} 步`, `从 ${pos(previous(target))} 走进 T，记 ${letter(target)}。更短的路在前几层就该到了。`)
      } else {
        const first = queue[0]!, from = previous(first)
        const exits = queue.filter(v => previous(v) === from)
        if (exits.length > 1) {
          describe(`从 ${pos(from)} 分头走`, `按 ${exits.map(letter).join('、')} 的顺序入队。离 S 都是 ${step} 步，先入队的先出队。`)
        } else {
          describe(`${pos(first)} 记下 ${letter(first)}`, `从 ${pos(from)} 往${names[enter[first]!]}走一格，步数从 ${step - 1} 变成 ${step}。入队后就不再改方向。`)
        }
      }
    } else if (done) {
      get('caption').textContent = '输出'
      record.textContent = path ? `${path.length}\n${path}` : '-1'
      if (path) describe(`从 S 到 T 最少 ${path.length} 步`, `从 T 读到 ${read}。把字母倒过来排，就能从 S 正着走。`)
      else describe('队列空了，走不到 T', '终点没记下方向，不能回溯。点一堵墙，试着拆出一条路。')
    } else {
      get('caption').textContent = `从 T 往回读　${back} / ${read.length}`
      record.textContent = read.slice(0, back) || '·'
      if (!back) {
        describe('队列空了，从 T 往回找', `T 里记的是 ${letter(target)}。这是走进来的方向，退回去该往哪边走？`)
      } else {
        const v = trail[back - 1]!
        describe(`记 ${letter(v)}，往${names[(enter[v]! + 2) % 4]}退`,
          `从 ${pos(v)} 退到 ${pos(trail[back]!)}。` + (back === read.length ?
            '回到 S 了，最后一步的字母却排在最前面。' : `来时往${names[enter[v]!]}走，所以抄下 ${letter(v)}。`))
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
