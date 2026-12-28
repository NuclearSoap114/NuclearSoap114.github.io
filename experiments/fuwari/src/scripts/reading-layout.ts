import type {Entry} from '../data/shelves'
import type {Page,Pin,Vec} from './star-layout'

type Layer=Entry[]
type Order={bands:Layer[];vertical:boolean;requiredHeight:number;cellWidth:number}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))

// Recompute the order in a chapter. An incoming edge from a different
// chapter is available on the note's own page, never a false local rank.
function arrange(entries:Entry[], slots:number, seats:number){
  const byId=new Map(entries.map(n=>[n.id,n]))
  const scores=new Map<string,number>()
  for (const n of [...entries].sort((a,b)=>b.level-a.level)){
    scores.set(n.id,1+Math.max(0,...n.after.map(k=>scores.get(k)??0)))
  }
  const todo=new Set(entries),bands:Layer[]=[]
  for(let i=0;todo.size&&i<slots;i++){
    const available=[...todo].filter(n=>n.parents.every(p=>!todo.has(byId.get(p)!)))
    const quota=Math.max(1,Math.ceil(todo.size/(slots-i)))
    const urgent=available.filter(n=>scores.get(n.id)!>=slots-i).length
    const layer=available.sort((a,b)=>scores.get(b.id)!-scores.get(a.id)!||a.order-b.order)
      .slice(0,Math.min(seats,Math.max(urgent,quota)))
    for(const n of layer)todo.delete(n)
    bands.push(layer)
  }
  if(todo.size)return []
  // A few passes keep forks aligned without trying to make siblings
  // prerequisites of one another just to fit a rectangular grid.
  const pos=new Map<string,number>()
  const assign=(band:Layer)=>band.forEach((n,i)=>pos.set(n.id,(i+.5)/band.length))
  bands.forEach(assign)
  for(let i=0;i<4;i++){
    for(const band of i%2?[...bands].reverse():bands) {
      const score=(n:Entry)=>{
        const peers=(i%2?n.after:n.parents).filter(k=>pos.has(k))
        const prior=pos.get(n.id)!
        return !peers.length?prior:(prior*.32+peers.reduce((s,k)=>s+pos.get(k)!,0))/(peers.length+.32)
      }
      band.sort((a,b)=>score(a)-score(b))
      assign(band)
    }
  }
  return bands
}

export function geometry(items:Entry[],w:number,h:number):Order {
  const capacity=Math.max(1,Math.floor(w/(w<=440?92:114)))
  const rows=Math.max(2,Math.floor(h/84))
  const verticalFirst=w<570||h>w
  const prefer=Math.min(capacity,Math.max(1,Math.round(Math.sqrt(items.length*w/h*.69))))
  if(!verticalFirst) {
    for(let c=prefer;c<=capacity;c++) {
      const bands=arrange(items,c,rows)
      if(bands.length) return {bands,vertical:false,requiredHeight:0,cellWidth:w/bands.length}
    }
  }
  for(let r=Math.max(1,Math.ceil(items.length/capacity));r<=items.length;r++){
    const bands=arrange(items,r,capacity)
    if(bands.length) return {bands,vertical:true,requiredHeight:Math.max(0,bands.length*(w<520?79:89)),cellWidth:w/Math.max(...bands.map(b=>b.length))}
  }
  return {bands:[],vertical:true,requiredHeight:0,cellWidth:100}
}

export function readingPage(order:Order,width:number,height:number):Page{
  const {vertical,bands}=order
  const pins:Pin[]=[]
  const compact=width<520
  const spreadX=Math.min(width,(vertical?Math.max(...bands.map(b=>b.length)):bands.length)*280)
  const spreadY=Math.min(height,(vertical?bands.length:Math.max(...bands.map(b=>b.length)))*167)
  const rhythm=vertical?spreadY/bands.length:spreadX/bands.length
  const wobble=Math.min(rhythm*.078,compact?5:11)
  for (const [col,band] of bands.entries()){
    for(const [j,n] of band.entries()){
      const across=(col+.5)/bands.length-.5
      const along=(j+.5)/band.length-.5
      const x=width*.5+spreadX*(vertical?along:across)+Math.sin(2.1*(j+1)+col*1.7)*wobble
      const y=height*.5+spreadY*(vertical?across:along)-13+Math.cos(2.8*j+col*1.6)*wobble
      pins.push({note:n,x,y,ax:x,ay:y,group:'detail',r:n.practice?9:compact?4.6:6.4})
    }
  }
  tidy(pins,vertical)
  const lookup=new Map(pins.map(p=>[p.note.id,p]))
  const links=pins.flatMap(end=>end.note.parents.flatMap(id=>{
    const start=lookup.get(id)
    return start?[{start,end}]:[]
  }))
  return {pins,links,width,height,labels:[]}
}

export type TextBox=Vec&{w:number;h:number}
export function arc(start:Pin,end:Pin,page:Page,boxes:TextBox[]){
  const dx=end.x-start.x,dy=end.y-start.y,d=Math.hypot(dx,dy)||1
  const at=(t:number,bend:number)=>({
    x:start.x+t*dx-4*t*(1-t)*dy*bend/d,
    y:start.y+t*dy+4*t*(1-t)*dx*bend/d,
  })
  const clear=(p:Vec,pad=4,skipEnds=false)=>!boxes.some((b,i)=>{
    if(skipEnds&&(page.pins[i]===start||page.pins[i]===end))return false
    return Math.abs(p.x-b.x)<b.w*.5+pad && Math.abs(p.y-b.y)<b.h*.5+pad
  })
  const safe=(p:Vec)=>p.x>5&&p.x<page.width-5&&p.y>5&&p.y<page.height-5
  // Fit a shallow quadratic around labels. Its centre chevron points at
  // the later note. No arbitrary lines between two adjacent lesson names.
  let top=Infinity,best=0
  for(const bend of [0,13,-13,24,-24,39,-39,58,-58,82,-82,110,-110,154,-154]){
    let cost=Math.abs(bend)*.034
    for(let t=.07;t<.94&&cost<top;t+=Math.min(.06,7/d)){
      const p=at(t,bend)
      if(!safe(p))cost+=24
      if(!clear(p,3,true))cost+=4
      else if(!clear(p,0))cost+=.09
      if(page.pins.some(n=>n!==start&&n!==end&&Math.hypot(p.x-n.x,p.y-n.y)<18))cost+=11
    }
    if(cost<top){top=cost;best=bend}
    if(!cost)break
  }
  const ctrl=at(.5,best*2)
  const pointOn=(t:number)=>at(t,best)
  const position=[.59,.68,.52,.77,.41,.30,.84,.18].find(t=>{
    const p=pointOn(t)
    return safe(p)&&clear(p,7)&&page.pins.every(n=>Math.hypot(n.x-p.x,n.y-p.y)>14)
  })??.62
  const mid=pointOn(position), next=pointOn(position+.001)
  const angle=Math.atan2(next.y-mid.y,next.x-mid.x)*180/Math.PI
  return {d:`M${start.x} ${start.y}Q${ctrl.x} ${ctrl.y} ${end.x} ${end.y}`,
    arrow:`translate(${mid.x} ${mid.y}) rotate(${angle})`}
}

// Keep the entire clickable footprint clear even if neighbouring stars
// drift towards one another by the maximum optical offset on each side.
export const titleWidth=(width:number,order:Order)=>
  clamp(order.cellWidth-(width<520?12:24),62,Math.min(185,width-12))

function tidy(pins:Pin[],vertical:boolean) {
  if(pins.length<3)return
  const id=new Map(pins.map((p,i)=>[p.note.id,i]))
  const edges=pins.flatMap((to,i)=>to.note.parents.filter(k=>id.has(k)).map(k=>[id.get(k)!,i]))
  if(!edges.length)return
  const position=pins.slice()
  const cross=(a:Vec,b:Vec,c:Vec)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
  // Discrete uncrossing: exchange two slots only when every prerequisite
  // still points forward. A blank space is less costly than a false junction.
  const energy=(maximum:number)=>{
    let cost=0
    for(const [i,j] of edges){
      const a=position[i],b=position[j]
      if((vertical?b.y-a.y:b.x-a.x)<24)return Infinity
    }
    for(let i=0;i<edges.length;i++) {
      const [from,to]=edges[i],a=position[from],b=position[to]
      const dx=b.x-a.x,dy=b.y-a.y
      const d2=dx*dx+dy*dy
      cost+=Math.sqrt(d2)+d2*.0008
      for(let j=0;j<i;j++) {
        const [s,t]=edges[j]
        if(s===from||s===to||t===from||t===to)continue
        const u=position[s],v=position[t]
        if(cross(a,b,u)*cross(a,b,v)<0&&cross(u,v,a)*cross(u,v,b)<0)cost+=280
      }
      for(const p of pins){
        if(p===a||p===b)continue
        const dot=(p.x-a.x)*dx+(p.y-a.y)*dy
        if(dot<0||dot>d2)continue
        const dist=cross(a,b,p)**2/d2
        if(dist<35**2)cost+=300*(1-dist/1225)
      }
      if(cost>maximum)return cost
    }
    return cost
  }
  let best=energy(Infinity)
  for(let pass=0;pass<6;pass++){
    let changed=false
    for(let i=0;i<position.length;i++)for(let j=i+1;j<position.length;j++){
      const a=position[i],b=position[j]
      position[i]=b;position[j]=a
      const cost=energy(best)
      if(cost+.1<best){best=cost;changed=true}
      else {position[i]=a;position[j]=b}
    }
    if(!changed)break
  }
  const locations=position.map(p=>({x:p.x,y:p.y}))
  for(const [i,p] of pins.entries())Object.assign(p,locations[i])
}
