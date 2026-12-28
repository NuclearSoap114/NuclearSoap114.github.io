import { courseOf } from '../data/course.ts'
import type { Lesson } from '../data/fields'

type Point = {id:string,x:number,y:number}
const pitch = 84

// Fit ordered targets into distinct integer rows. Subtracting each index
// turns the one-row gap constraint into a nondecreasing sequence; pool
// neighbouring blocks that would overlap, then restore those gaps.
function fitRows(targets:{node:Point,at:number}[],rows:number) {
  targets.sort((a,b)=>a.at-b.at)
  const blocks: {value:number,count:number}[] = []
  targets.forEach(({at},i)=>{
    const block = {value:at-i,count:1}
    while (blocks.length && blocks[blocks.length-1].value > block.value) {
      const left = blocks.pop()!
      block.value = (left.value*left.count+block.value*block.count)/(left.count+block.count)
      block.count += left.count
    }
    blocks.push(block)
  })
  let row = 0
  for (const block of blocks) {
    const first = Math.max(0,Math.min(rows-targets.length,Math.round(block.value)))
    for (let j=0;j<block.count;j++,row++) targets[row].node.y=first+row
  }
}

export function panorama(notes:Lesson[],width:number) {
  // Two spare columns take pressure off the busiest levels. A note can
  // slide only between its last prerequisite and its first successor.
  const columns = Math.max(...notes.map(n=>n.level))+3
  const cell = Math.max(122,Math.ceil(width/columns))
  const order = (n:Lesson)=>courseOf.get(n.id)?.position??n.order
  const nodes = notes.sort((a,b)=>order(a)-order(b)).map((n,i)=>({
    id:n.id, x:n.level, y:0, goal:(i+.5)/notes.length, lane:courseOf.get(n.id)?.part,
    before:Object.keys(n.needs), after:n.after,
  }))
  const byId = new Map(nodes.map(n=>[n.id,n]))
  const load:number[] = Array(columns).fill(0)
  for (const n of nodes) load[n.x]++
  const ordered = [...nodes].sort((a,b)=>a.x-b.x).map(n=>{
    const parents = n.before.map(id=>byId.get(id)!)
    const children = n.after.filter(id=>byId.has(id)).map(id=>byId.get(id)!)
    const affinity = (q:typeof n)=>q.lane===n.lane ? 1.5 : 1
    const left = parents.reduce((s,q)=>s+affinity(q)/Math.sqrt(q.after.length),0)
    const right = children.reduce((s,q)=>s+affinity(q)/Math.sqrt(q.before.length),0)
    return {n,parents,children,pressure:3.75*(left-right+.2)}
  })
  for (let pass=0;pass<6;pass++) {
    for (const {n,parents,children,pressure} of ordered.reverse()) {
      const start = Math.max(-1,...parents.map(q=>q.x))+1
      const end = Math.min(columns,...children.map(q=>q.x))
      const cost = (x:number)=>load[x]+pressure*(x-start)
      load[n.x]--
      n.x=start
      for (let x=start+1;x<end;x++) if (cost(x)<cost(n.x)) n.x=x
      load[n.x]++
    }
  }
  const rows = Math.max(...load)+1
  const grid = load.map((_,i)=>nodes.filter(n=>n.x===i))
  for (const n of nodes) n.y=Math.floor(n.goal*rows)
  // The syllabus gives each note a preferred row. Nearby prerequisites
  // pull harder than faraway links to a different chapter.
  for (let pass=0;pass<8;pass++) {
    for (const column of pass%2?[...grid].reverse():grid) {
      fitRows(column.map(n=>{
        let sum=5*(n.goal*rows-.5), weight=5
        for (const id of [...n.after,...n.before]) {
          const q=byId.get(id)
          if (!q) continue
          const force=(q.lane===n.lane ? 4 : 1)/Math.sqrt(Math.abs(n.x-q.x))
          sum+=force*q.y
          weight+=force
        }
        return {node:n,at:sum/weight}
      }),rows)
    }
  }
  const points = nodes.map(n=>({id:n.id,x:Math.round((n.x+.5)*cell),y:30+n.y*pitch}))
  return {points,width:columns*cell,height:rows*pitch+8,cell}
}

// Keep every dependency in the DOM for focus, pointer and touch tracing.
// Separate up/down paths in the column gutter. Longer links cross above
// a row of dots, clear of the labels (up to two lines below each dot).
export function thread(svg:SVGSVGElement,from:Point,to:Point,cell:number) {
  const ns='http://www.w3.org/2000/svg'
  const group=document.createElementNS(ns,'g')
  group.dataset.from=from.id
  group.dataset.to=to.id
  const line=document.createElementNS(ns,'path')
  const arrow=document.createElementNS(ns,'path')
  const dy=to.y-from.y, dx=to.x-from.x
  const s=Math.sign(dy)
  const a=from.x+cell/2+5*s, b=to.x-cell/2-5*s
  let path=`M${from.x+10} ${from.y}`
  if (dx===cell) {
    if (dy) path+=` H${a-26} q26 0 26 ${s*26} V${to.y-s*26} q0 ${s*26} 26 ${s*26}`
  } else {
    const track=Math.max(from.y,to.y)-25
    const i=s>0 ? 1 : -1, j=s<0 ? -1 : 1
    path+=` H${a-10} q10 0 10 ${i*10} V${track-i*8} q0 ${i*8} 8 ${i*8}`
    path+=` H${b-8} q8 0 8 ${j*8} V${to.y-j*10} q0 ${j*10} 10 ${j*10}`
  }
  line.setAttribute('d',path+' H'+(to.x-10))
  arrow.setAttribute('d',`M${to.x-26} ${to.y-3.5} l5 3.5 -5 3.5`)
  if (dx>cell || Math.abs(dy)>3*pitch) group.dataset.bridge=''
  group.append(line,arrow)
  svg.append(group)
}
