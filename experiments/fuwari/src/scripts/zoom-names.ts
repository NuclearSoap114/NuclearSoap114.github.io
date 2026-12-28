import {fullMap,type Shelf} from '../data/shelves'
import {magnify,type Page,type Vec,type Caption,type Pin} from './star-layout'

type Located=Caption&{element:HTMLAnchorElement}
const pad=(a:Caption,b:Caption,x:number,y:number)=>
  Math.abs(a.x-b.x)<(a.w+b.w)/2+x&&Math.abs(a.y-b.y)<(a.h+b.h)/2+y
const average=(pins:Pin[],key:'x'|'y')=>pins.reduce((sum,p)=>sum+p[key],0)/pins.length
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))

// Temporary topic labels rest on the paper, not on the atoms of the lens.
// A reader can move off the centre of the subject and onto a real link.
export class Topics {
  private key=''
  private last=''
  private sheet?:Page
  boxes:Located[]=[]
  constructor(private host:HTMLElement){}
  clear(){
    if(this.boxes.length)this.host.replaceChildren()
    this.key=this.last=''
    this.boxes=[]
  }
  show(page:Page,shelf:string,avoid:Vec|undefined,related:Set<string>,centre:Vec,power:number,only=''){
    const identity=shelf+'/'+only
    if(this.key===identity&&this.sheet===page)return
    this.clear()
    if(!shelf||page.width<550)return
    this.key=identity
    this.sheet=page
    const tag=page.labels.find(a=>a.key===shelf)
    if(!tag)return
    const entries=new Map<string,Pin[]>()
    for(const p of page.pins){
      if(p.group!==shelf)continue
      if(!entries.has(p.note.lane))entries.set(p.note.lane,[])
      entries.get(p.note.lane)!.push(p)
    }
    if(entries.size<2)return
    const layers:Located[]=[]
    for(const [key,group] of entries){
      if(only&&only!==key)continue
      const element=document.createElement('a')
      element.dataset.reach=key
      element.dataset.inArea=shelf
      element.href=fullMap(shelf as Shelf)+'&lane='+encodeURIComponent(key)
      element.tabIndex=-1
      const unit=document.createElement('sup')
      unit.textContent=String(group.length)
      element.append(key,unit)
      this.host.append(element)
      layers.push({x:average(group,'x'),y:average(group,'y'),key,w:0,h:0,element})
    }
    for(const item of layers){
      item.w=item.element.offsetWidth
      item.h=item.element.offsetHeight
    }
    const occupied=page.labels.slice()
    // Keep the next step readable at its magnified position. The links stay
    // put while the reader moves across a single subject.
    if(related.size)for(const pin of page.pins){
      if(!related.has(pin.note.id))continue
      const {x,y}=magnify(pin,centre,power,page)
      occupied.push({x,y,w:10,h:10,key:pin.note.id})
    }
    // A newly printed link must never intercept the click that summoned it.
    if(avoid)occupied.push({...avoid,w:46,h:45,key:''})
    for(const opt of layers){
      const {x,y}=opt
      let low=Infinity,position:Vec|undefined
      const max=page.width>880?128:169
      for(let radius=0;radius<=max;radius+=9){
        const count=radius?16:1
        for(let i=0;i<count;i++){
          const angle=(i+.15)*2*Math.PI/count
          const cx=clamp(x+Math.cos(angle)*radius,opt.w/2+2,page.width-opt.w/2-2)
          const cy=clamp(y+Math.sin(angle)*radius,opt.h/2+3,page.height-opt.h/2-3)
          const box={...opt,x:cx,y:cy}
          if(occupied.some(other=>pad(box,other,8,12)))continue
          let cost=(cx-x)**2+(cy-y)**2
          if(cost>=low)continue
          for(const p of page.pins){
            const dx=Math.abs(cx-p.x),dy=Math.abs(cy-p.y)
            if(dx<opt.w*.5+p.r&&dy<opt.h*.5+p.r)cost+=p.note.practice?1450:500
            if(cost>low)break
          }
          if(cost<low){low=cost;position={x:cx,y:cy}}
        }
        if(radius*radius>low+120)break
      }
      if(!position){opt.element.remove();continue}
      Object.assign(opt,position)
      this.boxes.push(opt)
      occupied.push(opt)
      opt.element.style.left=opt.x+'px'
      opt.element.style.top=opt.y+'px'
    }
  }
  emphasize(lane:string,id:string){
    const now=lane+'/'+id
    if(this.last===now)return
    this.last=now
    for(const b of this.boxes){
      b.element.classList.toggle('selected',lane===b.key)
      b.element.classList.toggle('quiet',!!lane&&lane!==b.key)
    }
  }
}
