import './demo.css'
import { stepKeys } from '../step-keys'

const positions = [5, 4, 3, 2, 1]
const weight = (k: number) => 2 ** (k - 1)
const digits = (x: number) => x.toString(2).padStart(5, '0')
type Mode = 'bit' | 'tail' | 'xor'
const modes: Mode[] = ['bit', 'tail', 'xor']
type Frame = {
  kind: 'start' | 'shift' | 'mask' | 'apply' | 'undo'
  amount: number
  a: number
  b: number
  result: number
}

// 只演示 0 到 31 的非负整数，k 从右数，最右是第 1 位。
function trace(x: number, k: number, mode: Mode): Frame[] {
  const w = weight(k)
  const frames: Frame[] = [{ kind: 'start', amount: 0, a: x, b: w, result: x & w }]
  if (mode === 'bit') {
    for (let t = 1; t < k; t++) {
      frames.push({ kind: 'shift', amount: t, a: x, b: x >>> (t - 1), result: x >>> t })
    }
    const moved = x >>> (k - 1)
    frames.push({ kind: 'apply', amount: k - 1, a: moved, b: 1, result: moved & 1 })
  } else {
    let mask = 0
    for (let i = 1; i <= k; i++) {
      // 在原掩码左边再添一个 1，得到 2^i - 1。
      const next = (1 << i) - 1
      frames.push({ kind: 'mask', amount: i, a: mask, b: weight(i), result: next })
      mask = next
    }
    const result = mode === 'tail' ? x & mask : x ^ mask
    frames.push({ kind: 'apply', amount: k, a: x, b: mask, result })
    if (mode === 'xor') frames.push({ kind: 'undo', amount: k, a: result, b: mask, result: result ^ mask })
  }
  return frames
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement('div')
  root.className = 'bits-lesson'
  root.lang = 'zh-CN'
  const events = new AbortController()
  const options = { signal: events.signal }
  const get = (name: string) => root.querySelector<HTMLElement>('.bits-' + name)!
  function button(parent: HTMLElement, text: string, action: () => void) {
    const node = host.ownerDocument.createElement('button')
    node.type = 'button'
    node.textContent = text
    node.addEventListener('click', action, options)
    parent.append(node)
    return node
  }
  root.innerHTML = `
    <div class="bits-caption"><b></b><span>点数字切换 0 和 1</span></div>
    <div class="bits-number" role="group" aria-label="从右数，第 1 位在最右边。点任一位翻转，最下面是位权。"></div>
    <div class="bits-settings">
      <label>从右数<input type="range" min="1" max="5" step="1" value="3" aria-label="从右边数到第几位"><b></b></label>
    </div>
    <div class="bits-choice" role="group" aria-label="选择计算方法"></div>
    <div class="bits-grid" role="img"></div>
    <div class="bits-formula"></div>
    <div class="bits-note" role="status" aria-atomic="true"><b></b><span></span></div>
    <div class="bits-nav"></div>`
  let x = 22, k = 3, mode: Mode = 'bit'
  let frames = trace(x, k, mode)
  let step = frames.length - 1
  const switches = positions.map(pos => {
    const node = button(get('number'), '', () => {
      x ^= weight(pos)
      recalculate()
    })
    node.innerHTML = `<span>第 ${pos} 位</span><b></b><small>权 ${weight(pos)}</small>`
    return node
  })
  const slider = root.querySelector('input')!
  slider.addEventListener('input', () => {
    k = slider.valueAsNumber
    recalculate()
  }, options)
  const restore = button(get('settings'), '还原 22', () => {
    if (x === 22) return
    x = 22
    recalculate()
  })
  const actions = ['取第 k 位', '取末 k 位', '翻末 k 位'].map((label, index) =>
    button(get('choice'), label, () => {
      mode = modes[index]!
      recalculate()
    }))
  function recalculate() {
    frames = trace(x, k, mode)
    // 先展示一次运算的答案。按“上一步”看它如何形成，异或还能再走一步复原。
    step = frames.findIndex(f => f.kind === 'apply')
    render()
  }
  const nav = get('nav')
  const reset = button(nav, '重置', () => move(0))
  const progress = host.ownerDocument.createElement('span')
  progress.className = 'bits-progress'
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
    get('caption').querySelector('b')!.textContent = `x = ${x}`
    get('settings').querySelector('b')!.textContent = String(k)
    restore.setAttribute('aria-disabled', String(x === 22))
    actions.forEach((node, j) => node.setAttribute('aria-pressed', String(modes[j] === mode)))
    switches.forEach((node, i) => {
      const pos = positions[i]!, v = (x >>> (pos - 1)) & 1
      node.querySelector('b')!.textContent = String(v)
      node.setAttribute('aria-pressed', String(v === 1))
      node.setAttribute('aria-label', `右数第 ${pos} 位，值 ${v}，位权 ${weight(pos)}，按下切换`)
      node.classList.toggle('bits-mark', mode === 'bit' ? pos === k : pos <= k)
    })
    const { kind, a, b, result, amount } = frames[step]!
    const lines: string[] = []
    const spoken: string[] = []
    function row(name: string, number: number, mark: number) {
      const cells = positions.map(pos => `<b class="${mark & weight(pos) ? 'bits-lit' : ''}">${(number >>> (pos - 1)) & 1}</b>`)
      lines.push(`<div class="bits-row"><span>${name}</span>${cells.join('')}</div>`)
      spoken.push(name + ' ' + digits(number).split('').join(' '))
    }
    const formula = get('formula')
    if (kind === 'start') {
      row('原数', a, b)
      row('位权', b, b)
      row('贡献', result, b)
      const parts = positions.map(weight).filter(v => x & v)
      formula.textContent = `${x} = ${parts.join(' + ') || '0'}`
      describe(`第 ${k} 位的位权是 2${['⁰', '¹', '²', '³', '⁴'][k - 1]} = ${b}`,
        `最右一位的位权是 1，每往左一格就翻倍。这里的 ${result ? 1 : 0} 代表 ${result}。`)
    } else if (kind === 'shift') {
      row('原数', a, weight(k))
      row('移前', b, weight(k - amount + 1))
      row('移后', result, weight(k - amount))
      formula.textContent = `${x} >> ${amount} = ${result}`
      describe(`向右挪了 ${amount} 格`, amount === k - 1 ? '要看的那一位刚好到了最右边。下一步只留下这位。' :
        `原来第 ${k} 位到了第 ${k - amount} 位。再挪 ${k - amount - 1} 格就到最右边。`)
    } else if (kind === 'mask') {
      row('已有', a, a)
      row('补上', b, b)
      row('掩码', result, result)
      formula.textContent = `(1u << ${amount}) − 1 = ${result}`
      describe(`从右边填上 ${amount} 个 1`, `这一格权重是 ${b}。原先的 ${a} 加上 ${b}，得到 ${result}。有 1 的位置就是要操作的位。`)
    } else if (mode === 'bit') {
      row(k === 1 ? '原数' : '移后', a, 1)
      row('与 1', b, 1)
      row('结果', result, 1)
      formula.textContent = `(${x} >> ${amount}) & 1u = ${result}`
      describe(`第 ${k} 位是 ${result}`, k === 1 ? '这一位已经在最右边，无需移动。与 1 做按位与，其余位都清零。' :
        `右移 ${k} − 1 = ${amount} 格，再和 1 做按位与。只有最右边一位能留下。`)
    } else {
      const tail = mode === 'tail'
      row(kind === 'undo' ? '翻后' : '原数', a, b)
      row(tail ? '按位与' : '异或', b, b)
      row('结果', result, b)
      formula.textContent = `${a} ${tail ? '&' : '^'} ${b} = ${result}`
      if (tail) {
        describe(`留下末 ${k} 位，得到 ${result}`, `两个数同一位都是 1，结果才是 1。掩码 ${digits(b)} 把其余位清零。`)
      } else if (kind === 'undo') {
        describe(`又回到了 ${result}`, '同一个掩码再翻一次，每一位都变回原来的样子。')
      } else {
        describe(`末 ${k} 位翻转，得到 ${result}`, '掩码中写 1 的位置，0 变 1，1 变 0。点下一步，用同一个掩码再翻一次。')
      }
    }
    get('grid').innerHTML = lines.join('')
    get('grid').setAttribute('aria-label', spoken.join('。'))
  }

  render()
  host.append(root)
  return () => {
    events.abort()
    root.remove()
  }
}
