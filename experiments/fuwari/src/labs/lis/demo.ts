import './demo.css'
import { stepKeys } from '../step-keys'

const samples = [
  { name: '正文序列', values: [3, 5, 8, 1, 6, 7] },
  { name: '把 1 改成 5', values: [3, 5, 8, 5, 6, 7] },
  { name: '三个 2', values: [2, 2, 2] },
]
type Frame = { ends: number[]; slot: number }

// 每格存原数组的下标。更新末尾时，把当时的前驱另记下来，后续替换不会改动旧链。
function trace(values: number[], allowEqual: boolean) {
  const ends: number[] = [], previous: number[] = []
  const frames: Frame[] = [{ ends: [], slot: -1 }]
  values.forEach((x, i) => {
    let l = 0, r = ends.length
    while (l < r) {
      const mid = Math.floor((l + r) / 2)
      const value = values[ends[mid]!]!
      if (value < x || (allowEqual && value === x)) l = mid + 1
      else r = mid
    }
    previous[i] = l ? ends[l - 1]! : -1
    ends[l] = i
    frames.push({ ends: ends.slice(), slot: l })
  })
  function chain(last: number) {
    const result: number[] = []
    for (let i = last; i >= 0; i = previous[i]!) result.push(i)
    return result.reverse()
  }
  return { frames, chain }
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'lis-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.lis-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }

  root.innerHTML = `
    <div class="lis-options">
      <div class="lis-choice lis-samples" role="group" aria-label="选择输入序列"></div>
      <div class="lis-choice lis-rules" role="group" aria-label="选择相邻两项的关系"></div>
    </div>
    <div class="lis-figure">
      <div class="lis-caption">原序列<span></span></div>
      <div class="lis-values" role="img"></div>
    </div>
    <div>
      <div class="lis-caption">最小末尾表<span>点一格，找出它的来路</span></div>
      <div class="lis-tails" role="group" aria-label="按长度查看一条真实子序列">
        <span>还没读入数字</span>
      </div>
    </div>
    <div class="lis-proof"><span></span><b></b></div>
    <div class="lis-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="lis-nav"></div>`
  let example = 0, allowEqual = false, step = 4
  let values = samples[example]!.values
  let { frames, chain } = trace(values, allowEqual)
  const choices = samples.map(({ name }, i) => button(get('samples'), name, () => {
    if (i === example) return
    example = i
    recalculate()
  }))
  const modes = ['严格上升', '允许相等'].map((name, i) => button(get('rules'), name, () => {
    if (allowEqual === Boolean(i)) return
    allowEqual = Boolean(i)
    recalculate()
  }))
  function recalculate() {
    const finished = step === values.length
    values = samples[example]!.values
    ;({ frames, chain } = trace(values, allowEqual))
    step = finished ? values.length : Math.min(step, values.length)
    render()
  }
  const cells = Array.from({ length: Math.max(...samples.map(s => s.values.length)) }, (_, k) => {
    const cell = button(get('tails'), '', () => render(k))
    cell.innerHTML = `<span>长 ${k + 1}</span><b></b>`
    return cell
  })
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'lis-progress'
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

  function render(chosen?: number) {
    const { ends, slot } = frames[step]!
    const length = ends.length
    const selected = chosen ?? length - 1
    const path = length ? chain(ends[selected]!) : []
    const sequence = path.map(i => values[i]).join(' → ')
    choices.forEach((node, i) => node.setAttribute('aria-pressed', String(i === example)))
    modes.forEach((node, i) => node.setAttribute('aria-pressed', String(Boolean(i) === allowEqual)))
    get('caption').querySelector('span')!.textContent = step ? `读到第 ${step} 项` : '从左往右读'
    const row = get('values')
    row.innerHTML = values.map((x, i) => `<div class="${path.includes(i) ? 'lis-on' : ''} ${i === step - 1 ? 'lis-current' : ''} ${i >= step ? 'lis-wait' : ''}">
      <span>${i + 1}</span><b>${x}</b></div>`).join('')
    row.setAttribute('aria-label', `原序列 ${values.join('，')}。已读 ${step} 项。${path.length ?
      '选中第 ' + path.map(i => i + 1).join('、') + ' 项。' : ''}`)
    get('tails').querySelector('span')!.hidden = length > 0
    cells.forEach((node, k) => {
      node.hidden = k >= length
      if (node.hidden) return
      const pos = ends[k]!
      node.setAttribute('aria-pressed', String(k === selected))
      node.setAttribute('aria-label', `长度 ${k + 1}，最小末尾 ${values[pos]}，来自第 ${pos + 1} 项`)
      node.querySelector('b')!.textContent = String(values[pos])
    })
    get('proof').querySelector('span')!.textContent = path.length ? `能取 ${path.length} 项` : '从空表开始'
    get('proof').querySelector('b')!.textContent = sequence
    if (!step) {
      describe('最长长度为 0', '读进一个数，就找它能接上的最长子序列。上排小字是它在原序列里的位置。')
      return
    }
    if (chosen !== undefined) {
      const order = path.map(i => i + 1).join('、')
      describe(`长度 ${path.length} 的一条取法`,
        `取第 ${order} 项。末尾是 ${values[ends[selected]!]}，往前找要看当时接的是谁。`)
      return
    }
    const x = values[step - 1]!
    const old = frames[step - 1]!.ends[slot]
    const backwards = ends.findIndex((pos, k) => k > 0 && pos < ends[k - 1]!)
    const change = old === undefined ? `${x} 能接在最后，再添一格。` :
      values[old] === x ? `遇到同一个 ${x}，只换末尾的位置，长度不增加。` :
        `把长度 ${slot + 1} 的末尾从 ${values[old]} 换成 ${x}。`
    if (step === values.length) {
      const reason = backwards > 0 ?
        `表里的 ${values[ends[backwards - 1]!]} 出现在 ${values[ends[backwards]!]} 后面。整张表不能照抄，看上排选中的数。` :
        example === 2 ? (allowEqual ? '允许接在相等的数后面，三个 2 都能留下。' : '相同的 2 只能替换原来那一格。试试允许相等。') :
          change + '每格都能点开查看对应取法。'
      describe(`最长长度为 ${length}`, reason)
    } else if (step === 1) {
      describe(`先收下 ${x}`, '它自己就能组成长度 1。表的每一格只记这个长度能做到的最小末尾。')
    } else {
      const rule = allowEqual ? '大于' : '不小于'
      const hint = old === undefined ? '它能接在最大的末尾后。' : `第一个${rule} ${x} 的数在第 ${slot + 1} 格。`
      describe(`读到 ${x}，更新第 ${slot + 1} 格`, backwards > 0 && slot === 0 ?
        change + `第 2 格的 ${values[ends[1]!]} 出现得早，接不到 ${x} 后。` : hint + change)
    }
  }

  render()
  host.append(root)
  return () => {
    events.abort()
    root.remove()
  }
}
