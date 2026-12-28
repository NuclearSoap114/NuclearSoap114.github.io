import {subjects,shelves,bookKey,fullMap,type Shelf,type Entry} from '../data/shelves'
import {pushView,rememberView} from './reading-history'
import {lessonSearch} from '../utils/lesson-terms'
import {Topics} from './zoom-names'
import {printTitles} from './atlas-titles'
import {LensNames} from './in-ink'
import {geometry,readingPage,titleWidth,arc,type TextBox} from './reading-layout'
import {drawPage,magnify,fitMarks,type Caption,type Vec,type Page} from './star-layout'
import {skyLink,type Lesson} from '../data/fields'

const make = <T extends keyof HTMLElementTagNameMap>(tag:T, text='', cls='') => {
  const node=document.createElement(tag)
  if(cls)node.className=cls
  if(text)node.textContent=text
  return node
}
const graphic = <T extends keyof SVGElementTagNameMap>(tag:T) => document.createElementNS('http://www.w3.org/2000/svg',tag)
const narrow = matchMedia('(max-width:760px), (max-height:520px) and (orientation:landscape)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const realMouse = matchMedia('(any-hover:hover) and (any-pointer:fine)')
const clamp=(v:number,l:number,h:number)=>Math.max(l,Math.min(h,v))

class BookAtlas extends HTMLElement {
  connectedCallback() {
    this.dispose?.()
    if(document.documentElement.classList.contains('reading-star'))return
    const bound = new AbortController()
    const {signal}=bound
    const find=<T extends HTMLElement=HTMLElement>(q:string)=>this.querySelector<T>(q)!
    const $=(q:string)=>Array.from(this.querySelectorAll<HTMLElement>(q))
    const encoded=this.querySelector('[data-book]')
    const items:Entry[]=encoded ? JSON.parse(encoded.textContent!) :
      (JSON.parse(document.getElementById('lessons')!.textContent!) as Lesson[]).map(bookKey)
    items.sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id))
    const catalogue=new Map(items.map(n=>[n.id,n]))
    const areaTags=$('[data-area]')
    const labels=find('.local-labels')
    const svg=this.querySelector<SVGSVGElement>('.ledger-ink')!
    const plot=find('.ledger-plot')
    const heading=find('[data-heading]')
    const total=find('[data-total]')
    const list=find('.shelf-list')
    const scroll=find('.shelf-scroll')
    const input=find<HTMLInputElement>('[data-look]')
    const select=find<HTMLSelectElement>('[data-group]')
    const tip=find('.hover-name')
    const first=find('[data-back]')
    const last=find('[data-all]')
    const inHome=this.classList.contains('in-home')
    const views=$('[data-view]') as HTMLAnchorElement[]
    const rail=Array.from(this.closest('.atlas-home')?.querySelectorAll<HTMLAnchorElement>('[data-shelf-link]')??[])
    const subject=this.querySelector<HTMLSelectElement>('[data-section]')
    const keyLine=find('.book-key')
    const printed=this.querySelector<HTMLElement>('.atlas-titles')
    let listing=false
    let area:Shelf|undefined, group='',query=''
    let region=items,shown=items
    let page:Page
    let peer=''
    let connection=''
    let active=''
    let points:SVGElement[]=[],paths:SVGPathElement[]=[],arrows:SVGPathElement[]=[]
    let captions:HTMLAnchorElement[]=[]
    let named=false
    let measured:TextBox[]=[]
    let buttons:HTMLElement[]=[]
    let cursor={x:0,y:0}, target={x:0,y:0}
    let zoom=0,aim=0,tick=0,prev=0,layoutTick=0
    let lastWidth=-1,lastHeight=-1
    let mouseIn=false
    let moving=false
    let enterTime=0
    let origin=new Map<string,Vec>()
    // A click belongs to the frame that was visible under the pointer.
    // The undistorted anchors are only for laying out a new page.
    const projected = new Map<string,Vec & {k:number}>()
    let pointer:Vec|undefined
    const makeOption=(v:string,l:string)=>{const o=make('option',l);o.value=v;return o}
    const articleUrl = (n:Entry) => n.url
    const pointURL = (n:Entry) => n.parents.length||n.after.length?skyLink(n.id):n.url

    const topics=new Topics(find('.zoom-names'))
    let focusLane=''
    const names=new LensNames(find('.lens-names'),articleUrl,inHome)
    let overName=false
    let delay=0,lastMove=0,holding=false
    let settled={x:0,y:0}
    const releaseAim=()=>{
      clearTimeout(delay)
      lastMove=0
      holding=false
    }
    const arrangeList=()=>{
      const children=document.createDocumentFragment()
      const renderRow=(note:Entry)=>{
        const row=make('div','','book-line')
        row.dataset.linked=note.id
        const caption=note.title==='TCP 协议'?note.title+' · '+(note.id==='tcp'?'首部字段':'时序习题'):note.title
        const link=make('a',caption,'title-link')
        link.href=articleUrl(note)
        if(note.practice){
          const icon=make('i','','lab-symbol')
          icon.setAttribute('role','img')
          icon.setAttribute('aria-label','动手算')
          icon.title='动手算'
          link.append(icon)
        }
        row.append(link)
        if(note.parents.length || note.after.length) {
          const more=make('a','','trail-link')
          more.href=skyLink(note.id)
          more.setAttribute('aria-label',note.label+'的先修与后续')
          more.title='查看先修与后续'
          more.innerHTML='<svg width="23" height="18" viewBox="0 0 23 18" fill="currentColor" aria-hidden="true"><path d="M3 13L10 4L20 11" stroke="currentColor" stroke-width="1.4" fill="none"/><circle cx="3" cy="13" r="2.7"/><circle cx="10" cy="4" r="2.7"/><circle cx="20" cy="11" r="2.7"/></svg>'
          row.append(more)
        }
        return row
      }
      for(const subject of area?[area]:Object.keys(shelves) as Shelf[]){
        const notes=shown.filter(n=>n.area===subject)
        if(!notes.length)continue
        if(!area){
          const title=make('h3',shelves[subject],'list-subject')
          title.append(make('small',notes.length+' 篇'))
          children.append(title)
        }
        for(const section of new Set(notes.map(n=>n.lane))){
          const set=notes.filter(n=>n.lane===section)
          const batch=make('section','','note-batch')
          const title=make(area?'h3':'h4',section)
          title.append(make('small',String(set.length)))
          batch.append(title,...set.map(renderRow))
          children.append(batch)
        }
      }
      if(!shown.length){
        const empty=make('p','没有找到这篇笔记。')
        if(group){
          const across=make('button','搜索整个'+subjects[area!])
          across.type='button'
          across.onclick=()=>{
            change(area,'')
            input.focus({preventScroll:true})
          }
          empty.append(across)
        }
        if(query){
          const across=make('button',inHome?'搜全站正文':'在所有学科中查找')
          across.type='button'
          across.onclick=event=>{
            event.stopPropagation()
            // Keep the query in memory. Do not send the search text in a URL.
            const handled=!window.dispatchEvent(new CustomEvent('notebook:search',{
              detail:query,cancelable:true
            }))
            if(!handled){
              across.textContent='前往笔记目录'
              across.onclick=()=>location.assign('/notes/')
            }
          }
          empty.append(across)
        }
        const reset=make('button','清除搜索')
        reset.type='button'
        reset.onclick=()=>{input.value='';input.dispatchEvent(new Event('input'));input.focus()}
        empty.append(reset)
        children.append(empty)
      }
      scroll.replaceChildren(children)
      scroll.scrollTop=0
    }

    const setInk=()=>{
      const frag=document.createDocumentFragment()
      paths=page.links.map(({start,end})=>{
        const edge=graphic('path')
        edge.dataset.source=start.note.id
        edge.dataset.sink=end.note.id
        edge.setAttribute('class','book-wire'+(start.group!==end.group?' distant':!named&&start.note.lane!==end.note.lane?' crossing':''))
        frag.append(edge)
        return edge
      })
      arrows=page.links.map(()=>{
        const arrow=graphic('path')
        arrow.setAttribute('class','flow-arrow')
        arrow.setAttribute('d','M-4 -3.1 1 0 -4 3.1')
        frag.append(arrow)
        return arrow
      })
      points=page.pins.map(p=>{
        const n=p.note
        const sparkle=!n.practice&&!named&&n.parents.length+n.after.length>=4
        const dot=(n.practice&&!inHome)||sparkle?graphic('path'):graphic('circle')
        dot.setAttribute('class','book-dot'+(n.practice?' working':!n.parents.length&&!n.after.length?' single':''))
        if(n.practice&&!inHome)dot.setAttribute('d','M-1.5 -9h3v5.4l3.9-3.9 2.1 2.1L3.6 -1.5H9v3H3.6l3.9 3.9-2.1 2.1-3.9-3.9V9h-3V3.6l-3.9 3.9-2.1-2.1 3.9-3.9H-9v-3h5.4l-3.9-3.9 2.1-2.1 3.9 3.9Z')
        else if(sparkle){
          const r=p.r*1.44,c=r*.19
          dot.setAttribute('class','book-dot glint')
          dot.setAttribute('d','M0 '+(-r)+'Q'+c+' '+(-c)+' '+r+' 0Q'+c+' '+c+' 0 '+r+'Q'+(-c)+' '+c+' '+(-r)+' 0Q'+(-c)+' '+(-c)+' 0 '+(-r)+'Z')
        }
        else dot.setAttribute('r',String(p.r))
        dot.dataset.pin=n.id
        dot.dataset.shelf=n.area
        frag.append(dot)
        return dot
      })
      svg.replaceChildren(frag)
      if(named) {
        for(const [i,e] of page.links.entries()){
          const path=arc(e.start,e.end,page,measured)
          paths[i].setAttribute('d',path.d)
          arrows[i].setAttribute('transform',path.arrow)
        }
      }
    }
    const brighten=(key:string,id='',lane='')=>{
      if(active===key && peer===id && focusLane===lane)return
      active=key;peer=id;focusLane=lane
      const n=catalogue.get(id)
      const related = new Set(n?[...n.parents,...n.after,id]:[])
      if(!area && mouseIn && (!inHome || (lane&&!id))) {
        topics.show(page,key,pointer,related,target,aim,inHome?lane:'')
        topics.emphasize(lane,id)
      }else topics.clear()
      if(printed) for(const mark of printed.children){
        const a=mark as HTMLAnchorElement
        a.classList.toggle('aside',!!key&&a.dataset.inArea!==key)
        a.classList.toggle('current',!!id&&a.dataset.peek===id)
      }
      this.toggleAttribute('data-looking',!!key)
      for (const [i,p] of page.pins.entries()){
        const dot=points[i]
        const near=related.has(p.note.id)
        const muted=!!key&&(p.group!==key || !!id || (!!lane&&p.note.lane!==lane))&&!near
        dot.classList.toggle('aside',muted)
        if(named){
          captions[i]?.classList.toggle('aside',muted)
          captions[i]?.classList.toggle('is-related',near)
        }
        dot.classList.toggle('partner',near)
        dot.classList.toggle('current',p.note.id===id)
      }
      for(const [i,wire] of page.links.entries()){
        const trace=id===wire.start.note.id||id===wire.end.note.id
        paths[i].classList.toggle('follow',trace)
        const muted=!!key&&!trace&&(!!id||(wire.start.group!==key&&wire.end.group!==key)||
          (!!lane&&wire.start.note.lane!==lane&&wire.end.note.lane!==lane))
        const outgoing=id===wire.start.note.id
        paths[i].classList.toggle('next-edge',outgoing)
        arrows[i].classList.toggle('next-edge',outgoing)
        paths[i].classList.toggle('aside',muted)
        arrows[i]?.classList.toggle('follow',trace)
        arrows[i]?.classList.toggle('aside',muted)
      }
      for (const a of buttons) a.classList.toggle('lit',key===(a.dataset.area||a.dataset.lane))
      if(!area)for(const link of rail)link.classList.toggle('lit',link.dataset.shelfLink===key)
      if(area){
        for(const row of $('[data-linked].lit'))row.classList.remove('lit')
        if(id) scroll.querySelector('[data-linked="'+id+'"]')?.classList.add('lit')
      }
    }
    // Use the same radius to highlight a region and to accept a click.
    // Blank paper between two subjects must remain inert.
    const reach=()=>Math.min(inHome?42:82,Math.max(32,Math.min(page.width,page.height)*.15))
    const pointRadius=()=>named?22:area?15:10
    const noteAt=(c:Vec)=>{
      let best=Infinity, match
      for(const p of page.pins){
        const mark=projected.get(p.note.id)??p
        const d=(c.x-mark.x)**2+(c.y-mark.y)**2
        if(d<best) {best=d;match=p}
      }
      return {p:match,d:Math.sqrt(best)}
    }
    const tipFor=(identity:string)=>{
      const n=catalogue.get(identity)
      if(!n || named){tip.hidden=true;return}
      if(tip.hidden||connection!==identity){
        tip.hidden=false
        connection=identity
        const title=n.title==='TCP 协议'?n.title+' · '+(n.id==='tcp'?'首部字段':'时序习题'):n.title
        tip.replaceChildren(make('small',n.lane),make('strong',title))
      }
    }
    const draw=(t:number)=>{
      tick=0
      const floatTime=Math.max(1,Math.min(50,t-(prev||t-15)))
      prev=t
      const k=reduced.matches?1:1-Math.exp(-floatTime/63)
      zoom+= (aim-zoom)*k
      if(Math.abs(aim-zoom)<.002)zoom=aim
      cursor.x+=(target.x-cursor.x)*k
      cursor.y+=(target.y-cursor.y)*k
      const progress=enterTime?clamp((t-enterTime)/445,0,1):1
      const mix=1-(1-progress)**4
      const coords=projected
      // Most of the sky sits outside the lens and can keep its SVG state.
      const changed=new Set<string>()
      // Preserve the touch geometry, thinning only the marks on small sheets.
      const weight=inHome&&!area?clamp(Math.sqrt(page.width*page.height/176000),.82,1):1
      const frame=page.pins.map(p=>{
        const last=origin.get(p.note.id)
        const xy=last&&mix<1 ? {x:last.x+(p.x-last.x)*mix,y:last.y+(p.y-last.y)*mix} : p
        return zoom?magnify(xy,cursor,zoom,page):{x:xy.x,y:xy.y,k:1}
      })
      if(zoom && !named)fitMarks(page,frame)
      for (let i=0;i<page.pins.length;i++){
        const p=page.pins[i],v=frame[i]
        const drawn=coords.get(p.note.id)
        if(drawn && drawn.x===v.x && drawn.y===v.y && drawn.k===v.k)continue
        coords.set(p.note.id,v)
        changed.add(p.note.id)
        const ink=inHome&&!named?(p.note.practice?.68:.84)*weight:1
        const scale=(p.note.practice?(inHome?1:p.r/9):1)*v.k*ink
        points[i].setAttribute('transform','translate('+v.x.toFixed(2)+' '+v.y.toFixed(2)+') scale('+scale.toFixed(3)+')')
      }
      if(!named)for (const [i,e] of page.links.entries()) {
        const a=coords.get(e.start.note.id)!,b=coords.get(e.end.note.id)!
        if(arrows[i].classList.contains('follow')){
          arrows[i].setAttribute('transform','translate('+(a.x*.42+b.x*.58)+' '+(a.y*.42+b.y*.58)+') rotate('+(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI)+')')
        }
        if(!changed.has(e.start.note.id) && !changed.has(e.end.note.id))continue
        paths[i].setAttribute('d','M'+a.x.toFixed(2)+' '+a.y.toFixed(2)+'L'+b.x.toFixed(2)+' '+b.y.toFixed(2))
      }
      tipFor(peer)
      if(!overName&&!holding){
        if(!named && mouseIn && (area||focusLane||peer) && (peer||zoom>.4||reduced.matches)){
          names.draw(t,page,coords,pointer??cursor,active,peer,focusLane,topics.boxes)
        }
        else names.clear()
      }
      moving=progress<1
      if (!moving) origin.clear()
      if (moving || zoom!==aim || (zoom&&Math.abs(cursor.x-target.x)+Math.abs(cursor.y-target.y)>.16)) tick=requestAnimationFrame(draw)
    }
    const request=()=>{if(!tick)tick=requestAnimationFrame(draw)}
    const resetHover=()=>{
      releaseAim()
      mouseIn=overName=false
      pointer=undefined
      plot.classList.remove('is-point','is-region')
      names.clear()
      topics.clear()
      aim=0
      if(!page)return
      brighten('')
      tip.hidden=true
      request()
    }

    const fit=(morph=false)=>{
      if(listing)return
      plot.classList.remove('is-point','is-region')
      this.style.removeProperty('--deep-min')
      const order=named ? geometry(shown,plot.clientWidth,plot.clientHeight):undefined
      if(order?.requiredHeight)this.style.setProperty('--deep-min',order.requiredHeight+'px')
      const width=plot.clientWidth,height=plot.clientHeight
      if(width<80 || height<80)return
      lastWidth=width;lastHeight=height
      projected.clear()
      pointer=undefined
      enterTime=0
      zoom=aim=0
      active=peer=connection=focusLane=''
      topics.clear()
      this.removeAttribute('data-looking')
      releaseAim()
      overName=false
      names.clear()
      tip.hidden=true
      const old=page
      const bounds:Caption[]=buttons.map(b=>({
        key:b.dataset.area??b.dataset.lane!,w:b.offsetWidth,h:b.offsetHeight,x:0,y:0
      }))
      page=order?readingPage(order,width,height):drawPage(shown,width,height,bounds,area,!!group)
      captions=[]
      measured=[]
      if(order){
        const tagWidth=titleWidth(width,order)
        labels.replaceChildren()
        captions=page.pins.map(p=>{
          const label=make('a','','ink-label')
          const span=make('span',p.note.label)
          label.append(span)
          label.dataset.pathLink=p.note.id
          label.href=articleUrl(p.note)
          label.setAttribute('aria-label','阅读《'+p.note.title+'》')
          label.title=p.note.title
          Object.assign(label.style,{left:p.x+'px',top:p.y+'px',width:tagWidth+'px'})
          labels.append(label)
          return label
        })
        const field=plot.getBoundingClientRect()
        measured=captions.map(a=>{
          const b=a.firstElementChild!.getBoundingClientRect()
          return {x:b.left+b.width/2-field.left,y:b.top+b.height/2-field.top,w:b.width,h:b.height}
        })
      }
      if(old && !named && morph && !reduced.matches){
        enterTime=performance.now()
        origin=new Map(old.pins.map(n=>[n.note.id,{x:n.x*width/old.width,y:n.y*height/old.height}]))
      }
      for (const [i,c] of bounds.entries()){
        Object.assign(buttons[i].style,{left:c.x+'px',top:c.y+'px'})
      }
      if(printed){
        printed.replaceChildren()
        if(!area)printTitles(printed,page)
      }
      setInk()
      request()
    }
    const update=(animate=true)=>{
      const scoped=!!area
      // Measure interactive captions only after releasing the static directory layout.
      if(!this.hasAttribute('data-ready')){
        for(const link of areaTags)link.setAttribute('href',fullMap(link.dataset.area as Shelf))
        this.setAttribute('data-ready','')
      }
      region=area?items.filter(n=>n.area===area):items
      const lanes=new Set(region.map(n=>n.lane))
      if(!lanes.has(group))group=''
      this.toggleAttribute('data-focused',scoped)
      this.toggleAttribute('data-list',listing)
      plot.hidden=keyLine.hidden=listing
      if(subject){
        subject.hidden=!listing
        subject.value=area??''
      }
      for(const a of views){
        const listView=a.dataset.view==='list'
        if(listView===listing)a.setAttribute('aria-current','page')
        else a.removeAttribute('aria-current')
        a.href=viewUrl(area,group,listView)
      }
      for(const a of rail){
        const key=a.dataset.shelfLink as Shelf
        a.href=viewUrl(key,'',listing)
        if(key===area)a.setAttribute('aria-current','true')
        else a.removeAttribute('aria-current')
        a.classList.remove('lit')
      }
      const matches=lessonSearch(query)
      shown=region.filter(n=>(!group||group===n.lane)&&matches([n.title,n.label,n.section,n.lane,n.aliases,area?'':shelves[n.area]].join(' ')))
      named=!listing&&!!area&&!!shown.length&&(!!group||!!query||lanes.size===1)&&shown.length<=22
      this.toggleAttribute('data-part',named)
      find('.mouse-hint').textContent=!shown.length?'换个关键词试试':named?'点篇名阅读，点相连的星看先修':area?'点专题放大，点篇名阅读':'移近看专题，点学科放大'
      find('.touch-hint').textContent=!shown.length?'换个词试试':named?'点篇名阅读':area?'轻点专题放大':'轻点学科放大'
      find('.legend-hub').hidden=named||!shown.some(n=>!n.practice&&n.parents.length+n.after.length>=4)
      find('.legend-lab').hidden=!shown.some(n=>n.practice)
      const present=new Set(shown.map(n=>n.id))
      find('.legend-wire').hidden=!shown.some(n=>n.parents.some(p=>present.has(p)))
      this.toggleAttribute('data-dense',shown.length>75)
      this.toggleAttribute('data-no-hits',!shown.length)
      first.hidden=last.hidden=!area
      list.hidden=!listing&&!area
      find('.ledger-labels').hidden=scoped
      labels.hidden=!area
      heading.textContent=area?(group || (inHome?shelves[area]:subjects[area])):inHome?'全部笔记':'学习星图'
      heading.toggleAttribute('data-long-title',heading.textContent.length>=7)
      total.textContent=shown.length+' 篇'
      const expand=this.querySelector<HTMLAnchorElement>('.expand-sky')
      if(expand) expand.href=fullMap(area)+(group?'&lane='+encodeURIComponent(group):'')
      first.setAttribute('aria-label',group?'返回学科':listing?'全部学科':'退回全图')
      labels.replaceChildren()
      if(area||listing){
        select.hidden=!area||lanes.size<2
        select.replaceChildren(makeOption('','全部专题'),...[...lanes].map(name=>makeOption(name,name)))
        select.value=group
        const scope=area?'搜本学科':'搜标题或专题'
        input.placeholder=group?'搜本专题':scope
        input.setAttribute('aria-label',group?'在'+group+'中查找':scope)
        arrangeList()
        // A large result set uses the same interactive chapter map, with
        // counts for matching articles only. Narrow searches can show titles.
        if(!listing&&!group&&!named&&lanes.size>1) {
          for (const lane of new Set(shown.map(n=>n.lane))){
            const b=make('button',lane)
            b.dataset.lane=lane
            b.type='button'
            b.append(make('sup',String(shown.filter(n=>n.lane===lane).length)))
            labels.append(b)
          }
        }
      }
      buttons=area?$('[data-lane]'):areaTags
      find('.book-announce').textContent=heading.textContent+'，'+total.textContent
      fit(animate)
    }
    // A query belongs to this browser history entry, never to a link or
    // a shared URL. Keep the list position when returning from an article.
    const remember=()=>{
      if((new URLSearchParams(location.search).get('area')||undefined)!==area)return
      // Remember a keyboard reader's exact link. A pointer visit should
      // return at the same scroll position without synthesising a focus ring.
      const focus=this.querySelector<HTMLAnchorElement>('a:focus-visible')
      const title=focus?.closest('.atlas-titles')?focus.dataset.peek:undefined
      if(!area&&!listing&&!title)return
      const row=focus?.closest<HTMLElement>('[data-linked]')
      const article=title??row?.dataset.linked??focus?.dataset.pathLink
      const position=title?'title':article?(row?(focus?.classList.contains('trail-link')?'trail':'row'):'plot'):''
      const top=inHome&&narrow.matches?window.scrollY:0
      const bookView={area,group,listing,query:input.value,offset:scroll.scrollTop,top,article,position}
      const last=history.state?.bookView
      // A plain topic already has its complete state in the address. Avoid
      // redundant replaceState calls when browsing many topics in WebKit.
      if(!last&&!bookView.query&&!bookView.offset&&!article&&!top)return
      if(last&&last.area===area&&last.group===group&&!!last.listing===listing&&last.query===bookView.query&&last.offset===bookView.offset&&last.top===top&&last.article===article&&last.position===position)return
      rememberView({...history.state,bookView})
    }
    const viewUrl=(key:Shelf|undefined,lane:string,asList:boolean)=>{
      const u=new URL(location.href)
      if(inHome){
        u.searchParams.set('home','')
        if(asList)u.searchParams.set('view','list')
        else u.searchParams.delete('view')
      }
      if(key)u.searchParams.set('area',key);else u.searchParams.delete('area')
      if(lane)u.searchParams.set('lane',lane);else u.searchParams.delete('lane')
      return (u.pathname+u.search).replace(/([?&])home=(?=&|$)/,'$1home')
    }
    const change=(key?:Shelf,lane='',push=true,keyboard=false,asList=listing)=>{
      resetHover()
      if(push)remember()
      const previousArea=area
      const previousList=listing
      listing=asList
      area=key;group=lane
      // Search within a chapter, then back out to all matches. Keep the
      // words in this history entry, never in the public link.
      if(!key || key!==previousArea)input.value=query=''
      if(push) {
        const url=viewUrl(key,lane,listing)
        const bookView=query?{area:key,group:lane,listing,query:input.value,offset:0}:null
        const data={...history.state,bookOpen:true,plate:true,bookView,url}
        if(!pushView(data,url))return
      }
      update(previousList===listing)
      if(previousList!==listing&&!reduced.matches){
        const surface=listing?list:plot
        surface.animate?.([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
          {duration:195,easing:'cubic-bezier(.2,.75,.25,1)'})
      }
      if(previousList!==listing && !key){
        if(narrow.matches)window.scrollTo({top:0,behavior:'instant'})
        if(keyboard)views.find(a=>a.hasAttribute('aria-current'))?.focus({preventScroll:true})
        return
      }
      if(inHome && !key && previousArea && narrow.matches) {
        window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})
      } else if(key && ((narrow.matches && (!previousArea || this.getBoundingClientRect().top < -32)) || (!previousArea && this.getBoundingClientRect().bottom>innerHeight+60))) {
        this.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
      }
      if(keyboard)(key?first:listing?input:areaTags.find(b=>b.dataset.area===previousArea))?.focus({preventScroll:true})
    }
    const restore=()=>{
      if(inHome&&location.pathname!=='/')return
      const u=new URLSearchParams(location.search)
      const id=u.get('area') as Shelf
      area=Object.hasOwn(shelves,id)?id:undefined
      group=area?u.get('lane')||'':''
      listing=inHome&&u.get('view')==='list'
      const checkpoint=history.state?.bookView
      const saved=checkpoint && checkpoint.area===area && !!checkpoint.listing===listing && checkpoint.group===group ? checkpoint : null
      input.value=typeof saved?.query==='string'?saved.query:''
      query=input.value.trim()
      update(false)
      if(saved && Number.isFinite(saved.offset))scroll.scrollTop=saved.offset
      // A mobile browser can restore scroll before the rows exist. Apply
      // the original reading position once the list has its full height.
      if(inHome&&narrow.matches&&Number.isFinite(saved?.top)&&!location.hash){
        const route=location.href
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if(this.isConnected&&location.href===route&&Math.abs(window.scrollY-saved.top)>2)
            window.scrollTo({top:saved.top,behavior:'instant'})
        }))
      }
      if(saved?.article&&catalogue.has(saved.article)){
        const id=CSS.escape(saved.article)
        const target=saved.position==='title'?'.atlas-titles [data-peek="'+id+'"]'
          :saved.position==='plot'?'[data-path-link="'+id+'"]'
          :'[data-linked="'+id+'"] .'+(saved.position==='trail'?'trail-link':'title-link')
        requestAnimationFrame(()=>{
          if(this.isConnected&&document.activeElement===document.body)
            this.querySelector<HTMLAnchorElement>(target)?.focus({preventScroll:true})
        })
      }
    }
    const move=(e:PointerEvent,resume=false)=>{
      if(!page || !realMouse.matches || e.pointerType==='touch'||moving||document.documentElement.classList.contains('unfolding'))return
      const pointed=(resume?document.elementFromPoint(e.clientX,e.clientY):e.target) as HTMLElement|null
      if(!pointed||!plot.contains(pointed))return
      const over=pointed.closest<HTMLElement>('[data-peek]')
      const now=performance.now()
      const finger={x:e.clientX,y:e.clientY}
      clearTimeout(delay)
      if(!resume&&!named&&!over&&mouseIn&&lastMove&&(holding||overName||now-lastMove>100)&&names.approaches(settled,finger)){
        holding=true
        delay=window.setTimeout(()=>move(e,true),210)
        return
      }
      settled=finger
      holding=false
      lastMove=now
      overName=!!over
      if(over){
        const note=catalogue.get(over.dataset.peek!)!
        brighten(area?note.lane:note.area,note.id,area?'':note.lane)
        request()
        return
      }
      const r=plot.getBoundingClientRect()
      const x=clamp(e.clientX-r.left,0,page.width),y=clamp(e.clientY-r.top,0,page.height)
      const island=pointed.closest<HTMLElement>('[data-reach]')
      const directLink=pointed.closest<HTMLElement>('[data-path-link]')
      pointer={x,y}
      const hit=noteAt(pointer)
      if(!hit.p)return
      const label=pointed.closest<HTMLElement>('[data-area],[data-lane]')
      // Snap across the entire clickable disc. Even its outermost pixel
      // should stay over the same note when the lens has finished moving.
      target=hit.d<pointRadius()?{x:hit.p.x,y:hit.p.y}:{x,y}
      if(!mouseIn)cursor={...target}
      mouseIn=true
      if(named){
        const close=hit.d<pointRadius()
        plot.classList.toggle('is-point',close&&!directLink)
        brighten('detail',directLink?.dataset.pathLink??(close?hit.p.note.id:''))
        return
      }
      const direct=label?.dataset.area??label?.dataset.lane
      const picked=direct||island?.dataset.inArea
      const key=picked??(hit.d<reach()?hit.p.group:'')
      plot.classList.toggle('is-region',!!key)
      const lane=!area&&key?(island?.dataset.reach||(!direct&&hit.d<65?hit.p.note.lane:'')):''
      aim=reduced.matches||!key?0:direct&&!area?.33:1
      const body=!picked&&hit.d<pointRadius()?hit.p.note.id:''
      const mark = projected.get(hit.p.note.id)
      if(body && mark && zoom>0 && (Math.hypot(mark.x-hit.p.x,mark.y-hit.p.y)>2 ||
          Math.hypot(x-hit.p.x,y-hit.p.y)>=pointRadius()-.1)) {
        // Catch an enlarged neighbour where the reader aimed. If we centre
        // the lens again now, the selected star runs away from the pointer.
        target={...cursor}
        aim=zoom
      }
      plot.classList.toggle('is-point',!!body)
      brighten(key,body,lane)
      request()
    }
    plot.addEventListener('pointermove',move,{signal,passive:true})
    plot.addEventListener('pointerleave',resetHover,{signal})
    plot.addEventListener('click',e=>{
      if(!page || e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||(e.target as Element).closest('[data-path-link],[data-peek]')) return
      const section=(e.target as Element).closest<HTMLElement>('[data-reach]')
      if(section) {
        e.preventDefault()
        change(section.dataset.inArea as Shelf,section.dataset.reach,true,e.detail===0)
        return
      }
      const label=(e.target as Element).closest<HTMLElement>('[data-area],[data-lane]')
      if(label) {
        e.preventDefault()
        if(label.dataset.area)change(label.dataset.area as Shelf,'',true,e.detail===0)
        else change(area,label.dataset.lane,true,e.detail===0)
        return
      }
      const rect=plot.getBoundingClientRect()
      const nearest=noteAt({x:e.clientX-rect.left,y:e.clientY-rect.top})
      if(!nearest.p||nearest.d>=reach())return
      const n=nearest.p.note
      const canHover=realMouse.matches && mouseIn
      if((canHover||named)&&nearest.d<pointRadius()){
        location.assign(pointURL(n))
      } else if(!area) change(n.area)
      else if(!named&&!group) change(area,n.lane)
    },{signal})
    plot.addEventListener('focusin',event=>{
      const label=(event.target as HTMLElement).closest<HTMLElement>('[data-area],[data-lane]')
      if(label&&page)brighten(label.dataset.area||label.dataset.lane!)
      const target=event.target as HTMLElement
      const id=target.dataset.pathLink
      if(id&&page)brighten('detail',id)
      const key=target.closest('.atlas-titles')&&target.dataset.peek
      const note=key?catalogue.get(key):undefined
      if(note&&page)brighten(note.area,note.id,note.lane)
    },{signal})
    plot.addEventListener('focusout',resetHover,{signal})
    const inspect=(e: Event)=>{
      if(!page||listing)return
      const key=(e.target as HTMLElement).closest<HTMLElement>('[data-linked]')?.dataset.linked
      const note=key?catalogue.get(key):undefined
      if(note){brighten(named?'detail':note.lane,key);request()}
    }
    for(const type of ['pointerover','focusin'])scroll.addEventListener(type,inspect,{signal})
    for(const type of ['pointerleave','focusout'])scroll.addEventListener(type,resetHover,{signal})
    for(const link of [...views,...rail]){
      link.addEventListener('click',event=>{
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
        event.preventDefault()
        if(link.dataset.view){
          const next=link.dataset.view==='list'
          if(next!==listing)change(area,group,true,false,next)
        }else {
          const key=link.dataset.shelfLink as Shelf
          if(key===area&&query&&!group){
            input.value=query=''
            update(false)
            remember()
          }else if(key!==area||group)change(key,'',true,event.detail===0)
        }
      },{signal})
    }
    for(const link of rail){
      const peek=()=>{if(!area&&!listing&&page)brighten(link.dataset.shelfLink!)}
      for(const type of ['focus','pointerenter'])link.addEventListener(type,peek,{signal})
      for(const type of ['blur','pointerleave'])link.addEventListener(type,resetHover,{signal})
    }
    subject?.addEventListener('change',()=>change((subject.value||undefined) as Shelf|undefined),{signal})
    this.addEventListener('click',remember,{capture:true,signal})
    window.addEventListener('pagehide',remember,{signal})
    scroll.addEventListener('scrollend',remember,{passive:true,signal})
    const filterNotes=()=>{
      query=input.value.trim()
      update(false)
      // Mobile lists scroll with the document. A new search should show the
      // first match even when the sticky input started hundreds of rows down.
      if(narrow.matches&&list.getBoundingClientRect().top<0)
        list.scrollIntoView({block:'start',behavior:'instant'})
      remember()
    }
    input.addEventListener('input',filterNotes,{signal})
    select.addEventListener('change',()=>change(area,select.value),{signal})
    first.onclick=e=>change(group?area:undefined,'',true,e.detail===0)
    last.onclick=e=>change(undefined,'',true,e.detail===0)
    document.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||(!area&&!listing))return
      if(document.querySelector('dialog[open], #navbar [aria-expanded="true"], #blog-welcome:not([hidden])'))return
      if(input.value){input.value='';filterNotes();return}
      change(group?area:undefined,'',true,true,!!area&&listing)
    },{signal})
    const observer=new ResizeObserver(()=>{
      if(lastWidth===plot.clientWidth&&lastHeight===plot.clientHeight)return
      cancelAnimationFrame(layoutTick)
      layoutTick=requestAnimationFrame(()=>fit())
    })
    observer.observe(plot)
    window.addEventListener('popstate',restore,{signal})
    window.addEventListener('blur',resetHover,{signal})
    restore()
    // A link sent from an open subject should land exactly where a tap does.
    // A history traversal already carries a reading position of its own.
    if (inHome && area && narrow.matches && !history.state?.bookView && !location.hash) {
      requestAnimationFrame(()=>{
        if(this.isConnected && area && window.scrollY < 2) this.scrollIntoView({block:'start',behavior:'instant'})
      })
    }
    this.dispose=()=>{
      releaseAim()
      bound.abort();observer.disconnect()
      cancelAnimationFrame(layoutTick);cancelAnimationFrame(tick)
    }
  }
  private dispose?:()=>void
  disconnectedCallback(){this.dispose?.()}
}
if(!customElements.get('book-atlas'))customElements.define('book-atlas',BookAtlas)
