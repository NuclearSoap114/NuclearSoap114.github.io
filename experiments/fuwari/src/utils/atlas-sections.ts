import { shelves, subjects, type Shelf, type Entry } from '../data/shelves'
import { subjectIds } from './notes'

// The rail and the map share the same published entries and fallback URLs.
// The anchors keep the directory useful before the map takes over.
export function sectionsFor(entries: Entry[]) {
  return (Object.keys(shelves) as Shelf[]).map(key => {
    const name = shelves[key]
    const count = entries.filter(note => note.area === key).length
    const topic = key === 'theory' ? 'political-theory' : key === 'dev' ? 'development'
      : key === 'math' ? 'probability' : subjectIds[name]
    return {key, name, count, compact: subjects[key],
      href: key === 'algo' ? '/algorithm/' : '/notes/#' + topic}
  }).filter(section => section.count)
}
