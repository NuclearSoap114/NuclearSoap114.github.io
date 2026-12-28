import type { Caption, Page, Pin } from './star-layout'

const overlap=(a:Caption,b:Caption,padX:number,padY:number)=>
  Math.abs(a.x-b.x)<(a.w+b.w)/2+padX && Math.abs(a.y-b.y)<(a.h+b.h)/2+padY

// Typeset a few real place names around the map. These are annotations of
// existing points, not a second, curated feed. A name has to fit without
// obscuring a star, stealing a subject's touch target, or leaving the sheet.
export function printTitles(host:HTMLElement,page:Page) {
  const {pins,width,height,labels}=page
  const compact=width<620
  const budget=Math.min(12,Math.floor(width*height/(compact?48500:61500)))
  if(!budget||height<270)return
  const pen=document.createElement('canvas').getContext('2d')
  if(!pen)return
  const style=getComputedStyle(host)
  pen.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
  const ink:Caption[]=pins.map(p=>({x:p.x,y:p.y,w:2*p.r+2,h:2*p.r+2,key:p.note.id}))
  const occupied:Caption[]=[]
  const density=new Map<string,number>()
  const lanes=new Set<string>()
  const used=new Set<string>()
  const areaSize=new Map<string,number>()
  for(const p of pins)areaSize.set(p.group,(areaSize.get(p.group)||0)+1)
  const degree=(p:Pin)=>p.note.after.length+p.note.parents.length
  const ordered=pins.slice().sort((a,b)=>degree(b)-degree(a)||a.note.order-b.note.order)
  const sheet=document.createDocumentFragment()
  for(const p of ordered){
    if(occupied.length>=budget||!degree(p))break
    const n=p.note
    const count=density.get(p.group)??0
    const quota=Math.max(1,Math.round(budget*areaSize.get(p.group)!/pins.length))
    if(count>=quota || lanes.has(n.lane))continue
    const name=n.title
    const w=Math.max(compact?44:0,Math.ceil(pen.measureText(name).width)+8)
    if(w>(compact?102:144)||used.has(name)||name==='TCP 协议')continue
    const h=compact?24:20
    const gap=Math.ceil(p.r)+(compact?4:5)
    const shifts=[[0,1],[0,-1],[1,0],[-1,0]]
    for(const [dx,dy] of shifts){
      const x=p.x+(w/2+gap)*dx,y=p.y+(h/2+gap)*dy
      const box={x,y,w,h,key:'title/'+n.id}
      if(x-w/2<1||x+w/2>width-1||y-h/2<1||y+h/2>height-1)continue
      if(labels.some(l=>overlap(box,l,compact?6:12,compact?13:10)))continue
      if(ink.some(pt=>overlap(box,pt,2,2)))continue
      if(occupied.some(t=>overlap(box,t,compact?24:47,compact?28:49)))continue
      const a=document.createElement('a')
      a.href=n.url
      a.textContent=name
      a.dataset.peek=n.id
      a.dataset.inArea=n.area
      a.style.left=x+'px'
      a.style.top=y+'px'
      sheet.append(a)
      occupied.push(box)
      density.set(p.group,count+1)
      lanes.add(n.lane)
      used.add(name)
      break
    }
  }
  // The same geometry keeps the magnifier and ephemeral captions clear.
  page.labels=[...labels,...occupied]
  host.append(sheet)
}
