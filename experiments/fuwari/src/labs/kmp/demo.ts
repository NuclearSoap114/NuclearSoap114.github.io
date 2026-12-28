import './demo.css'
import { stepKeys } from '../step-keys'

const examples = [
  { name: '正文例子', text: 'abababacababaca', pattern: 'ababaca' },
  { name: '重叠出现', text: 'aaaaa', pattern: 'aaa' },
  { name: '连续回退', text: 'ababax', pattern: 'ababac' },
]
type Frame = {
  i: number
  j: number
  next: number
  kind: 'fallback' | 'equal' | 'miss' | 'found' | 'done'
  starts: number[]
}
function trace(s: string, p: string) {
  const pi: number[] = Array(p.length).fill(0)
  for (let k = 1; k < p.length; k++) {
    let j = pi[k - 1]!
    while (j > 0 && p[k] !== p[j]) j = pi[j - 1]!
    if (p[k] === p[j]) j++
    pi[k] = j
  }
  const frames: Frame[] = [], starts: number[] = []
  let i = 0, j = 0
  // i 和 j 记比较前的位置，next 是比较后的保留长度。
  while (i < s.length) {
    let kind: Frame['kind'], next: number
    if (s[i] === p[j]) {
      next = j + 1
      kind = 'equal'
      if (next === p.length) {
        starts.push(i - j)
        next = pi[p.length - 1]!
        kind = 'found'
      }
    } else if (j) {
      next = pi[j - 1]!
      kind = 'fallback'
    } else {
      next = 0
      kind = 'miss'
    }
    frames.push({ i, j, next, kind, starts: starts.slice() })
    j = next
    if (kind !== 'fallback') i++
  }
  frames.push({ i, j, next: j, kind: 'done', starts: starts.slice() })
  return { frames, pi }
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'kmp-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.kmp-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }

  root.innerHTML = `
    <div class="kmp-choice" role="group" aria-label="选择文本和模式串"></div>
    <div class="kmp-view" role="img"></div>
    <div class="kmp-bottom">
      <div class="kmp-table" role="img"></div>
      <div class="kmp-hits"></div>
    </div>
    <div class="kmp-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="kmp-nav"></div>
    <div class="kmp-links"></div>`
  let example = 0
  let { text, pattern } = examples[example]!
  let { frames, pi } = trace(text, pattern)
  let step = frames.findIndex(f => f.kind === 'fallback')
  const switches = examples.map(({ name }, index) => button(get('choice'), name, () => {
    if (index === example) return
    example = index
    ;({ text, pattern } = examples[index]!)
    ;({ frames, pi } = trace(text, pattern))
    step = frames.findIndex(f => f.kind === 'fallback' || f.kind === 'found')
    render()
  }))
  const jump = button(get('links'), '', () => {
    const id = highlights().find(i => i > step) ?? highlights()[0]
    if (id !== undefined) move(id)
  })
  const finish = button(get('links'), '看结果', () => move(frames.length - 1))
  function highlights() {
    return frames.flatMap((f, i) => f.kind === 'fallback' || f.kind === 'found' ? [i] : [])
  }
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'kmp-progress'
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
    const { i, j, next, kind, starts } = frames[step]!
    const fallback = kind === 'fallback', found = kind === 'found', done = kind === 'done'
    const look = fallback ? j - 1 : found ? pattern.length - 1 : -1
    const nextI = fallback || done ? i : i + 1
    const keep = nextI - next
    const width = Math.max(text.length, ...frames.filter(f => f.kind !== 'done').map(f => f.i - f.j + pattern.length))
    switches.forEach((node, k) => node.setAttribute('aria-pressed', String(k === example)))
    const target = highlights().find(k => k > step) ?? highlights()[0]!
    jump.textContent = frames[target]!.kind === 'fallback' ? '看失配回退' : '看完整匹配'
    jump.setAttribute('aria-disabled', String(!highlights().some(k => k !== step)))
    finish.setAttribute('aria-disabled', String(done))

    // 三行共用文本的列下标。回退时第三行往右挪，橙框始终对着同一个字符。
    function row(label: string, value: string, offset: number, cursor: number, from: number, end: number) {
      const cells = [...value].map((c, k) => {
        const pos = offset + k
        const mark = pos === cursor ? 'current' : pos >= from && pos < end ? 'kept' : 'plain'
        return `<span style="grid-column:${pos + 1}" class="kmp-${mark}">${c}</span>`
      }).join('')
      return `<div class="kmp-label">${label}</div><div class="kmp-line">${cells}</div>`
    }
    const view = get('view')
    view.style.setProperty('--cols', String(width))
    const cursor = done ? -1 : i
    const preview = nextI === text.length ? pattern.slice(0, next) : pattern
    const offset = done ? (starts[starts.length - 1] ?? 0) : i - j
    const caption = done ? '读完文本' : `文本　i = ${i}`
    const before = done ? (starts.length ? '最后一次匹配' : '模式') : `模式　j = ${j}`
    const after = nextI === text.length ? '读完后保留' : fallback || found ? '回退后' : '下一步'
    view.innerHTML = row(caption, text, 0, cursor, keep, nextI) +
      row(before, pattern, offset, cursor, done ? -1 : offset, done ? -1 : i) +
      row(`${after}　j = ${next}`, preview, keep, fallback ? i : -1, keep, nextI)
    view.setAttribute('aria-label', `文本 ${text}，模式 ${pattern}。${done ? '已读完。' :
      `比较文本下标 ${i} 和模式下标 ${j}，之后保留 ${next} 个字符。`}`)

    get('table').innerHTML = `<div><small>下标</small><span>模式</span><b>pi</b></div>` +
      pi.map((v, k) => `<div class="${k === look ? 'kmp-lookup' : ''}"><small>${k}</small><span>${pattern[k]}</span><b>${v}</b></div>`).join('')
    get('table').setAttribute('aria-label', '前缀函数表 ' + pi.join('，') + (look < 0 ? '' : `。查看下标 ${look}`))
    get('hits').textContent = '已找到的起点　' + (starts.join('、') || '无')

    if (done) {
      describe('输出　' + [starts.length, ...starts].join('　'), starts.length ?
        `一共 ${starts.length} 次。第一个数表示次数，后面列出从 0 开始的起点。` : '文本已经读完，没有一次完整匹配。')
    } else if (fallback) {
      const kept = next ? `保留末尾的 ${pattern.slice(0, next)}。` : '这次没能留下字符。'
      describe(`${text[i]} ≠ ${pattern[j]}　查 pi[${look}] = ${next}`,
        kept + `文本停在 ${i}，还用这个 ${text[i]} 和模式下标 ${next} 的 ${pattern[next]} 比。`)
    } else if (found) {
      describe(`在下标 ${i - j} 找到了`,
        `记下起点 ${i} − ${j} = ${i - j}。留下 pi[${look}] = ${next} 个字符，重叠的也能找到。`)
    } else if (kind === 'miss') {
      describe(`${text[i]} ≠ ${pattern[j]}　j 已经是 0`, '没有更短的前缀可试。跳过这个字符，文本下标加 1。')
    } else {
      describe(`${text[i]} = ${pattern[j]}　接上了`, `已匹配 ${next} 个字符。文本下标加 1，匹配长度从 ${j} 增到 ${next}。`)
    }
  }

  render()
  host.append(root)
  return () => {
    events.abort()
    root.remove()
  }
}
