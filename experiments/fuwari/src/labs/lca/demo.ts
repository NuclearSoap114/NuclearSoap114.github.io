import './demo.css'
import { stepKeys } from '../step-keys'

const parents = [0, 1, 1, 2, 3, 4, 5, 2, 7, 1]
const examples = [[6, 8], [3, 6], [8, 9], [4, 4]] as const
const layout: [number, number][] = [
  [0, 0], [25, 94], [83, 57], [141, 25], [199, 25], [257, 25],
  [315, 25], [141, 95], [199, 95], [83, 157]
]
type Frame = {
  kind: 'start' | 'align' | 'try' | 'done'
  a: number
  b: number
  x: number
  y: number
  jump: number
}

function build(parent: number[]) {
  const n = parent.length - 1
  const children = Array.from({ length: n + 1 }, (): number[] => [])
  for (let v = 2; v <= n; v++) children[parent[v]!]!.push(v)
  const depth: number[] = Array(n + 1).fill(0)
  const queue = [1]
  for (const u of queue) {
    for (const v of children[u]!) {
      depth[v] = depth[u]! + 1
      queue.push(v)
    }
  }
  const up = [parent]
  for (let j = 1; 2 ** j <= n; j++) {
    const row = up[j - 1]!
    up.push(row.map(p => row[p]!))
  }
  function trace(a: number, b: number) {
    const frames: Frame[] = [{ kind: 'start', a, b, x: a, y: b, jump: 0 }]
    let gap = Math.abs(depth[a]! - depth[b]!)
    const firstDeeper = depth[a]! > depth[b]!
    // 保留点名在画面中的左右次序，只有更深的一端先走。
    for (let k = up.length - 1; k >= 0; k--) {
      const jump = 2 ** k
      if (jump > gap) continue
      const x = firstDeeper ? up[k]![a]! : a
      const y = firstDeeper ? b : up[k]![b]!
      frames.push({ kind: 'align', a, b, x, y, jump })
      a = x
      b = y
      gap -= jump
    }
    if (a !== b) {
      for (let k = up.length - 1; k >= 0; k--) {
        const x = up[k]![a]!, y = up[k]![b]!
        frames.push({ kind: 'try', a, b, x, y, jump: 2 ** k })
        if (x !== y) {
          a = x
          b = y
        }
      }
    }
    const answer = a === b ? a : parent[a]!
    frames.push({ kind: 'done', a, b, x: answer, y: answer, jump: a === b ? 0 : 1 })
    return frames
  }
  return { depth, trace }
}

// 蓝色实心为当前位置。虚圈是试跳落点，实线圈为最终答案。
function draw(frame: Frame) {
  const { kind, a, b, x, y } = frame
  const path = new Set<number>()
  function highlight(from: number, to: number) {
    for (let v = from; v !== to; v = parents[v]!) path.add(v)
  }
  highlight(a, x)
  highlight(b, y)
  const lines: string[] = [], dots: string[] = []
  for (let v = 1; v < parents.length; v++) {
    const [cx, cy] = layout[v]!
    if (v > 1) {
      const [px, py] = layout[parents[v]!]!
      lines.push(`<line class="${path.has(v) ? 'lca-path' : ''}" x1="${cx}" y1="${cy}" x2="${px}" y2="${py}"/>`)
    }
    const current = v === a || v === b
    const target = kind === 'done' ? v === x : (v === x && x !== a) || (v === y && y !== b)
    const ring = target ? `<circle class="lca-ring" cx="${cx}" cy="${cy}" r="22"/>` : ''
    dots.push(`<g class="${current ? 'lca-at' : ''}">
      ${ring}<circle cx="${cx}" cy="${cy}" r="16"/>
      <text x="${cx}" y="${cy}">${v}</text>
    </g>`)
  }
  return `<svg class="${kind === 'done' ? 'lca-done' : ''}" viewBox="0 0 340 182" aria-hidden="true">
    ${lines.join('')}${dots.join('')}</svg>`
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'lca-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.lca-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }

  root.innerHTML = `
    <div class="lca-options">
      <div class="lca-choice" role="group" aria-label="正文中的两点"></div>
      <div class="lca-pair">
        <label>起点一<select aria-label="第一个点"></select></label>
        <label>起点二<select aria-label="第二个点"></select></label>
      </div>
    </div>
    <div class="lca-view">
      <div class="lca-map" role="img"></div>
      <div class="lca-side">
        <div class="lca-caption">实心为当前位置<span></span></div>
        <div class="lca-moves"></div>
        <div class="lca-decision" role="group" aria-label="试跳后选哪一种走法，选择后显示原因"><span></span></div>
      </div>
    </div>
    <div class="lca-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="lca-nav"></div>`
  const { depth, trace } = build(parents)
  let first = 6, second = 8, frames = trace(first, second)
  let step = frames.findIndex(f => f.kind === 'try' && f.jump === 2)
  const picks = root.querySelectorAll('select')
  const answers = new Map<number, boolean>()
  function change(left: number, right: number) {
    if (left === first && right === second) return
    const finished = step === frames.length - 1
    first = left
    second = right
    frames = trace(first, second)
    step = finished ? frames.length - 1 : 0
    answers.clear()
    render()
  }
  picks.forEach(pick => {
    for (let v = 1; v < parents.length; v++) {
      const option = host.ownerDocument.createElement('option')
      option.value = option.textContent = String(v)
      pick.append(option)
    }
    pick.addEventListener('change', () => change(Number(picks[0]!.value), Number(picks[1]!.value)), options)
  })
  const switches = examples.map(([u,v]) => button(get('choice'), `${u} 和 ${v}`, () => change(u,v)))
  const guesses = ['一起跳', '原地等'].map((label, i) => button(get('decision'), label, () => {
    answers.set(step, i === 0)
    render()
  }))
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'lca-progress'
  nav.append(progress)
  const prev = button(nav, '上一步', () => move(step - 1))
  const next = button(nav, '下一步', () => move(step + 1))
  function move(to: number) {
    if (to === 0) answers.clear()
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
    const frame = frames[step]!
    const { kind, a, b, x, y, jump } = frame
    const trial = kind === 'try', done = kind === 'done'
    picks[0]!.value = String(first)
    picks[1]!.value = String(second)
    switches.forEach((node, i) => node.setAttribute('aria-pressed', String(
      examples[i]![0] === first && examples[i]![1] === second)))
    const map = get('map')
    map.innerHTML = draw(frame)
    map.setAttribute('aria-label', '从根 1 出发，三条路是 1 到 2 到 3 到 4 到 5 到 6，1 到 2 到 7 到 8，1 到 9。' +
      `当前位置 ${a} 和 ${b}。${done ? '会合在 ' + x : kind === 'start' ? '' : '落点 ' + x + ' 和 ' + y}`)
    get('caption').querySelector('span')!.textContent = kind === 'start' ? '根在左边' : done ? '实圈为答案' : '虚圈为落点'
    const show = (from: number, to: number) => kind === 'start' ?
      `${from}　深度 ${depth[from]}` : from === to ? `${from}　不动` : `${from} → ${to}`
    get('moves').innerHTML = `<span>${show(a, x)}</span><span>${show(b, y)}</span>`
    const hint = get('decision').querySelector('span')!
    hint.hidden = trial
    hint.textContent = done ? `两点相距 ${depth[first]! + depth[second]! - 2 * depth[x]!} 条边` :
      kind === 'start' ? '先看两个点的深度' : '这次只让深的点走'
    const answer = answers.get(step)
    guesses.forEach((node, i) => {
      node.hidden = !trial
      node.setAttribute('aria-pressed', String(answer === (i === 0)))
    })

    if (kind === 'start') {
      const gap = Math.abs(depth[first]! - depth[second]!)
      describe(`从 ${first} 和 ${second} 出发`, first === second ? '两个点已经重合。点本身也算自己的祖先。' :
        gap ? `深度相差 ${gap}。先把更深的点单独往上挪，走到同一层。` : '两点已经在同一层，可以直接试着一起跳。')
    } else if (kind === 'align') {
      const u = a !== x ? a : b
      const message = x === y ? '对齐后直接会合，不用再往上走。' :
        depth[x] === depth[y] ? '现在两点一样深，可以试着一起跳。' : '两点还没对齐，接着试更小的步数。'
      describe(`${u} 先跳 ${jump} 步`, `落到 ${a !== x ? x : y}。` + message)
    } else if (kind === 'try') {
      const safe = x !== y
      const title = `各试 ${jump} 步`
      if (answer === undefined) {
        const land = safe ? `分别落到 ${x} 和 ${y}。` : `两边都落到 ${x}。`
        const clue = jump > depth[a]! ? '走到根 1 后，剩下的步数都留在原地。' :
          first === 6 && second === 8 && jump === 2 ? '6 已经往上走了两步，和 8 一样深了。' : ''
        describe(title + '，要跳吗？', clue + land + '会不会跳过第一次会合的点？')
      } else {
        const verdict = safe === answer ? '选对了' : '再想想'
        const reason = safe ? '落点不同，途中肯定还没会合。这一步可以一起跳。' :
          '落点相同，可能已经跳过头了。留在原处，改试更小的步数。'
        describe(`${title}，${verdict}`, !safe && jump === 1 ?
          '两个父亲相同。留在原处，最后返回共同的父亲。' : reason)
      }
    } else {
      describe(`最近公共祖先是 ${x}`, first === second ? '起点就是同一个点，答案是它自己。' :
        a === b ? '深度刚对齐，两点就重合了。这个点就是答案。' :
          `${a} 和 ${b} 还没碰头，但父亲都是 ${x}。再往上走一步，第一次会合。`)
    }
  }

  render()
  host.append(root)
  return () => {
    events.abort()
    root.remove()
  }
}
