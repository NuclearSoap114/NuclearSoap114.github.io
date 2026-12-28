// Keep the keyboard scope inside the playback controls: cursor keys in
// selectors and editable examples must continue to work as normal.
export function stepKeys(
  group: HTMLElement,
  current: () => number,
  length: () => number,
  go: (to: number) => void,
  options: AddEventListenerOptions
): void {
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', '演算步骤，左右方向键切换，Home 回到开头，End 看结果')
  group.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
    let target: number
    switch (event.key) {
      case 'ArrowLeft': target = current() - 1; break
      case 'ArrowRight': target = current() + 1; break
      case 'Home': target = 0; break
      case 'End': target = length() - 1; break
      default: return
    }
    event.preventDefault()
    go(Math.max(0, Math.min(target, length() - 1)))
  }, options)
}
