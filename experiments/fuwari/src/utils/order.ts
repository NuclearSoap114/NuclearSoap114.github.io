// Kahn's algorithm in batches. A group only contains nodes which were ready
// together. A stable order inside a group is for display, never a new edge.
type Dependencies = { id: string; needs: Record<string, string> }
export function levels<T extends Dependencies>(lessons: readonly T[]): T[][] {
  const lookup = new Map<string, T>()
  const after = new Map<string, T[]>()
  const remaining = new Map<T, number>()
  for (const item of lessons) {
    if (lookup.has(item.id)) throw new Error('Duplicate lesson ' + item.id)
    lookup.set(item.id, item)
    after.set(item.id, [])
  }
  for (const item of lessons) {
    const links = Object.entries(item.needs)
    remaining.set(item, links.length)
    for (const [id, reason] of links) {
      const targets = after.get(id)
      if (!targets) throw new Error('Missing prerequisite ' + id + ' of ' + item.id)
      if (!reason.trim()) throw new Error('Explain ' + id + ' → ' + item.id)
      targets.push(item)
    }
  }
  let ready = lessons.filter(n => !remaining.get(n))
  const groups: T[][] = []
  let visited = 0
  while (ready.length) {
    groups.push(ready)
    visited += ready.length
    const next: T[] = []
    for (const n of ready) {
      for (const child of after.get(n.id)!) {
        const count = remaining.get(child)! - 1
        remaining.set(child, count)
        if (!count) next.push(child)
      }
    }
    ready = next
  }
  if (visited !== lessons.length) {
    const blocked = lessons.filter(n => remaining.get(n)).map(n => n.id)
    throw new Error('Cycle blocks these lessons: ' + blocked.join(', '))
  }
  return groups
}

// Reverse reachability on the prerequisite graph, including the selected note.
export function lineage<T extends Dependencies>(target: T, index: Map<string, T>) {
  const ids = new Set<string>()
  const queue = [target.id]
  while (queue.length) {
    const id = queue.pop()!
    if (ids.has(id)) continue
    ids.add(id)
    queue.push(...Object.keys(index.get(id)!.needs))
  }
  return ids
}
