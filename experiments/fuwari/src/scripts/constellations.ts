import { panorama, thread } from './panorama.ts'
import type { Field, Lesson } from '../data/fields'
import { lineage } from '../utils/order.ts'

export interface Point {
  id: string
  x: number
  y: number
  above?: boolean
}
interface Drawing {
  cell?: number
  width: number
  height: number
  points: Point[]
}
type Index = Map<string, Lesson>
const parents = (node: Lesson) => Object.keys(node.needs)
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))

// A local sky is the target, its immediate prerequisites, and a few steps on
// either side. The route list and the subject view always use the uncut DAG.
export function nearSky(target: Lesson, index: Index, width: number, height: number, goal = target): Drawing {
  const points: Point[] = []
  const compact = width < 510
  const padX = compact ? 36 : 58
  const padY = compact ? 35 : 45
  const place = (id: string, x: number, y: number, above = false) => {
    points.push({
      id,
      x: Math.round(padX + (width - 2 * padX) * x),
      y: Math.round(padY + (height - 2 * padY) * y),
      above
    })
  }
  const prior = parents(target)
  const roots = prior.map(id => parents(index.get(id)!))
  const shared = roots[0]?.find(id => roots[1]?.includes(id))
  // A fork above a fork belongs in the full drawing. On small screens,
  // showing half the grandchildren can suggest a false prerequisite chain.
  const crowd = compact && prior.length > 1 && !shared && roots.some(r => r.length > 1)
  const older = crowd ? [] : [...new Set(roots.flat())].filter(id => !prior.includes(id)).slice(0, 2)
  const path = lineage(goal,index)
  const rank = (id: string) => path.has(id) ? 0 : index.get(id)!.field === target.field ? 1 : 2
  const next = [...target.after].sort((a,b)=>rank(a)-rank(b))
    .slice(0, prior.length === 2 ? 1 : prior.length && older.length ? 2 : 3)
  const center = next.length ? (shared ? .71 : older.length ? .6 : .43) : .92
  // Column pairs are independent. Keep them optically aligned, so
  // the two study paths read as branches before they meet.
  if (prior.length === 2 && !next.length && !shared &&
      older.length === 2 && roots.every(r=>r.length===1) &&
      older.every(id=>!parents(index.get(id)!).some(p=>older.includes(p)))) {
    place(older[0], .025, .21, true)
    place(prior[0], .46, .06, true)
    place(older[1], .025, .93)
    place(prior[1], .46, .78)
    place(target.id, .94, .42)
  } else if (prior.length > 2) {
    // A graph walk needs an adjacency list, a queue and recursion. All
    // three are genuine prerequisites, even on the narrowest overview.
    prior.forEach((id,i)=>{
      const t=i/(prior.length-1)
      place(id,.025+.12*Math.sin(Math.PI*t),.055+.89*t,t<=.5)
    })
    place(target.id,next.length?.56:.875,.42,true)
    if(next.length)place(next[0],.965,.81)
  } else if (prior.length === 2) {
    // Two paths converge. If they share a starting note, it is just one star.
    if (shared) {
      const first = parents(index.get(shared)!)[0]
      const upstream = first && !prior.includes(first)
      place(shared, upstream ? (next.length ? .265 : .325) : .02, .465, true)
      if (upstream) place(first, .01, .985)
    } else {
      const reversed = older.length > 1 && parents(index.get(older[0])!).includes(older[1])
      older.forEach((id,i) => {
        const upper = older.length === 1 ? roots[0].includes(id) : i === 0
        place(id, reversed ? (upper ? .21 : .015) : upper ? .015 : .14, upper ? .27 : .92, upper)
      })
    }
    const bend = shared ? (next.length ? .47 : .57) :
      older.length ? (next.length ? .30 : .45) : (next.length ? .06 : .20)
    place(prior[0], bend - .02, .025, true)
    // Leave space for the name of the next lesson below the right branch.
    const lower = compact && shared && next.length ? .38 : bend + .05
    place(prior[1], lower, shared ? .77 : .91)
    place(target.id, center, shared ? .405 : .46, compact && !!next.length)
    if (next.length) place(next[0], .975, .76)
  } else if (prior.length) {
    if (older.length === 2) {
      place(older[0], .04, .045, true)
      place(older[1], .07, .80)
      place(prior[0], next.length ? .28 : .47, .44, true)
    } else if (older.length) {
      const first = parents(index.get(older[0])!)[0]
      if (first && !next.length) place(first, .02, .68)
      place(older[0], first && !next.length ? .30 : .02, .27, true)
      place(prior[0], next.length ? .28 : first ? .6 : .50, .57)
    } else place(prior[0], next.length ? .055 : .18, next.length ? .53 : .66)
    place(target.id, next.length ? center : (older.length ? .94 : .82), older.length ? .295 : .22, true)
    next.forEach((id, i) => {
      if (next.length === 1) place(id, .95, .71)
      else if (i === 0) place(id, .92, .065, true)
      else if (i === 1) place(id, .86, .61)
      else place(id, .72, .94)
    })
  } else if (next.length) {
    place(target.id, .11, .42, true)
    place(next[0], next.length === 1 ? .57 : .65, .075, true)
    if (next[1]) place(next[1], .97, .54)
    if (next[2]) place(next[2], .52, .935)
    if (!next[1]) {
      const child = index.get(next[0])!.after[0]
      if (child) place(child, .91, .70)
    }
  } else place(target.id, .50, .43)
  return { width, height, points }
}

// Pack connected components separately. Columns are ordered by topological
// layer. Barycentric sweeps tend to place siblings next to one another.
export function fieldSky(field: Field, index: Index, width: number, belongs: (n:Lesson)=>Field=n=>n.field): Drawing {
  const ids = new Set<string>()
  for (const n of index.values()) if (belongs(n) === field) {
    for (const id of lineage(n, index)) ids.add(id)
  }
  if (field==='algo' && ids.size) return panorama(Array.from(ids,id=>index.get(id)!),width)
  const adjacent = (id: string) => [...parents(index.get(id)!), ...index.get(id)!.after]
  const groups: Lesson[][] = []
  while (ids.size) {
    const todo: string[] = [ids.values().next().value!]
    const group: Lesson[] = []
    while (todo.length) {
      const id = todo.pop()!
      if (!ids.delete(id)) continue
      group.push(index.get(id)!)
      todo.push(...adjacent(id))
    }
    groups.push(group)
  }
  groups.sort((a, b) => b.length - a.length)
  const points: Point[] = []
  const maxDepth = 1 + Math.max(...groups.flat().map(n => n.level))
  const cell = clamp((width - 10) / maxDepth, field==='net' ? 211 : 162, 310)
  const span = Math.max(width, maxDepth * cell)
  let top = 0
  for (const group of groups) {
    const ranks: Lesson[][] = []
    for (const n of group) (ranks[n.level] ??= []).push(n)
    const heights = new Map<string, number>()
    const rows = Math.max(...ranks.map(col => col.length))
    const length = rows * (field==='net'?102:88) + 18
    function position(col: Lesson[]) {
      col.forEach((n,i) => heights.set(n.id, (i + .5) / col.length))
    }
    ranks.forEach(position)
    for (let i = 0; i < 6; ++i) {
      const columns = i % 2 ? [...ranks].reverse() : ranks
      const score = (n: Lesson) => {
        const links = (i % 2 ? n.after : parents(n)).filter(id => heights.has(id))
        if (!links.length) return heights.get(n.id)!
        return links.reduce((s,id) => s + heights.get(id)!, 0) / links.length
      }
      for (const col of columns) {
        col.sort((a,b) => score(a) - score(b))
        position(col)
      }
    }
    // Distribute less populated layers close to their neighbours instead of
    // stretching a single edge across an entire tall subject.
    for (let i=0;i<6;i++) {
      for (const col of (i%2 ? [...ranks].reverse() : ranks)) {
        const gap = 1 / rows
        let last = -gap/2
        for (const n of col) {
          const near = adjacent(n.id).filter(id => heights.has(id))
          const mean = near.reduce((s,id) => s + heights.get(id)!,0) / near.length
          const y = Math.max(last + gap, near.length ? mean : heights.get(n.id)!)
          heights.set(n.id, y)
          last = y
        }
        last = 1 + gap/2
        for (const n of [...col].reverse()) {
          last = Math.min(heights.get(n.id)!, last - gap)
          heights.set(n.id, last)
        }
      }
    }
    const extent = Math.min(cell * ranks.length, span)
    for (const n of group) {
      const phase = group.indexOf(n) * 5.1 + 1.2
      points.push({id: n.id, x: Math.round((span - extent) / 2 + (n.level + .5) * cell + Math.sin(phase) * 9),
        y: Math.round(top + 1 + heights.get(n.id)! * (length - 18) + Math.cos(phase) * 7)})
    }
    top += length + 18
  }
  return {width: Math.round(span), height: top, points}
}

const svgNS = 'http://www.w3.org/2000/svg'
type Box = {x:number,y:number,w:number,h:number}
function drawEdge(svg: SVGSVGElement, from: Point, to: Point, number: number, compact: boolean, drawing: Drawing, current: string) {
  const group = document.createElementNS(svgNS, 'g')
  group.dataset.from = from.id
  group.dataset.to = to.id
  group.style.setProperty('--delay', Math.min(number * .065, .24) + 's')
  // Keep the shortest straight thread except where it would appear to go
  // through an unrelated star. For those few edges, choose a shallow bend.
  const dx=to.x-from.x, dy=to.y-from.y
  const length=Math.hypot(dx,dy)
  const at=(t:number,bend:number) => ({
    x:from.x+dx*t-dy/length*4*t*(1-t)*bend,
    y:from.y+dy*t+dx/length*4*t*(1-t)*bend,
  })
  const others=drawing.points.filter(p=>p!==from && p!==to)
  const valid=(bend:number,labels?:Box[])=>{
    const steps=Math.ceil(length/6)
    for (let i=1;i<steps;i++) {
      const {x,y}=at(i/steps,bend)
      if(x<5||x>drawing.width-5||y<5||y>drawing.height-5) return false
      if(others.some(p=>(x-p.x)**2+(y-p.y)**2<24**2)) return false
      if(labels?.some(b=>Math.abs(x-b.x)<b.w/2+4 && Math.abs(y-b.y)<b.h/2+4)) return false
    }
    return true
  }
  const options=[0,12,-12,22,-22,35,-35,48,-48,66,-66,92,-92,124,-124]
  let bend=options.find(b=>valid(b)) ?? 0
  const line = document.createElementNS(svgNS, 'path')
  line.setAttribute('pathLength', '1')
  const arrow = document.createElementNS(svgNS, 'path')
  arrow.setAttribute('d', 'M-4 -3.5 1 0 -4 3.5')
  group.append(line,arrow)
  svg.append(group)
  const ink = () => {
    const inset=(id:string)=>(id===current ? compact ? 14 : 19 : compact ? 8 : 11)/Math.hypot(length,4*bend)
    const a=inset(from.id), b=1-inset(to.id)
    const start=at(a,bend), end=at(b,bend), mid=at((a+b)/2,bend)
    const control={x:2*mid.x-(start.x+end.x)/2,y:2*mid.y-(start.y+end.y)/2}
    line.setAttribute('d','M'+start.x+' '+start.y+' Q'+control.x+' '+control.y+' '+end.x+' '+end.y)
    const t=a+(b-a)*.56
    const pin=at(t,bend), next=at(t+.001,bend)
    const angle=Math.atan2(next.y-pin.y,next.x-pin.x)
    arrow.setAttribute('transform', 'translate(' + pin.x + ' '+pin.y+') rotate('+(angle*180/Math.PI)+')')
  }
  ink()
  const steps = Math.ceil(length/5)
  return {
    samples:Array.from({length:steps-1},(_,i)=>at((i+1)/steps,bend)),
    avoid(labels:Box[]) {
      if(valid(bend,labels)) return
      const adjustment=options.find(b=>valid(b,labels))
      if(adjustment!==undefined) {
        bend=adjustment
        ink()
      }
    }
  }
}

export function renderChart(container: HTMLElement, drawing: Drawing, focus: Lesson, index: Index,
                            full = false) {
  const {width,height,points} = drawing
  const svg = document.createElementNS(svgNS, 'svg')
  svg.setAttribute('viewBox','0 0 '+width+' '+height)
  svg.setAttribute('aria-hidden','true')
  const fragment = document.createDocumentFragment()
  fragment.append(svg)
  const locations = new Map(points.map(p=>[p.id,p]))
  const threads: {x:number;y:number}[] = []
  const edges: ReturnType<typeof drawEdge>[] = []
  points.sort((a,b)=>index.get(a.id)!.level-index.get(b.id)!.level)
  const compact = width < 510 || full
  for (const point of points) {
    const lesson = index.get(point.id)!
    for (const id of parents(lesson)) {
      const start = locations.get(id)
      if (start && drawing.cell) thread(svg,start,point,drawing.cell)
      else if (start) {
        const edge=drawEdge(svg,start,point,edges.length,compact,drawing,full ? "" : focus.id)
        edges.push(edge)
        threads.push(...edge.samples)
      }
    }
    const current = point.id === focus.id
    const button = document.createElement('button')
    button.type='button'
    button.className = 'star' + (point.above?' above':'')
    button.dataset.id=point.id
    button.setAttribute('aria-pressed', String(current))
    button.setAttribute('aria-label', (current && !full ? '阅读' : '选择') + '《' + lesson.title + '》 · ' + lesson.section)
    button.style.left = point.x + 'px'
    button.style.top = point.y + 'px'
    const core = document.createElement('i')
    const name = document.createElement('span')
    name.textContent = lesson.label
    if (compact && !full && width < 355 && lesson.label.length >= 9 && lesson.label.includes('与')) {
      const split = lesson.label.indexOf('与')
      name.replaceChildren(lesson.label.slice(0,split),document.createElement('br'),lesson.label.slice(split))
    }
    if (drawing.cell) {
      name.style.cssText='top:34px;left:50%;transform:translateX(-50%);white-space:normal;text-wrap:balance;max-width:'+(drawing.cell-26)+'px'
    }
    button.append(core,name)
    fragment.append(button)
  }
  container.replaceChildren(fragment)
  if (drawing.cell) return
  // Labels use their actual type widths, including mixed Latin/CJK titles.
  // Clamp to the viewport and keep clear of both neighbouring cores and text.
  const buttons = Array.from(container.querySelectorAll<HTMLElement>('.star'))
  const sizes = buttons.map(b => {
    const text = b.querySelector('span')!
    return {text,w:text.offsetWidth, h:text.offsetHeight}
  })
  const placed: Box[] = []
  const intersects = (a: typeof placed[number], b: typeof placed[number], m:number) =>
    Math.abs(a.x-b.x) < (a.w+b.w)/2 + m && Math.abs(a.y-b.y) < (a.h+b.h)/2 + m
  points.forEach((p,i)=>{
    const {text,w,h} = sizes[i]
    const r = p.id === focus.id && !full ? (compact ? 20 : 24) : (compact ? 14 : 16)
    const distance = r + h/2
    const candidates: number[][] = [[0, distance],[0,-distance],[w/2+r,0],[-w/2-r,0]]
    if (p.above) [candidates[0],candidates[1]] = [candidates[1],candidates[0]]
    // Prefer the two outside faces. On touch screens a displaced label
    // must still be clear of the next note's entire button, not just its dot.
    for(const dy of [distance,-distance]) {
      for(const side of [-1,1]) {
        candidates.push([side*w*.29,dy],[side*w*.46,dy])
      }
    }
    for (const dy of [-1,1]) for (const dx of [-1,1]) {
      candidates.push([dx*(w/2+r),dy*13],[dx*(w/2+3),dy*distance],[dx*w*.45,dy*(distance+10)])
    }
    const options = candidates.map(([x,y],k) => {
      const box = {x:clamp(p.x+x,w/2+2,width-w/2-2),y:clamp(p.y+y,h/2+1,height-h/2-1),w,h}
      let penalty = k + (k>=4?4:0)
      for (const other of placed) if (intersects(other,box,6)) penalty += 2400
      for (const q of points) {
        if (intersects({...q,w:19,h:19},box,3)) penalty += 3000
        if (q!==p && intersects({...q,w:44,h:44},box,1)) penalty += 1350
      }
      for (const t of threads) {
        const dx=Math.abs(t.x-box.x)-w/2, dy=Math.abs(t.y-box.y)-h/2
        if (dx<2 && dy<2) penalty+=140
        else if (dx<5 && dy<5) penalty+=6
      }
      return {box,penalty}
    })
    const box = options.sort((a,b) => a.penalty-b.penalty)[0].box
    placed.push(box)
    text.style.left = (box.x - p.x + 22 - w/2)+'px'
    text.style.top = (box.y - p.y + 22 - h/2)+'px'
  })
  for(const edge of edges) edge.avoid(placed)
}
