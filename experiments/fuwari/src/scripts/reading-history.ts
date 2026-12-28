// View state is optional. Some browsers temporarily refuse history updates
// after rapid input. Reading, closing a dialog and following a link must work.
export function rememberView(state: unknown, url?: string) {
  try {
    history.replaceState(state, '', url)
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error
  }
}

export function pushView(state: unknown, url: string) {
  try {
    history.pushState(state, '', url)
    return true
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error
    location.assign(url)
    return false
  }
}
