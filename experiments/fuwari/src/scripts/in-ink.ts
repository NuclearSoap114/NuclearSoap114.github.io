import type {Page,Pin,Vec} from './star-layout'
import type {Entry} from '../data/shelves'

type Box=Vec&{w:number;h:number}
const near=(a:Box,b:Box,pad:number)=>
  Math.abs(a.x-b.x)<(a.w+b.w)*.5+pad&&Math.abs(a.y-b.y)<(a.h+b.h)*.5+pad
const move=(point:Vec)=>'translate3d('+point.x.toFixed(1)+'px,'+point.y.toFixed(1)+'px,0) translate(-50%,-50%)'
const widthOf=(name:string)=>[...name].reduce((sum,char)=>sum+(/[\x00-\x7F]/.test(char)?8.3:14),0)+8
// When a name is trapped between the paper edge and a heading, its
// nearest free rectangle touches a side of one of those obstacles.
function closestSpace(mark:Vec, width:number, page:Page, blocked:Box[]) {
  const w=width/2
  const xs=[mark.x,w+2,page.width-w-2],ys=[mark.y,12,page.height-12]
  for(const box of blocked){
    const dx=box.w/2+w+2,dy=box.h/2+12
    xs.push(box.x-dx,box.x+dx)
    ys.push(box.y-dy,box.y+dy)
  }
  let cost=Infinity, offset:Vec|undefined
  for(const x of xs)if(x>=w&&x<=page.width-w){
    for(const y of ys)if(y>=12&&y<=page.height-12){
      const d=(mark.x-x)**2+(mark.y-y)**2
      if(d>=cost) continue
      const box={x,y,w:width,h:20}
      if(blocked.some(b=>near(box,b,1.75)))continue
      cost=d
      offset={x:x-mark.x,y:y-mark.y}
    }
  }
  return offset
}

type Mark=Vec&{k:number}
type Name={element:HTMLAnchorElement;offset:Vec}
// Semantic zoom. Names come from the actual nearest notes. A name has no
// priority based on the publication date, popularity or an editor's picks.
export class LensNames {
  private live=new Map<string,Name>()
  private origin={x:-500,y:-500}
  private lastGroup=''
  private lastHit=''
  private clampAt=0
  constructor(private host:HTMLElement,private url:(note:Entry)=>string){}
  clear(){
    if(this.live.size)this.host.replaceChildren()
    this.live.clear()
    this.lastGroup=''
  }
  // When the hand leaves a star for one of its captions the lens must
  // hold still. Intersect that ray with the actual printed rectangles.
  approaches(start:Vec, to:Vec){
    const dx=to.x-start.x,dy=to.y-start.y
    const distance=Math.hypot(dx,dy)
    if(!this.live.size||distance>237)return false
    if(distance<5)return true
    for(const {element} of this.live.values()){
      const b=element.getBoundingClientRect()
      const vx=b.left+b.width/2-start.x,vy=b.top+b.height/2-start.y
      const along=(vx*dx+vy*dy)/distance
      const across=Math.abs(vy*dx-vx*dy)/distance
      const horizontal=Math.abs(dx)/distance,vertical=Math.abs(dy)/distance
      if(along < distance-7-horizontal*b.width*.5-vertical*b.height*.5) continue
      if(across < 7+horizontal*b.height*.5+vertical*b.width*.5) return true
    }
    return false
  }
  draw(t:number,page:Page,coords:Map<string,Mark>,cursor:Vec,key:string,peer:string,lane:string,labels:Box[]){
    if(!key){this.clear();return}
    const travel=Math.hypot(this.origin.x-cursor.x,this.origin.y-cursor.y)
    const again=key+lane!==this.lastGroup||peer!==this.lastHit||travel>13||t>this.clampAt
    const old=this.live
    const place=(a:Name,p:Vec)=>a.element.style.transform=move({x:a.offset.x+p.x,y:a.offset.y+p.y})
    if(!again){
      for(const [id,n] of old)place(n,coords.get(id)!)
      return
    }
    this.clampAt=t+100
    this.origin={...cursor}
    this.lastGroup=key+lane
    this.lastHit=peer
    const dim=page.width<600
    const radius=Math.min(page.width*.34,page.height*.54,218)
    const pad=dim?3:5
    const avoid:Box[]=[...page.labels,...labels,{...cursor,w:25,h:26}]
    const dots:Box[]=[],candidates:{p:Pin;d:number}[]=[]
    const focused=peer?page.pins.find(p=>p.note.id===peer)?.note:undefined
    const trace=new Set(focused?[...focused.parents,...focused.after]:[])
    for(const p of page.pins){
      const m=coords.get(p.note.id)!
      const r=p.r*m.k
      dots.push({x:m.x,y:m.y,w:r*2,h:r*2})
      const d=(m.x-cursor.x)**2+(m.y-cursor.y)**2
      if(p.note.id===peer){candidates.push({p,d:-Infinity});continue}
      if(d>radius*radius)continue
      if(trace.size?!trace.has(p.note.id):key!==p.group||!!lane&&lane!==p.note.lane)continue
      candidates.push({p,d:d-(old.has(p.note.id)?4200:0)})
    }
    candidates.sort((a,b)=>a.d-b.d)
    this.live=new Map<string,Name>()
    for(const {p} of candidates.slice(0,24)){
      if(this.live.size>=(dim?3:5))break
      const name=p.note.label
      if(name.length>14)continue
      const id=p.note.id
      const m=coords.get(id)!
      const previous=old.get(id)
      const width=widthOf(name),h=20
      const r=Math.max(id===peer?20:0,m.k*p.r+pad+1)
      const x=width/2+r,y=h/2+r
      const shifts:Vec[]=[{x:0,y:-y},{x:0,y},{x,y:0},{x:-x,y:0},
        {x:width*.36,y:-y},{x:-width*.36,y:-y},{x:width*.36,y},{x:-width*.36,y}]
      if(previous)shifts.unshift(previous.offset)
      // Allow the active title a little extra room in a crowded fork.
      // Its caption may cover a dim, unrelated point, never a topic label.
      if (id===peer) {
        // Slide a name sideways along the top and bottom of its star.
        // Near the paper edge there may be room on only one side.
        for(const delta of [0,12,24,36,48]){
          for (const side of [-1,1]) {
            for(const shift of [0,-.25,.25,-.51,.51,-.78,.78]){
              shifts.push({x:width*shift,y:side*(y+delta)})
            }
            if(delta<36)for(const dy of [0,12,-12,24,-24])shifts.push({x:side*(x+delta),y:dy})
          }
        }
      }
      const free=(shift:Vec,barriers:Box[],gap:number)=>{
        const box={x:m.x+shift.x,y:m.y+shift.y,w:width,h}
        return box.x>=width/2&&box.y>=12&&box.x<=page.width-width/2&&box.y<=page.height-12
          && !avoid.some(other=>near(box,other,gap))
          && !barriers.some(other=>near(box,other,1.75))
      }
      let offset=shifts.find(candidate=>free(candidate,dots,pad))
      if(!offset && id===peer) {
        const important=dots.filter((_,i)=>trace.has(page.pins[i].note.id)||page.pins[i].note.id===id)
        offset=shifts.find(candidate=>free(candidate,important,1.75))
          ?? closestSpace(m,width,page,[...avoid,...important])
      }
      if(offset) {
        const element=previous?.element??document.createElement('a')
        if(!previous){
          element.dataset.peek=id
          element.href=this.url(p.note)
          element.textContent=name
          element.tabIndex=-1
          this.host.append(element)
        }
        element.classList.toggle('target-text',id===peer)
        const item={element,offset}
        this.live.set(id,item)
        place(item,m)
        avoid.push({x:m.x+offset.x,y:m.y+offset.y,w:width,h})
      }
    }
    for(const [id,item] of old)if(!this.live.has(id))item.element.remove()
  }
}
