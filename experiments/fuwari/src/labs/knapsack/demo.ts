import './demo.css'
import { stepKeys } from '../step-keys'

const weight = 2, value = 3
const show = (x: number) => Number.isFinite(x) ? String(x) : '—'
type Frame = { j: number; before: number[]; after: number[] }

// 只用一个数组作转移。快照供读者回看，计算下一格时不读取快照。
function trace(cap: number, forward: boolean, exact: boolean) {
  const dp: number[] = Array(cap + 1).fill(exact ? -Infinity : 0)
  dp[0] = 0
  const frames: Frame[] = [{ j: -1, before: dp.slice(), after: dp.slice() }]
  const first = forward ? weight : cap
  for (let j = first; weight <= j && j <= cap; j += forward ? 1 : -1) {
    const before = dp.slice(), source = dp[j - weight]!
    if (Number.isFinite(source)) dp[j] = Math.max(dp[j]!, source + value)
    frames.push({ j, before, after: dp.slice() })
  }
  frames.push({ j: -1, before: dp.slice(), after: dp.slice() })
  return frames
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'knapsack-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.knapsack-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }

  root.innerHTML = `
    <div class="knapsack-input">
      <b>每件重 2，值 3</b>
      <label>容量<input type="range" min="0" max="6" step="1" value="4"><strong>4</strong></label>
    </div>
    <div class="knapsack-options">
      <div class="knapsack-choice knapsack-order" role="group" aria-label="选择扫描方向"></div>
      <div class="knapsack-choice knapsack-goal" role="group" aria-label="是否要求恰好装满"></div>
    </div>
    <div>
      <div class="knapsack-caption"><b></b><span>— 表示凑不出</span></div>
      <div class="knapsack-grid" role="img"></div>
    </div>
    <div class="knapsack-sum"><span></span><b></b></div>
    <div class="knapsack-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="knapsack-nav"></div>`
  let cap = 4, forward = false, exact = false, step = 1
  let frames = trace(cap, forward, exact)
  const slider = root.querySelector('input')!
  slider.addEventListener('input', () => {
    cap = slider.valueAsNumber
    recalculate(cap)
  }, options)
  const orders = ['倒序 · 限一件', '正序 · 可重复'].map((name, i) => button(get('order'), name, () => {
    forward = Boolean(i)
    recalculate(frames[step]!.j)
  }))
  const goals = ['允许剩余', '必须装满'].map((name, i) => button(get('goal'), name, () => {
    exact = Boolean(i)
    recalculate(frames[step]!.j)
  }))
  // 转换方向后仍旧看同一个 j，便于比较它读到的是初值还是本轮新值。
  function recalculate(target: number) {
    const done = step === frames.length - 1
    frames = trace(cap, forward, exact)
    const match = frames.findIndex(f => f.j === target)
    step = step === 0 ? 0 : done || match < 0 ? frames.length - 1 : match
    render()
  }
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'knapsack-progress'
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
    const { j, before, after } = frames[step]!
    const from = j - weight, done = step === frames.length - 1
    orders.forEach((node, i) => node.setAttribute('aria-pressed', String(i === Number(forward))))
    goals.forEach((node, i) => node.setAttribute('aria-pressed', String(i === Number(exact))))
    get('input').querySelector('strong')!.textContent = String(cap)
    const order = frames.filter(f => f.j >= 0).map(f => f.j).join(' → ')
    get('caption').querySelector('b')!.textContent = order || '容量小于物重'
    const grid = get('grid')
    grid.style.setProperty('--size', String(cap + 1))
    function row(label: string, dp: number[], focus: number, kind: string) {
      return `<div class="knapsack-row"><span>${label}</span>${dp.map((x, k) =>
        `<b class="${k === focus ? 'knapsack-' + kind : ''}">${show(x)}</b>`).join('')}</div>`
    }
    const action = Number.isFinite(before[from]) ? '写' : '试'
    const markers = before.map((_, k) => `<span>${k === from ? '读' : k === j ? action : ''}</span>`).join('')
    grid.innerHTML = row('容量', before.map((_, k) => k), -1, '') +
      row(done ? '初值' : '更新前', done ? frames[0]!.after : before, from, 'read') +
      row(done ? '结果' : '更新后', after, j, 'write') +
      `<div class="knapsack-row knapsack-marks"><span></span>${markers}</div>`
    const spoken = (a: number[]) => a.map(v => Number.isFinite(v) ? v : '不可达').join('，')
    grid.setAttribute('aria-label', `容量从 0 到 ${cap}。${done ? '初值 ' + spoken(frames[0]!.after) :
      '更新前 ' + spoken(before)}。${j >= 0 ? `读容量 ${from} 的值，尝试更新容量 ${j} 的值。` : ''}当前 ${spoken(after)}。`)
    const now = after[cap]!, possible = Number.isFinite(now)
    get('sum').querySelector('span')!.textContent = `容量 ${cap}　${done ? '最终价值' : '当前价值'}`
    get('sum').querySelector('b')!.textContent = possible ? String(now) : done ? '无解' : '还凑不出'

    if (!step) {
      describe('先看空背包', exact ? '只有重量 0 可以凑出，价值为 0。其余格先标上横线。' :
        '可以剩空间。什么也不拿，任意容量都可得到价值 0。')
    } else if (done) {
      const no = forward ? '重量只能是 2 的倍数，这个容量装不满。' :
        '可以不拿，最多拿一件，重量只能是 0 或 2。这个容量装不满。'
      const count = now / value
      const yes = now === 0 ? '什么都不拿，价值为 0。' :
        `拿 ${count} 件，重 ${count * weight}，还剩 ${cap - count * weight} 格空间。`
      describe(possible ? `最大价值为 ${now}` : '无法恰好装满', possible ? yes : no)
    } else {
      const source = before[from]!
      const used = frames.slice(1, step).some(f => f.j === from)
      if (!Number.isFinite(source)) {
        describe(`跳过 dp[${j}]`, `dp[${from}] 还凑不出，不能往横线上加 3。这一格保留原值。`)
      } else {
        const how = used ? `正序已算过 dp[${from}]，可以在原来的 ${source / value} 件上再拿一件。` :
          from >= weight ? `倒序还没动过 dp[${from}]。从初值出发，只拿到一件。` :
            `dp[${from}] 只能放空背包，从这里开始拿第一件。`
        describe(`dp[${j}] ← ${source} + ${value} = ${after[j]}`, how)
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
