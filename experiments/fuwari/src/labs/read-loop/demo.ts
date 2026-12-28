import './demo.css'
import { stepKeys } from '../step-keys'

const games = [
  { name: '正文四次', scores: [3, -1, 0, 4] },
  { name: '连续扣分', scores: [-2, -3, -1] },
  { name: '零次', scores: [] },
]
type Kind = 'start' | 'count' | 'init' | 'test' | 'read' | 'add' | 'output'
type Frame = {
  kind: Kind
  n: number | null
  i: number | null
  x: number | null
  total: number | null
  consumed: number
  sums: number[]
}

// 第一个输入只给 n。循环体结束时 x 离开作用域，在下一次读取前留空。
function trace(input: number[]) {
  const frames: Frame[] = [], sums: number[] = []
  let n: number | null = null, i: number | null = null, x: number | null = null
  let total: number | null = null, consumed = 0
  function record(kind: Kind) {
    frames.push({ kind, n, i, x, total, consumed, sums: sums.slice() })
  }
  record('start')
  n = input[consumed++]!
  record('count')
  total = 0
  sums.push(total)
  record('init')
  i = 0
  while (true) {
    record('test')
    if (i >= n) break
    x = input[consumed++]!
    record('read')
    total += x
    sums.push(total)
    record('add')
    x = null
    i++
  }
  i = null
  record('output')
  return frames
}
const show = (v: number | null) => v === null ? '·' : String(v).replace('-', '−')

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'read-loop-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.read-loop-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }
  root.innerHTML = `
    <div class="read-loop-choice" role="group" aria-label="选择一局游戏"></div>
    <div class="read-loop-input">
      <div class="read-loop-caption">输入<span>点数字，算到这一步</span></div>
      <div class="read-loop-first"><span>第一行</span></div>
      <div class="read-loop-rest"><span>第二行</span><small>没有得分，第二行留空</small></div>
    </div>
    <div class="read-loop-variables" role="img"></div>
    <div class="read-loop-math"><span>总分</span><b></b></div>
    <div class="read-loop-code"></div>
    <div class="read-loop-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="read-loop-nav"></div>`
  let example = 0, step = 0
  let scores = games[example]!.scores
  let frames = trace([scores.length, ...scores])
  const choices = games.map(({ name }, index) => button(get('choice'), name, () => {
    if (example === index) return
    example = index
    scores = games[index]!.scores
    frames = trace([scores.length, ...scores])
    step = 0
    render()
  }))
  const first = button(get('first'), '', () => move(1))
  const points = Array.from({ length: Math.max(...games.map(g => g.scores.length)) }, (_, k) =>
    button(get('rest'), '', () => move(frames.findIndex(f => f.kind === 'add' && f.i === k))))
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'read-loop-progress'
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
    const frame = frames[step]!
    const { kind, n, i, x, total, sums, consumed } = frame
    choices.forEach((node, k) => node.setAttribute('aria-pressed', String(k === example)))
    get('rest').querySelector('small')!.hidden = scores.length > 0
    const input = [scores.length, ...scores]
    get('caption').querySelector('span')!.textContent = consumed ?
      `已读 ${consumed} 个数，还剩 ${input.length - consumed} 个` : '点数字，算到这一步'
    ;[first, ...points].forEach((node, k) => {
      node.hidden = k >= input.length
      if (node.hidden) return
      const value = show(input[k]!)
      const current = k === 0 ? kind === 'count' : (kind === 'read' || kind === 'add') && i === k - 1
      const name = k === 0 ? '第一次读入，记录次数' : `第 ${k} 次得分，算到这里`
      node.textContent = value
      node.dataset.state = current ? 'current' : k < consumed ? 'read' : 'waiting'
      node.setAttribute('aria-label', `${name}，${value}，${k < consumed ? '已读' : '未读'}`)
      node.setAttribute('aria-pressed', String(current))
    })
    const fields = ['n', 'i', 'x', 'total'] as const
    const labels = ['次数', '计数', '本次', '总分']
    const active = kind === 'count' ? 'n' : kind === 'test' ? 'i' : kind === 'read' ? 'x' :
      kind === 'init' || kind === 'add' || kind === 'output' ? 'total' : ''
    const vars = get('variables')
    vars.innerHTML = fields.map((key, k) =>
      `<div class="${key === active ? 'read-loop-active' : ''}"><span>${labels[k]}</span>
        <b>${key}</b><strong>${show(frame[key])}</strong></div>`).join('')
    vars.setAttribute('aria-label', fields.map((key, k) =>
      `${labels[k]} ${key} ${frame[key] ?? '空'}`).join('，'))
    get('math').querySelector('b')!.textContent = sums.map(show).join(' → ') || '·'
    const code = get('code')
    if (kind === 'start') {
      code.textContent = 'int main() {'
      describe('先读哪个数？', scores.length ? '点第一行的数，看看它放在哪个格子。点第二行的数能直接跳到那次加法。' :
        '这局只有第一行，写着 0。点它，看看程序还会不会读得分。')
    } else if (kind === 'count') {
      code.textContent = 'std::cin >> n;'
      describe(`读入次数 n = ${n}`, n ? `第一行的 ${n} 告诉程序要读 ${n} 次得分。这个数不加进总分。` :
        '次数为 0。后面没有得分需要读。')
    } else if (kind === 'init') {
      code.textContent = 'long long total = 0;'
      describe('总分从 0 开始', '还没读到任何得分。进循环前先把 0 存进 total。')
    } else if (kind === 'test') {
      code.textContent = 'for (int i = 0; i < n; ++i) {'
      const again = i! < n!
      const count = i === 0 ? '计数从 0 开始。' : `算完一次，i 从 ${i! - 1} 加到 ${i}。`
      describe(again ? `${i} < ${n}，继续` : `${i} < ${n} 不成立`, count +
        (again ? `还要读第 ${i! + 1} 次得分。` : '不再读数，准备输出总分。'))
    } else if (kind === 'read') {
      code.textContent = 'std::cin >> x;'
      describe(`第 ${i! + 1} 次，读到 ${show(x)}`, `把它存进 x。这一步还没相加，total 仍是 ${show(total)}。`)
    } else if (kind === 'add') {
      code.textContent = 'total = total + x;'
      const term = x! < 0 ? `(${show(x)})` : show(x)
      const calc = `${show(sums[sums.length - 2]!)} + ${term} = ${show(total)}`
      describe(calc, x === 0 ? '加 0 没有改变总分，这一次也要计数。' :
        `先算右边，把 ${show(total)} 存回 total。下一步 i 才从 ${i} 加到 ${i! + 1}。`)
    } else {
      code.textContent = "std::cout << total << '\\n';"
      describe(`输出　${total}`, n ? `一共加了 ${n} 次。只输出最后的总分，然后换行。` :
        '一次加法都没执行，total 仍然是初值 0。')
    }
  }

  render()
  host.append(root)
  return () => {
    events.abort()
    root.remove()
  }
}
