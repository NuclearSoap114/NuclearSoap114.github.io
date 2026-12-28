import type { getNotes } from './notes'
import { noteUrl } from './notes'
import { levels } from './order'
import {courseOf} from '../data/course'
import type { Field, Lesson } from '../data/fields'
import additions from '../data/sky/additions.json'
import algo from '../data/sky/algo.json'
import ds from '../data/sky/ds.json'
import math from '../data/sky/math.json'
import arch from '../data/sky/arch.json'
import os from '../data/sky/os.json'
import net from '../data/sky/net.json'
import se from '../data/sky/se.json'
import dev from '../data/sky/dev.json'

interface Star {
  id: string
  slug: string
  label: string
  hook: string
  aliases?: string
  needs: Record<string, string>
}

// Publish the same alternate names to the map, directory and title search.
const alternateNames: Record<string, string> = {
  'read-loop': '读入输出 I/O',
  dp: 'DP dynamic programming',
  knapsack: '01背包 0-1背包',
  prefix: 'prefix sum 一维前缀和',
  'bit-tree': 'Fenwick tree',
  graph: '广搜 深搜 广度优先搜索 深度优先搜索',
  flow: '网络流',
  'tree-dp': '树上DP 树形动态规划',
  dijkstra: '迪杰斯特拉 迪克斯特拉',
}

// This explicit list is separate from the editor's vault. New public articles
// do not acquire invented prerequisites from their filenames or directory order.
const sets = { algo:[...algo, ...additions], math, ds, arch, os, net, se, dev, theory: [] }
const subjects: Record<string,Field> = {
  '算法与竞赛':'algo', '概率论':'math', '计算机组成原理':'arch', '计算机网络':'net',
  '操作系统':'os', '软件工程':'se', 'C++':'dev', 'Qt':'dev', 'SQL':'dev',
  '毛概':'theory', '习概':'theory',
}
export function atlas(notes: Awaited<ReturnType<typeof getNotes>>) {
  const published = new Map(notes.map(note => [note.slug, note]))
  const used = new Set<string>()
  const all: Lesson[] = []
  for (const field of Object.keys(sets) as Field[]) {
    for (const star of sets[field] as unknown as Star[]) {
      const {id, slug, label, hook, needs} = star
      const aliases = [star.aliases, alternateNames[id]].filter(Boolean).join(' ')
      const note = published.get(slug)
      if (!note?.data.public) throw new Error('Missing public lesson for ' + id)
      if (used.has(slug)) throw new Error('Note already mapped: ' + slug)
      if (!/^[a-z][a-z0-9-]*$/.test(id) || !label || !hook) throw new Error('Incomplete lesson ' + id)
      used.add(slug)
      const {title, section, subject, order} = note.data
      all.push({id, label, title, field, order, section, subject, aliases, hook, needs,
        url: noteUrl(slug), after: [], level: 0})
    }
  }
  // A revision sheet, index or stand-alone exercise is still a published note.
  // It owns a point and a URL but never inherits prerequisites from its title.
  for (const note of notes) {
    if (!note.data.public || used.has(note.slug)) continue
    const {title,section,subject,order} = note.data
    const field = subjects[subject]
    if (!field) throw new Error('Missing subject for ' + note.slug)
    all.push({id:'note-'+order, label:title, title, field, order, section, subject, aliases:'',
      hook:'', needs:{}, url:noteUrl(note.slug),after:[],level:0})
  }
  const groups = levels(all)
  const index = new Map(all.map(n => [n.id,n]))
  groups.forEach((items, i) => {
    // Independent steps within the same layer follow the printed chapters.
    const position=(id:string)=>courseOf.get(id)?.position??Number.MAX_SAFE_INTEGER
    items.sort((a,b)=>position(a.id)-position(b.id))
    for (const item of items) {
      item.level = i
      for (const id of Object.keys(item.needs)) index.get(id)!.after.push(item.id)
    }
  })
  return {index, ordered: groups.flat(), byUrl: new Map(all.map(n => [n.url,n]))}
}
