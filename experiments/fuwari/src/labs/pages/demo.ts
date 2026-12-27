import './demo.css'

type Policy = 'FIFO' | 'LRU'
type Frame = number | null
type State = {
  frames: Frame[]
  faults: number
  hit: boolean
  out: Frame
  next: Frame
}

const pages = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]

// 固定框号，另用一列页号记录淘汰顺序。只重算选中的前缀，跳步和回退走同一路径。
function replay(policy: Policy, size: number, step: number): State {
  const frames: Frame[] = Array(size).fill(null)
  const order: number[] = []
  let faults = 0
  let hit = false
  let out: Frame = null
  for (const page of pages.slice(0, step)) {
    const index = order.indexOf(page)
    hit = index !== -1
    out = null
    if (hit) {
      if (policy === 'LRU') {
        order.splice(index, 1)
        order.push(page)
      }
    } else {
      faults++
      out = order.length === size ? order.shift() ?? null : null
      frames[frames.indexOf(out)] = page
      order.push(page)
    }
  }
  const next = order.length === size ? order[0] ?? null : null
  return { frames, faults, hit, out, next }
}

// 这组引用串的关键因果。文案与上面的引用串一起维护。
function explain(policy: Policy, step: number, a: State, b: State): string {
  const fifo = policy === 'FIFO'
  const page = pages[step - 1]
  switch (step) {
    case 0: return '两边都从空框开始。点“下一步”装入页 1，也可以点页号跳到那次访问。'
    case 1: case 2: case 3:
      return `页 ${page} 第一次出现，两边都要把它装进空框。即使没换出旧页，也算一次缺页。`
    case 4: return '3 框已满，先换出页 1。4 框还有空位，直接装入页 4。两边都算缺页。'
    case 5: return fifo
      ? '页 1 在 4 框里命中了。FIFO 只看装入时间，页 1 仍在队首，下次缺页就换它。'
      : '页 1 在 4 框里命中了。LRU 记下它刚被用过，最久没用的变成了页 2。'
    case 6: return fifo
      ? '4 框连续命中页 1 和页 2，装入顺序没变。下一步要装页 5，谁会先出去？'
      : '4 框刚用过页 1 和页 2，页 3 从第 3 步起就没再用过。下一步先换它。'
    case 7: return fifo
      ? '4 框里，页 1 虽然第 5 步才用过，却还排在队首。现在装入页 5 得换出它，下一步又得调回来。'
      : '4 框换出最久没用的页 3，保住了刚用过的页 1 和页 2。接下来两步都能命中。'
    case 8: case 9: return fifo
      ? `4 框刚换出页 ${page}，现在得换出页 ${b.out} 来装回它。3 框还留着页 ${page}，直接命中。`
      : `两边都命中页 ${page}，页框里的数没动。LRU 更新了使用顺序，3 框若立刻缺页，会换出页 ${a.next}。`
    case 10: return fifo
      ? '第 8、9 步只有 4 框缺页，抵消了前面省下的两次。这一步两边又各缺一次，仍然打平。'
      : '3 框刚用过页 1 和页 2，先换出页 5。4 框还有更久没用的页 4，先换它。'
    case 11: return fifo
      ? `两边都缺了 ${a.faults} 次。看页 5，3 框还留着它，4 框刚把它换出去。最后一步要访问谁？`
      : '4 框换出的页 5，3 框上一步就换掉了。下一步访问页 5，两边都得重新装入。'
    default: return fifo
      ? `4 框刚换出页 5，这一步又得调回。\n第 5、6 步，4 框少缺 2 次。\n第 8、9、12 步多 3 次，净多 ${b.faults - a.faults} 次。`
      : `两边最后都缺页。第 5、6 步只有 4 框命中，所以这串访问用 LRU 时，4 框少缺 ${a.faults - b.faults} 次。`
  }
}

export function mount(host: HTMLElement): () => void {
  const doc = host.ownerDocument
  const cleanups: (() => void)[] = []
  let policy: Policy = 'FIFO'
  let step = 7

  function add<K extends keyof HTMLElementTagNameMap>(
    parent: HTMLElement, tag: K, name: string, text = ''
  ): HTMLElementTagNameMap[K] {
    const node = doc.createElement(tag)
    node.className = 'pg-' + name
    node.textContent = text
    parent.append(node)
    return node
  }

  const root = add(host, 'div', 'root')
  function button(parent: HTMLElement, name: string, label: string, activate: () => void) {
    const node = add(parent, 'button', name, label)
    node.type = 'button'
    node.addEventListener('click', activate)
    cleanups.push(() => node.removeEventListener('click', activate))
    return node
  }
  const bar = add(root, 'div', 'bar')
  const choice = add(bar, 'div', 'choice')
  choice.setAttribute('role', 'group')
  choice.setAttribute('aria-label', '置换算法')
  const policies = (['FIFO', 'LRU'] as const).map(value => ({
    value,
    node: button(choice, 'policy', value, () => {
      if (policy === value) return
      policy = value
      render()
    })
  }))
  const rule = add(bar, 'div', 'rule')
  const onHit = add(rule, 'span', 'on-hit')
  const onFault = add(rule, 'span', 'on-fault')
  const reset = button(bar, 'reset', '从头', () => go(0))
  reset.setAttribute('aria-label', '从头，回到空页框')

  const strip = add(root, 'div', 'strip')
  const axis = add(strip, 'div', 'axis')
  axis.setAttribute('aria-hidden', 'true')
  for (let row = 0; row < 2; row++) {
    const labels = add(axis, 'div', 'labels')
    add(labels, 'span', 'index', '步')
    add(labels, 'span', 'value', '页')
  }
  const visits = add(strip, 'div', 'visits')
  visits.setAttribute('role', 'toolbar')
  visits.setAttribute('aria-label', '上方是步数，下方是页号。用左右方向键逐步访问，Home 和 End 跳到首末步。')
  const buttons = pages.map((page, i) => {
    const item = button(visits, 'visit', '', () => go(i + 1))
    item.setAttribute('aria-label', `第 ${i + 1} 步，访问页 ${page}`)
    add(item, 'span', 'index', String(i + 1).padStart(2, '0'))
    add(item, 'span', 'value', String(page))
    return item
  })
  function move(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const i = buttons.findIndex(node => node === event.target)
    if (i < 0) return
    const stride = buttons[0]?.offsetTop === buttons[6]?.offsetTop ? 1 : 6
    let to: number
    switch (event.key) {
      case 'Home': to = 0; break
      case 'End': to = pages.length - 1; break
      case 'ArrowLeft': to = i - 1; break
      case 'ArrowRight': to = i + 1; break
      case 'ArrowUp': to = i - stride; break
      case 'ArrowDown': to = i + stride; break
      default: return
    }
    event.preventDefault()
    const target = buttons[to]
    if (target) {
      go(to + 1)
      target.focus()
    }
  }
  visits.addEventListener('keydown', move)
  cleanups.push(() => visits.removeEventListener('keydown', move))

  const nav = add(root, 'div', 'nav')
  const prev = button(nav, 'prev', '上一步', () => go(step - 1))
  const current = add(nav, 'strong', 'current')
  const next = button(nav, 'next', '下一步', () => go(step + 1))

  const panel = add(root, 'div', 'panel')
  const live = add(panel, 'div', 'live')
  live.setAttribute('role', 'status')
  live.setAttribute('aria-atomic', 'true')
  const summary = add(live, 'span', 'sr')
  const pair = add(live, 'div', 'pair')
  function lane(size: number) {
    const track = add(pair, 'div', 'lane')
    const header = add(track, 'div', 'header')
    add(header, 'strong', 'capacity', size + ' 框')
    const count = add(header, 'span', 'count')
    add(count, 'span', 'caption', '累计缺页')
    const total = add(count, 'b', 'total')
    add(count, 'span', 'unit', '次')
    const rack = add(track, 'div', 'rack')
    rack.setAttribute('role', 'img')
    const slots = Array.from({ length: size }, () => add(rack, 'span', 'slot'))
    const event = add(track, 'div', 'event')
    const result = add(event, 'b', 'result')
    const action = add(event, 'span', 'action')
    return (state: State) => {
      total.textContent = String(state.faults)
      const contents = state.frames.map(page => page ?? '空').join('、')
      const nextOut = state.next === null ? '' : '，若立刻缺页，会换出页 ' + state.next
      rack.setAttribute('aria-label', '按框号依次为 ' + contents + nextOut)
      slots.forEach((slot, i) => {
        const page = state.frames[i] ?? null
        slot.textContent = page === null ? '–' : String(page)
        slot.classList.toggle('pg-target', page !== null && page === state.next)
        slot.classList.toggle('pg-active', page === pages[step - 1])
      })
      result.textContent = step === 0 ? '空框' : state.hit ? '命中' : '缺页'
      result.classList.toggle('pg-fault', step > 0 && !state.hit)
      action.textContent = step === 0 ? '等待访问' : state.hit ? '不换出'
        : state.out === null ? '填空框' : '换出 ' + state.out
    }
  }
  const three = lane(3)
  const four = lane(4)
  const legend = add(panel, 'div', 'legend')
  legend.setAttribute('aria-hidden', 'true')
  const note = add(panel, 'div', 'note')
  function go(index: number) {
    if (index === step || index < 0 || index > pages.length) return
    step = index
    render()
  }
  function render() {
    for (const { node, value } of policies) node.setAttribute('aria-pressed', String(value === policy))
    onHit.textContent = policy === 'FIFO' ? '命中不重排' : '命中更新顺序'
    onFault.textContent = policy === 'FIFO' ? '先换最早装入的页' : '先换最久没用的页'
    reset.setAttribute('aria-disabled', String(step === 0))
    prev.setAttribute('aria-disabled', String(step === 0))
    next.setAttribute('aria-disabled', String(step === pages.length))
    buttons.forEach((node, i) => {
      node.tabIndex = i + 1 === Math.max(step, 1) ? 0 : -1
      if (step === i + 1) node.setAttribute('aria-current', 'step')
      else node.removeAttribute('aria-current')
    })
    current.textContent = step === 0 ? '第 0 步 · 空框' : `第 ${step} 步 · 访问页 ${pages[step - 1]}`
    summary.textContent = policy + '，' + current.textContent + '。'
    const a = replay(policy, 3, step)
    const b = replay(policy, 4, step)
    three(a)
    four(b)
    legend.textContent = '按框号从左到右排列' + (a.next === null ? '，短横线表示空框' : '　▲ 此刻缺页会换出')
    note.textContent = explain(policy, step, a, b)
  }
  render()
  return () => {
    for (const cleanup of cleanups.splice(0)) cleanup()
    root.remove()
  }
}
