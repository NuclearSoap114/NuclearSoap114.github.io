import type {Entry, Shelf} from '../data/shelves'
export type Vec = {x:number;y:number}
type Shape = [number,number,number,number,number]
type Arrangements = Record<Shelf,Shape>

// Label centre, horizontal / vertical spread, and the tilt of a constellation.
// The small view has its own composition, not a scaled-down landscape sheet.
const spread:Arrangements = {
  algo: [.211,.481,.241,.508, -.15],
  net:  [.555,.301,.145,.321, -.32],
  math: [.489,.776,.094,.206,  .27],
  arch: [.829,.19,.139,.211, -.13],
  os:   [.729,.462,.081,.15,  .16],
  dev:  [.901,.548,.086,.155, -.37],
  se:   [.694,.794,.129,.196,  -.21],
  theory:[.907,.864,.079,.130, .26]
}
const upright:Arrangements = {
  algo: [.355,.237,.405,.237,-.10],
  net:  [.253,.569,.304,.157, .04],
  math: [.807,.355,.175,.117,-.24],
  arch: [.756,.583,.237,.112, .18],
  os:   [.826,.135,.15,.08, -.34],
  dev:  [.468,.904,.232,.078, .13],
  se:   [.269,.762,.287,.115, -.16],
  theory:[.811,.801,.169,.09, -.21]
}
// The algorithm chapters keep the same compass position as the catalogue
// grows. These are regions, not made-up stars or prerequisites.
const districts:Record<string,[number,number]>={
  '编程起步':[-.80,-.53], '基础算法':[-.37,-.70], '搜索与分治':[.11,-.78],
  '数据结构':[.60,-.63], '动态规划':[-.52,.31], '图论基础':[.31,-.34],
  '图论进阶':[.82,-.052], '树上算法':[.73,.37], '字符串':[-.79,-.045],
  '竞赛数学':[-.68,.64], '组合与博弈':[-.26,.80], '计算几何':[.175,.75],
  '进阶技巧':[.028,.357], '综合题解':[.563,.70],
  '进制与运算':[-.40,-.27], '区间查询':[.78,-.37]
}
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
function random(key:string) {
  let seed = 1779033703
  for(const c of key) seed = Math.imul(seed ^ c.charCodeAt(0),3432918353)
  return () => {
    seed |= 0
    seed = seed+0x6D2B79F5|0
    let k = Math.imul(seed ^ seed>>>15,1|seed)
    k=k+Math.imul(k ^ k>>>7,61|k)^k
    return ((k ^ k>>>14)>>>0)/4294967296
  }
}

export type Caption = Vec & {w:number;h:number;key:string}
export type Pin = Vec & {note:Entry; r:number; ax:number; ay:number; group:string}
export type Link = {start:Pin;end:Pin}
export type Page = {pins:Pin[]; links:Link[]; width:number; height:number; labels:Caption[]}

const paintedRadius=(p:Pin)=>p.r*(!p.note.practice&&p.note.parents.length+p.note.after.length>=4?1.44:1)

export function drawPage(items:Entry[],width:number,height:number,labels:Caption[],area:Shelf|undefined,detail:boolean):Page{
  const grid=width/height < 1.26 ? upright : spread
  const compact=width<590
  const dense=(compact||height<272)&&items.length>55
  const density=clamp(Math.sqrt(width*height/items.length)*(area?.51:.568),7.8,detail?100:area?50:35)
  const grouped=new Map<string,Entry[]>()
  const bucket = (item:Entry) => detail?'detail':area?item.lane:item.area
  for(const n of items) {
    const key=bucket(n)
    if(!grouped.has(key)) grouped.set(key,[])
    grouped.get(key)!.push(n)
  }
  const pins:Pin[]=[]
  const left=compact?8:14, top=compact?9:12
  const maxLabel=Math.max(76,...labels.map(label=>label.w+10))
  const columns = Math.max(1,Math.min(Math.floor(width/maxLabel),Math.round(Math.sqrt(grouped.size*width/height*.82))))
  const rows=Math.ceil(grouped.size/columns)
  // Balance incomplete rows. A single short chapter should not be
  // stretched across the entire bottom edge of a four-column page.
  const rowStarts=Array.from({length:rows+1},(_,i)=>Math.ceil(grouped.size*i/rows))
  let index=0
  for (const [key,group] of grouped){
    let shape:Shape
    if(!area) shape=grid[key as Shelf]
    else if(detail) shape=[.5,.49,.44,.44,0]
    else {
      const row=rowStarts.findIndex(n=>n>index)-1
      const inRow=rowStarts[row+1]-rowStarts[row]
      const col=index-rowStarts[row]
      const drift=!compact && inRow>1 ? (row%2===0?-.044:.044):0
      shape=[(col+.5+drift)/inRow, (row+.5+(col%2===0?-.065:.065))/rows, .45/inRow, .43/rows, -.13]
    }
    index++
    const [px,py,sx,sy,angle]=shape
    const tag=labels.find(l=>l.key===key)
    const cx=clamp(width*px,(tag?.w??0)/2+3,width-(tag?.w??0)/2-3)
    const cy=clamp(height*py,(tag?.h??0)/2+4,height-(tag?.h??0)/2-4)
    if(tag){tag.x=cx;tag.y=cy}
    const lanes=[...new Set(group.map(x=>x.lane))]
    const wide=sx*width, high=sy*height
    for(const n of group) {
      const dice=random(n.id)
      const a=(lanes.indexOf(n.lane) / lanes.length + .11)*Math.PI*2
      const t=dice()*Math.PI*2
      const cluster=lanes.length>1 ? (key==='algo'?.71:.53):0
      const ray=Math.sqrt(dice())*(1-.68*cluster)
      const district=key==='algo'?districts[n.lane]:undefined
      const u=district?district[0]*(1-.22*district[1]**2)+Math.cos(t)*ray*.48:Math.cos(a)*cluster+Math.cos(t)*ray
      const v=district?district[1]*(1-.16*district[0]**2)+Math.sin(t)*ray*.56:Math.sin(a)*cluster+Math.sin(t)*ray
      const ax=cx+wide*u*Math.cos(angle)-Math.min(wide,high)*v*Math.sin(angle)
      const ay=cy+high*v*Math.cos(angle)+Math.min(wide,high)*u*Math.sin(angle)
      const size=clamp(2.05+Math.sqrt(n.after.length+n.parents.length)*.96+dice()*1.38,2.4,6.8)
      const crowded=key==='algo'&&group.length>=85
      const r= n.practice ? (dense?4.7:area?8.2:compact?5.5:7.35) : size*(dense?.64:area?1.13:compact?.72:crowded?.88:1)
      pins.push({x:ax,y:ay,ax,ay,note:n,r,group:key})
    }
  }
  // A glint extends beyond its equivalent disc. Reserve its actual tips.
  const footprint=pins.map(paintedRadius)
  // Stagger the margins so a crowded group keeps a curved outside contour.
  // These insets are stable between visits and leave the small map readable.
  const room=area?0:Math.min(1,width/860)
  const margins=pins.map((p,i)=>{
    const roll=random('margin/'+p.note.id)
    const offset=room*(.25+roll()*.75)
    const curve=p.group==='algo'?clamp(Math.abs(p.ay/height-.46)*2,0,1)**2:0
    return {x:Math.max(left,footprint[i]+2)+(17*offset+curve*room*26),
      y:Math.max(top,footprint[i]+2)+24*room*roll()}
  })
  const byId = new Map(pins.map(p=>[p.note.id,p]))
  const links:Link[]=[]
  for(const p of pins)for(const id of p.note.parents){
    const start=byId.get(id)
    if(start) links.push({start, end:p})
  }
  // Settle a deterministic drawing only on resize / change of chapter.
  // Keep siblings close; nothing moves randomly while a reader is looking.
  for(let step=0;step<66;step++){
    const heat=1-step/66
    for (const p of pins) {
      const trust=p.group==='algo'?.092:.072
      p.x+=(p.ax-p.x)*trust*heat
      p.y+=(p.ay-p.y)*trust*heat
    }
    for(const {start:a,end:b} of links) {
      if(a.group!==b.group)continue
      const dx=b.x-a.x,dy=b.y-a.y
      const d=Math.sqrt(dx*dx+dy*dy)||1
      const strength=a.note.lane===b.note.lane ? .231 : a.group==='algo'?.004:.043
      const impulse=(d-density*1.88)/d * strength*heat
      a.x+=dx*impulse; b.x-=dx*impulse
      a.y+=dy*impulse; b.y-=dy*impulse
    }
    for(let i=0;i<pins.length;i++) {
      const a=pins[i]
      for(let j=i+1;j<pins.length;j++){
        const b=pins[j]
        const dmin=Math.max(density,footprint[i]+footprint[j]+(dense?1:2.65))*(a.group===b.group?1:area?1.15:1.50)
        const dx=b.x-a.x
        if(dx>dmin||dx< -dmin) continue
        const dy=b.y-a.y
        if(dy>dmin||dy< -dmin)continue
        const square=dx*dx+dy*dy
        if(square>=dmin*dmin)continue
        const d=Math.sqrt(square)||1
        const push=(dmin-d)/d*.46
        a.x-=dx*push;a.y-=dy*push
        b.x+=dx*push;b.y+=dy*push
      }
    }
    for(let i=0;i<pins.length;i++) {
      const p=pins[i]
      for(const tag of labels) {
        const dx=p.x-tag.x,dy=p.y-tag.y
        const pad=(compact?3:6)+footprint[i]
        const ex=tag.w/2+pad-Math.abs(dx),ey=tag.h/2+pad-Math.abs(dy)
        if (ex>0 && ey>0) {
          if (ex<ey) p.x+=Math.sign(dx||1)*ex
          else p.y+=Math.sign(dy||1)*ey
        }
      }
      const bound=margins[i]
      p.x=clamp(p.x,bound.x,width-bound.x)
      p.y=clamp(p.y,bound.y,height-bound.y)
    }
  }
  // Two points can get wedged between a heading and the rim of the map.
  // Move only the blocked point to the closest free ring, once per layout.
  const open=(i:number,x:number,y:number,upto:number)=>{
    for(let j=0;j<upto;j++) {
      if(i===j)continue
      const dx=pins[j].x-x,dy=pins[j].y-y
      const gap=footprint[i]+footprint[j]+.55
      if(dx*dx+dy*dy<gap*gap)return false
    }
    return true
  }
  for(let i=0;i<pins.length;i++){
    const p=pins[i]
    const pad=footprint[i]+2
    const onLabel=(x:number,y:number)=>labels.some(l=>Math.abs(x-l.x)<l.w/2+pad&&Math.abs(y-l.y)<l.h/2+pad)
    if(!onLabel(p.x,p.y)&&open(i,p.x,p.y,i))continue
    const minX=Math.max(left,pad),minY=Math.max(top,pad)
    const phase=i*2.39996
    ring:for(let radius=2;radius<=90;radius+=2){
      const steps=8+Math.ceil(radius*1.6)
      for(let j=0;j<steps;j++){
        const theta=phase+j*2*Math.PI/steps
        const x=p.x+Math.cos(theta)*radius,y=p.y+Math.sin(theta)*radius
        if(x<minX||x>width-minX||y<minY||y>height-minY)continue
        if(onLabel(x,y))continue
        if(!open(i,x,y,pins.length))continue
        p.x=x;p.y=y
        break ring
      }
    }
  }
  return {pins,links,width,height,labels}
}

export function magnify(p:Vec, centre:Vec, power:number, page:Page) {
  const dx=p.x-centre.x,dy=p.y-centre.y
  const d=Math.sqrt(dx*dx+dy*dy)
  const radius=Math.min(235,page.width*.32,page.height*.52)
  // Bound the lens by the nearest edge in this ray's direction. Both ends
  // of a drag stay visible. The radial mapping is strictly increasing.
  const fraction = Math.max(d/radius, dx/(dx>0?page.width-centre.x:-centre.x||-1),
    dy/(dy>0?page.height-centre.y:-centre.y||-1))
  const weight=power*Math.max(0,1-fraction)**2
  if(!weight)return {x:p.x,y:p.y,k:1}
  // A smooth bound on travel keeps neighbouring points in order even at a
  // caption's corners, where the direction of its nearest face changes.
  let clearance=Infinity
  for(const box of page.labels){
    const u=Math.max(0,Math.abs(box.x-p.x)-box.w/2)
    const v=Math.max(0,Math.abs(box.y-p.y)-box.h/2)
    clearance=Math.min(clearance,u*u+v*v)
  }
  const room=Math.max(0,Math.sqrt(clearance)-6)*.62
  const ideal=weight*1.75
  const travel=!d||room===Infinity?ideal:ideal*room/Math.hypot(room,d*ideal)
  return {x:p.x+dx*travel,y:p.y+dy*travel,k:1+weight*1.08}
}

// At a crowded fork allow the ink to shrink instead of moving a hit target.
// Each adjustment only reduces sizes, so no pair needs a second pass.
export function fitMarks(page:Page,frame:(Vec&{k:number})[]){
  const radii=page.pins.map(paintedRadius)
  for(let i=0;i<frame.length;i++){
    const a=frame[i]
    if(a.k>1){
      let room=Math.min(a.x,page.width-a.x,a.y,page.height-a.y)
      for(const box of page.labels){
        const edge=Math.max(Math.abs(box.x-a.x)-box.w/2,Math.abs(box.y-a.y)-box.h/2)
        room=Math.min(room,edge)
      }
      a.k=Math.min(a.k,Math.max(1,room-.6)/radii[i])
    }
    for(let j=0;j<i;j++){
      const b=frame[j]
      if(a.k===1&&b.k===1)continue
      const dx=a.x-b.x,dy=a.y-b.y
      const size=a.k*radii[i]+b.k*radii[j]
      const squared=dx*dx+dy*dy
      if(squared>=size*size)continue
      const scale=Math.sqrt(squared)/size
      a.k*=scale
      b.k*=scale
    }
  }
}
