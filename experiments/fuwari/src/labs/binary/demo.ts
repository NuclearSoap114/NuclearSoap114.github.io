import './demo.css'
import { stepKeys } from '../step-keys'

const books = [2, 3, 3, 3, 8]
const queries = [3, 4, 9, 1]
type Frame = { l: number; r: number; mid: number; movesLeftEnd: boolean }

// 每一帧保留比较之前的区间。最后只剩一个缝，不能再去读 a[n]。
function trace(a: number[], x: number, after: boolean): Frame[] {
  const result: Frame[] = []
  let l = 0, r = a.length
  while (l < r) {
    const mid = l + Math.floor((r - l) / 2)
    const movesLeftEnd = after ? a[mid]! <= x : a[mid]! < x
    result.push({ l, r, mid, movesLeftEnd })
    if (movesLeftEnd) l = mid + 1
    else r = mid
  }
  result.push({ l, r, mid: -1, movesLeftEnd: false })
  return result
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'binary-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.binary-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }
  root.innerHTML = `
    <div class="binary-settings">
      <div class="binary-choice binary-query" role="group" aria-label="选择新书厚度"><span>厚度</span></div>
      <div class="binary-choice binary-mode" role="group" aria-label="插在同厚的书之前或之后"></div>
    </div>
    <div class="binary-read"><span></span><b></b></div>
    <div class="binary-shelf" role="img">
      <div class="binary-marks"><span></span><span></span></div>
      <div class="binary-row"></div>
    </div>
    <div class="binary-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="binary-nav"></div>`
  let x = queries[0]!, after = false, step = 0
  let frames = trace(books, x, after)
  const targets = queries.map(value => button(get('query'), String(value), () => {
    if (x === value) return
    x = value
    frames = trace(books, x, after)
    step = 0
    render()
  }))
  const modes = ['插在同厚之前', '插在同厚之后'].map((name, i) => button(get('mode'), name, () => {
    if (after === Boolean(i)) return
    const done = step === frames.length - 1
    after = Boolean(i)
    frames = trace(books, x, after)
    step = done ? frames.length - 1 : Math.min(step, frames.length - 1)
    render()
  }))
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'binary-progress'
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
    const { l, r, mid, movesLeftEnd } = frames[step]!
    const done = l === r
    const test = after ? '≤' : '<'
    const other = after ? '>' : '≥'
    targets.forEach((node, i) => node.setAttribute('aria-pressed', String(queries[i] === x)))
    modes.forEach((node, i) => node.setAttribute('aria-pressed', String(after === Boolean(i))))
    get('read').querySelector('span')!.textContent = done ? '两端会合' : `未查区间  [${l}, ${r})`
    get('read').querySelector('b')!.textContent = done ? `l = r = ${l}` : `mid = ${mid}`
    const marks = get('marks').querySelectorAll('span')
    ;[l, r].forEach((index, i) => {
      const edge = marks[i]!
      edge.style.left = (index / books.length * 100) + '%'
      edge.dataset.align = index === 0 ? 'start' : index === books.length ? 'end' : 'inside'
      edge.textContent = done ? '插这里' : (i ? '右 r' : '左 l')
      edge.hidden = done && i === 1
    })
    get('shelf').classList.toggle('binary-found', done)
    const labels: string[] = []
    get('row').innerHTML = books.map((value, i) => {
      const side = i < l ? 'left' : i >= r ? 'right' : 'open'
      const label = side === 'left' ? test + ' ' + x : side === 'right' ? other + ' ' + x :
        i === mid ? '中点' : '待查'
      labels.push(`下标 ${i} 厚 ${value}，${label}`)
      return `<div data-side="${side}" class="${i === mid ? 'binary-mid' : ''}">
        <small>${i}</small><strong>${value}</strong><span>${label}</span></div>`
    }).join('')
    get('shelf').setAttribute('aria-label', labels.join('。') + `。左端 ${l}，右端 ${r}。`)
    if (done) {
      const where = l === 0 ? '放在最前面。' : l === books.length ? '放在末尾。下标 5 是缝，不能读 a[5]。' :
        `插到下标 ${l} 的书前面。`
      const same = books.filter(value => value === x).length
      const compare = same ? `同厚的 ${same} 本${after ? '也' : '不'}算在前面。` : '没有同厚的书，两种规则结果相同。'
      describe(`前面留 ${l} 本`, where + compare)
      return
    }
    const value = books[mid]!
    const formula = `a[${mid}] = ${value} ${movesLeftEnd ? test : other} ${x}`
    const equal = value === x ? (after ? '同厚的也要排在新书前。' : '相等了，还要往左找。') : ''
    const text = movesLeftEnd ? `把左端移到 ${mid} + 1，下一段是 [${mid + 1}, ${r})。` :
      `保留下标 ${mid} 前的缝，下一段是 [${l}, ${mid})。`
    describe(formula, equal + text)
  }

  render()
  host.append(root)
  return () => {
    events.abort()
    root.remove()
  }
}
