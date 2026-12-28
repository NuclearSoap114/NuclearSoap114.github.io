import './demo.css'
import { stepKeys } from '../step-keys'

const numbers = [5, -3, 4, 1, -2]
const show = (v: number) => String(v).replace('-', '−')
const term = (v: number) => v < 0 ? `(${show(v)})` : show(v)
type Frame = { kind: 'build' | 'take' | 'cut'; end: number }

// a 从第 1 项开始编号，p[0] 放在第一项之前的空隙里。
function trace(a: number[], left: number, right: number, mistake: boolean) {
  const p = [0]
  const frames: Frame[] = [{ kind: 'build', end: 0 }]
  for (let i = 1; i <= a.length; i++) {
    p.push(p[i - 1]! + a[i - 1]!)
    frames.push({ kind: 'build', end: i })
  }
  frames.push({ kind: 'take', end: right }, { kind: 'cut', end: right })
  const cut = mistake ? left : left - 1
  return { p, frames, cut, result: p[right]! - p[cut]!, correct: p[right]! - p[left - 1]! }
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'prefix-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.prefix-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }
  root.innerHTML = `
    <div class="prefix-controls">
      <label>左端 l<select aria-label="左端点，从第几项开始"></select></label>
      <label>右端 r<select aria-label="右端点，到第几项结束"></select></label>
    </div>
    <div class="prefix-picture" role="img">
      <div class="prefix-caption">原数<span></span></div>
      <div class="prefix-values"></div>
      <div class="prefix-ticks"></div>
      <div class="prefix-totals"></div>
    </div>
    <div class="prefix-equation"><span></span><b></b></div>
    <div class="prefix-choice" role="group" aria-label="比较减到左端之前和多减一项"></div>
    <div class="prefix-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="prefix-nav"></div>`
  let left = 2, right = 4, mistake = false
  let { p, frames, cut, result, correct } = trace(numbers, left, right, mistake)
  let step = frames.length - 1
  const picks = root.querySelectorAll('select')
  picks.forEach((pick, side) => {
    numbers.forEach((_, k) => {
      const option = host.ownerDocument.createElement('option')
      option.value = String(k + 1)
      option.textContent = `第 ${k + 1} 项`
      pick.append(option)
    })
    pick.addEventListener('change', () => {
      const value = Number(pick.value)
      if (side === 0) {
        left = value
        right = Math.max(right, left)
      } else {
        right = value
        left = Math.min(left, right)
      }
      recalculate()
    }, options)
  })
  const modes = ['保留左端点', '试试多减一项'].map((name, i) => button(get('choice'), name, () => {
    mistake = Boolean(i)
    recalculate()
  }))
  function recalculate() {
    ;({ p, frames, cut, result, correct } = trace(numbers, left, right, mistake))
    step = frames.length - 1
    render()
  }
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'prefix-progress'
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
    const { kind, end } = frames[step]!
    const build = kind === 'build', subtract = kind === 'cut'
    picks[0]!.value = String(left)
    picks[1]!.value = String(right)
    modes.forEach((node, i) => node.setAttribute('aria-pressed', String(i === Number(mistake))))
    get('caption').querySelector('span')!.textContent = build ? `已加 ${end} 项` :
      subtract ? `查询 [${left}, ${right}]` : `先取前 ${right} 项`

    const spoken: string[] = []
    get('values').innerHTML = numbers.map((x, k) => {
      const i = k + 1
      const state = i > end ? 'out' : subtract && i <= cut ? mistake && i === left ? 'lost' : 'remove' : 'keep'
      const label = state === 'lost' ? '误减' : state === 'remove' ? '减去' : state === 'keep' ? '保留' : '未选'
      spoken.push(`第 ${i} 项 ${show(x)}，${label}`)
      return `<div class="prefix-${state}"><span>第 ${i} 项</span><b>${show(x)}</b></div>`
    }).join('')
    // 前缀值在两个原数的分界上，p[0] 和 p[n] 对准最左、最右两条边。
    get('ticks').innerHTML = p.map((_, i) => {
      const mark = subtract && i === cut ? 'minus' : i === end ? 'plus' : ''
      return `<span class="${mark ? 'prefix-' + mark : ''}"></span>`
    }).join('')
    get('totals').innerHTML = p.map((v, i) => {
      const visible = !build || i <= end
      const add = i === end, minus = subtract && i === cut
      const state = minus ? 'minus' : add ? 'plus' : ''
      const sign = add && minus ? '同格' : minus ? '减去' : add ? build ? '当前' : '取到' : i === 0 ? '空' : ''
      return `<div class="${state ? 'prefix-' + state : ''}"><span>p[${i}]</span>
        <b>${visible ? show(v) : '·'}</b><small>${sign}</small></div>`
    }).join('')
    get('picture').setAttribute('aria-label', spoken.join('。') + '。从空前缀开始，已知前缀和 ' +
      p.slice(0, build ? end + 1 : p.length).join('、') + '。')
    const formula = get('equation')
    formula.classList.toggle('prefix-error', subtract && mistake)
    const title = formula.querySelector('span')!, math = formula.querySelector('b')!
    if (build) {
      title.textContent = `p[${end}]`
      math.textContent = end ? `${show(p[end - 1]!)} + ${term(numbers[end - 1]!)} = ${show(p[end]!)}` : '0'
      if (!end) describe('第一项前面也留一格', '一个数都没加时，和是 0。把这个空前缀放在最左端，记作 p[0]。')
      else describe(`加到第 ${end} 项`, `拿前 ${end - 1} 项的和，再加上 ${show(numbers[end - 1]!)}。把 ${show(p[end]!)} 记在第 ${end} 项的右边。`)
      return
    }
    if (!subtract) {
      title.textContent = `p[${right}]`
      math.textContent = show(p[right]!)
      describe(`先取前 ${right} 项`, left === 1 ? '从第一项开始，要去掉的是空前缀。' :
        `这段多算了前 ${left - 1} 项。接下来要减到第 ${left} 项之前。`)
      return
    }
    title.textContent = `p[${right}] − p[${cut}]`
    math.textContent = `${show(p[right]!)} − ${term(p[cut]!)} = ${show(result)}`
    if (mistake) {
      const why = left === right ? '减掉的是同一格，连唯一的一项也丢了。' :
        numbers[left - 1]! < 0 ? `减去 ${show(numbers[left - 1]!)} 等于加 ${-numbers[left - 1]!}，结果反而更大。` :
          `多减了第 ${left} 项的 ${show(numbers[left - 1]!)}。`
      describe(`错在减掉了左端点`, why + `正确的和是 ${show(correct)}。`)
    } else if (left === 1) {
      describe('从第一项开始，减去 0', '左端之前没有数。最左边的 p[0] 正好派上用场，右端的和全部留下。')
    } else if (left === right) {
      describe(`只留下第 ${left} 项`, `减去它前面那一格，得到原数 ${show(result)}。试试多减一项会丢掉什么。`)
    } else {
      describe(`留下第 ${left} 项到第 ${right} 项`, `第 ${left} 项也要算，减到第 ${left - 1} 项就停。试试多减一项，看看少了谁。`)
    }
  }

  render()
  host.append(root)
  return () => {
    events.abort()
    root.remove()
  }
}
