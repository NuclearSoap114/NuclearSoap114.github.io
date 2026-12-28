import {shelves,shelfOf,fullMap,lane,type Shelf} from '../data/shelves'
import { fields, skies, skyLink, type Lesson } from '../data/fields'
import { lineage } from '../utils/order'
import { pushView, rememberView } from './reading-history'
import { lessonSearch } from '../utils/lesson-terms'
import { fieldSky, nearSky, renderChart } from './constellations'

const el = <T extends HTMLElement=HTMLElement>(id: string) => document.getElementById(id) as T
const lessons: Lesson[] = JSON.parse(el('lessons').textContent!)
const index = new Map(lessons.map(n => [n.id,n]))
const lookup = (id: string) => index.get(id)!
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const chart = el('chart')
const library = el<HTMLDialogElement>('library')
const panorama = el<HTMLDialogElement>('panorama')
const query = el<HTMLInputElement>('query')
const results = el('results')
const area = el('map-area')
const widechart = el('widechart')
const skyFor = (n:Lesson) => skies.find(s=>s.fields.includes(n.field))!
let selected: Lesson
let goal: Lesson
let marker: Lesson|undefined
let routeFor: Lesson
let course: Shelf
let mode: 'route'|'all' = 'all'
// Keep searches inside this browser history entry. A shared URL only contains
// the short public note ID, never a reader's search or a local vault path.
const old = history.state?.sky
const parseFilter=(key:string):Shelf|''=>key==='ds'?'algo':Object.hasOwn(shelves,key)?key as Shelf:''
let filter=parseFilter(old?.filter)
query.value=old?.query || ''
let resultPosition = old?.position || 0
type Stop = {id:string;goal:string}
let visited: Stop[] = old?.visited ?? []
const save = (push=false) => {
  const state = {source:'atlas',sky:{query:query.value,filter,position:resultPosition,visited}}
  if (!selected) {rememberView({...history.state, ...state});return}
  const url=skyLink(selected.id)+(selected.id===goal.id?'':'&goal='+goal.id)
  if (push) pushView(state,url)
  else rememberView(state,url)
}
const readingUrl = (n: Lesson, end: Lesson) => n.url+'?route='+
  (lineage(end,index).has(n.id) ? end.id : n.id)
const gap = (from: Lesson, to: Lesson) => {
  const missing = lineage(to,index)
  missing.delete(to.id)
  for(const id of lineage(from,index)) missing.delete(id)
  return lessons.filter(n=>missing.has(n.id))
}
const gapText = (from: Lesson, to: Lesson, full=false) => {
  const extra = gap(from,to)
  if(!extra.length) return ''
  if(!full && extra.length>1) return '还需 '+extra.length+' 篇前置'
  return '还需先读'+extra.map(n=>'《'+n.label+'》').join('、')
}
const text = <T extends keyof HTMLElementTagNameMap>(tag:T, label:string, kind?: string) => {
  const node = document.createElement(tag)
  node.textContent=label
  if(kind) node.className=kind
  return node
}
const go = (n:Lesson, label:string) => {
  const b = text('button',label)
  b.type='button'
  b.dataset.id=n.id
  return b
}
function redraw() {
  preview()
  const sky = nearSky(selected,index,chart.clientWidth,chart.clientHeight,goal)
  renderChart(chart,sky,selected,index)
  const count=selected.after.length
  const shown=sky.points.filter(p=>selected.after.includes(p.id)).length
  const tip=el('plot-tip')
  if(!count&&!Object.keys(selected.needs).length)tip.textContent='无需先修'
  else tip.replaceChildren('先修',text('span','⟶'),shown<count?'后续 '+shown+' / '+count+' 篇':'后续')
  el('successors').textContent=(shown<count?'全部后续 ':'后续 ')+count+' 篇 →'
  chart.classList.toggle('has-goal',selected!==goal)
  if(selected!==goal) {
    const route=lineage(goal,index)
    for (const edge of chart.querySelectorAll<SVGGElement>('g')) {
      if(route.has(edge.dataset.to!) && route.has(edge.dataset.from!)) {
        edge.classList.add('toward-goal')
      }
    }
  }
}
// Relate each caption to the same branch in the drawing. A preview
// changes only the ink. It never replaces the selected note or goal.
let inspected = ''
function preview(id = '') {
  if (inspected === id) return
  inspected = id
  const point = id && lookup(id)
  const earlier = lineage(selected,index)
  const branch = new Set<string>()
  if (point && point !== selected) {
    const sources = earlier.has(id) ? earlier : lineage(point,index)
    const start = earlier.has(id) ? id : selected.id
    for (const n of sources) if (lineage(lookup(n),index).has(start)) branch.add(n)
    for (const n of lineage(lookup(start),index)) branch.add(n)
  }
  chart.classList.toggle('studying',branch.size>0)
  for (const edge of chart.querySelectorAll<SVGGElement>('g')) {
    edge.classList.toggle('on-path',branch.has(edge.dataset.from!) && branch.has(edge.dataset.to!))
  }
  for (const b of el('explore').querySelectorAll<HTMLButtonElement>('button[data-id]')) {
    b.classList.toggle('on-path',branch.has(b.dataset.id!))
    b.classList.toggle('pointed',id===b.dataset.id)
  }
}
for (const region of [chart,el('neighbours')]) {
  const point = (e:Event) => {
    if (e instanceof PointerEvent && e.pointerType === 'touch') return
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-id]')
    preview(b?.dataset.id)
  }
  region.addEventListener('pointerover',point)
  region.addEventListener('pointerleave',()=>preview())
  region.addEventListener('focusin',point)
  region.addEventListener('focusout',()=>preview())
}
function showLesson(node:Lesson, record=true, end?:Lesson) {
  if (record && (selected?.id !== node.id || (end && goal!==end))) {
    visited.push({id:selected.id,goal:goal.id})
    if(visited.length > 60) visited.shift()
  }
  preview()
  goal = end || (goal && lineage(goal,index).has(node.id) ? goal : node)
  selected = node
  const back=el<HTMLAnchorElement>('back-shelf')
  back.href=fullMap(shelfOf(node))
  back.textContent=shelves[shelfOf(node)]
  const {title,label,hook,needs,field,section,after} = selected
  const parents = Object.keys(needs)
  const route = lineage(goal,index)
  el('topic').textContent = fields[field]
  el('section').textContent = section
  // A compact star name can disambiguate two notes with the same heading.
  el('lesson').textContent = label
  el('lesson').toggleAttribute('data-long',label.replace(/[a-zA-Z\d ]{2}/g,'a').length>=8)
  const prompt = el('hook')
  prompt.replaceChildren()
  const sentences = hook.split(/(?<=[。？！])/u)
  for (const part of sentences) {
    const sentence=text('span','')
    for (const fragment of part.split(/(「[^」]{1,8}」|“[^”]{1,8}”)/u)) {
      if (/^[「“]/u.test(fragment)) sentence.append(text('span',fragment,'phrase'))
      else sentence.append(fragment)
    }
    prompt.append(sentence)
  }
  el('explore').classList.toggle('single',!parents.length && !after.length)
  const read = el<HTMLAnchorElement>('read')
  read.href = readingUrl(node, goal)
  el('goal').hidden = selected === goal
  el('goal').textContent = '目标 · '+goal.label+' ↗'
  el('goal').onclick = e=>activate(goal,e.detail===0)
  el('successors').hidden = !after.length
  read.setAttribute('aria-label','阅读笔记《' + title + '》 · ' + section)
  el('order').setAttribute('aria-label',el('order-verb').textContent+' '+route.size+' 篇，目标《'+goal.label+'》')
  el('steps').textContent = route.size + ' 篇'
  el('undo').hidden = !visited.length
  el('links-label').textContent = parents.length ? '直接先修' :
    after.length ? '接着读' : '可以直接读'
  const list = el('neighbours')
  list.replaceChildren()
  const neighbours = parents.length ? parents : [...after]
    .sort((a,b)=>Number(route.has(b))-Number(route.has(a))).slice(0,2)
  for (const id of neighbours) {
    const note = lookup(id)
    const link = go(note,'')
    const name = text('strong',note.label)
    const sub = text('small',parents.length ? needs[id] : note.needs[node.id])
    link.append(name,sub)
    if(!parents.length) {
      const noteGap=gapText(node,note)
      if(noteGap) link.append(text('small',noteGap,'missing'))
    }
    const li = document.createElement('li')
    li.append(link)
    list.append(li)
  }
  el('connections').hidden=!neighbours.length
  document.title = label + ' · 学习星图 · NuclearSoap'
  el('announce').textContent = label + '，' + parents.length + ' 篇直接前置，' + after.length + ' 篇后续。'
  redraw()
  save(record)
  if (record && !reduced.matches) el('explore').querySelectorAll('.selection, #neighbours').forEach((child,i)=>{
    child.animate([{opacity:.32, transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:340,delay:45*i,easing:'cubic-bezier(.22,.7,.13,1)',fill:'backwards'})
  })
}

const searchable = new Map(lessons.map(n=>[n.id,[
  n.title,n.label,n.section,n.aliases,n.subject,fields[n.field],skyFor(n).name,n.hook,lane(n),shelves[shelfOf(n)]
].join(' ')]))
function fillList() {
  const route = mode === 'route'
  const matches = lessonSearch(query.value)
  const family = route ? lineage(routeFor,index) : new Set<string>()
  const branch = route && routeFor!==goal
  const panel = document.createDocumentFragment()
  let previous = -1
  let count = 0
  function append(n: Lesson, reason?: string, also?: string) {
    const row = document.createElement('div')
    row.className = 'finding'
    const button = go(n,'')
    const name = text('strong',n.title)
    const subtitle = [fields[n.field],n.section]
    if (n.label !== n.title && !n.title.includes(n.label)) subtitle.push(n.label)
    button.append(name,text('small',subtitle.join(' · ')))
    if (reason) {
      const detail = text('span','','reason')
      // Let narrow columns break on a Chinese comma before splitting a term.
      for (const [i,line] of reason.split('\n').entries()) {
        if (i) detail.append(document.createElement('br'))
        const split = line.indexOf('，') + 1
        if (split && line.length - split <= 15) detail.append(line.slice(0,split),text('span',line.slice(split)))
        else detail.append(line)
      }
      button.append(detail)
    }
    if (also) button.append(text('span',also,'missing'))
    if(n===selected) {
      row.classList.add('is-selected')
      button.setAttribute('aria-current','step')
    }
    const a = text('a','阅读 ↗')
    a.href=readingUrl(n,route ? goal : n)
    a.setAttribute('aria-label','阅读《' + n.title + '》 · ' + n.section)
    row.append(button,a)
    panel.append(row)
  }
  for (const n of lessons) {
    if (route ? !family.has(n.id) : (filter && shelfOf(n)!==filter) ||
        !matches(searchable.get(n.id)!)) continue
    count++
    if (previous !== n.level) {
      previous=n.level
      const group = text('h3', '第 ' + (1+previous) + ' 组' + (route && previous === routeFor.level ? (branch?'　·　当前笔记':'　·　目标') : ''))
      panel.append(group)
    }
    const reason = route ? Object.entries(n.needs).map(([id,why]) => lookup(id).label+' → '+why).join('\n') : ''
    append(n,reason)
  }
  if (route && routeFor.after.length) {
    panel.append(text('h3', '相关后续 · '+routeFor.after.length+' 篇','later'))
    const destinations=routeFor.after.map(lookup).sort((a,b)=>gap(routeFor,a).length-gap(routeFor,b).length)
    for(const child of destinations) {
      append(child,child.needs[routeFor.id],gapText(routeFor,child,true))
    }
  }
  if(!count) {
    panel.append(text('p','没有匹配的笔记。换个关键词，或试试全文搜索。'))
    const clear = text('button','清空筛选')
    clear.type = 'button'
    clear.addEventListener('click',()=>{
      filter=''
      query.value=''
      fillList()
      query.focus()
    })
    panel.append(clear)
  }
  results.replaceChildren(panel)
  el('library-title').textContent = branch ? routeFor.label+'的相关后续' : route ? '学习顺序 · '+routeFor.label : '找笔记'
  el('matches').textContent = branch ? '当前目标是《'+goal.label+'》。选中这条路线以外的笔记时，目标随之切换。' : route
    ? (count===1?'这篇可以直接读。': '共 ' + count + ' 篇，同组顺序不限。') + '点篇名定位，点「阅读」打开。'
    : count + ' 篇 · 按学习顺序分组，同组可交换顺序。'
  for (const button of el('fields').querySelectorAll<HTMLButtonElement>('button')) {
    button.setAttribute('aria-pressed',String(button.dataset.field === filter))
  }
  results.scrollTop=0
}
function openList(next:'all'|'route',reset=false, successors=false, specific?:Lesson) {
  routeFor=specific ?? (successors?selected:goal)
  if (reset) {query.value='';filter='';resultPosition=0}
  mode=next
  el('filters').hidden=mode==='route'
  fillList()
  library.showModal()
  if(mode==='route' && !successors && selected!==routeFor) {
    const current=results.querySelector<HTMLElement>('.is-selected')
    if (current) {
      results.scrollTop=current.offsetTop-(results.clientHeight-current.offsetHeight)/2
      current.querySelector('button')?.focus({preventScroll:true})
    }
  }
  if(successors) {
    const later=results.querySelector<HTMLElement>('.later')
    if (later) {
      results.scrollTop=later.offsetTop-12
      later.nextElementSibling?.querySelector('button')?.focus({preventScroll:true})
    }
  }
  if(mode==='all') {
    results.scrollTop=resultPosition
    if(!reset) {query.focus({preventScroll:true});query.select()}
  }
}
function focusPoint(id: string, center: boolean) {
  const button=widechart.querySelector<HTMLButtonElement>('button[data-id="'+id+'"]')
  if (!button) return
  const x=button.offsetLeft,y=button.offsetTop
  if(center || x < area.scrollLeft+82 || x>area.scrollLeft+area.clientWidth-82) {
    area.scrollLeft=x-area.clientWidth/2
  }
  if(center || y < area.scrollTop+90 || y>area.scrollTop+area.clientHeight-90) {
    area.scrollTop=y-area.clientHeight/2
  }
}
function inspect(n: Lesson|undefined) {
  marker=n
  el('marker').hidden=!n
  for(const button of widechart.querySelectorAll<HTMLButtonElement>('[data-id]')) {
    button.setAttribute('aria-pressed',String(button.dataset.id===n?.id))
  }
  if(n) {
    el('map-lesson').textContent=n.label
    el('map-follow').setAttribute('aria-label','查看路线，目标《'+n.label+'》')
    const displayed=n.after.filter(id=>widechart.querySelector('[data-id="'+id+'"]')).length
    const crossCourse=displayed!==n.after.length
    el('map-detail').textContent=Object.keys(n.needs).length+' 篇前置 · '+
      (crossCourse?'图内 '+displayed+' 篇后续，全站 '+n.after.length+' 篇':n.after.length+' 篇后续')
  }
  trace(null)
}
function drawMap(resize=false) {
  const focused = widechart.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.id : ''
  const drawing=fieldSky(course,index,area.clientWidth,shelfOf)
  const active=(resize && marker) || selected
  const visible=drawing.points.find(p=>p.id===active.id)
  widechart.style.width=drawing.width+'px'
  widechart.style.height=drawing.height+'px'
  renderChart(widechart,drawing,active,index,true)
  const outside=drawing.points.filter(p=>shelfOf(lookup(p.id))!==course)
  el('map-description').textContent = shelves[course]+' · '+drawing.points.length+' 篇'+
    (outside.length?'（含 '+outside.length+' 篇跨学科前置）':'')+
    ' · 从左往右读'+(drawing.width>area.clientWidth+1?'，可左右滑动':'')
  for(const b of el('map-tabs').querySelectorAll<HTMLButtonElement>('button')) {
    b.setAttribute('aria-pressed',String(b.dataset.field===course))
  }
  inspect(visible?active:undefined)
  if(focused) widechart.querySelector<HTMLButtonElement>('[data-id="'+focused+'"]')?.focus({preventScroll:true})
  if (focused || visible) focusPoint(focused||active.id,true)
  else if(!resize) {area.scrollLeft=0;area.scrollTop=0}
}
el('map').onclick=()=>{
  course=shelfOf(selected)
  panorama.showModal()
  drawMap()
}
el('map-tabs').onclick=e=>{
  const button = (e.target as Element).closest<HTMLButtonElement>('button')
  if(!button) return
  course=button.dataset.field as Shelf
  drawMap()
}
el('map-follow').onclick=e=>{
  if(!marker) return
  const chosen=marker
  panorama.close()
  if(chosen!==selected || goal!==chosen) activate(chosen,e.detail===0,true,chosen)
  openList('route',false,false,chosen)
}
function trace(node: Element|null) {
  // Previewing a second point keeps the selected destination in place.
  const hover = node?.closest<HTMLButtonElement>('.star')?.dataset.id
  const id = marker?.id
  const preview = hover !== id ? hover : undefined
  widechart.dataset.trace=preview || id || ''
  const near=new Set<string | undefined>([id,preview])
  for(const edge of widechart.querySelectorAll<SVGGElement>('g')) {
    const active = !!id && (edge.dataset.from===id || edge.dataset.to===id)
    edge.classList.toggle('trace',active)
    const peek = !!preview && (edge.dataset.from===preview || edge.dataset.to===preview)
    edge.classList.toggle('preview',peek && !active)
    if (edge.hasAttribute('data-bridge')) edge.style.display=active||peek?'':'none'
    if(active || peek) {near.add(edge.dataset.from);near.add(edge.dataset.to)}
  }
  for(const star of widechart.querySelectorAll<HTMLButtonElement>('button')) {
    star.classList.toggle('trace',near.has(star.dataset.id))
    star.classList.toggle('preview',!!preview && star.dataset.id===preview)
  }
}
// Native two-axis scrolling handles touch. Desktop readers can also drag
// blank space in the subject view without selecting words or moving a node.
let drag: {pointer:number,x:number,y:number,left:number,top:number}|undefined
area.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse' || e.button!==0 || (e.target as Element).closest('button')) return
  if(e.target===area && (e.offsetX>=area.clientWidth || e.offsetY>=area.clientHeight)) return
  area.setPointerCapture(e.pointerId)
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,left:area.scrollLeft,top:area.scrollTop}
  area.classList.add('panning')
})
area.addEventListener('pointermove',e=>{
  if(!drag || drag.pointer!==e.pointerId) return
  area.scrollTo(drag.left+drag.x-e.clientX,drag.top+drag.y-e.clientY)
})
area.addEventListener('lostpointercapture',()=>{
  area.classList.remove('panning')
  drag=undefined
})
widechart.onpointerover = e => trace(e.target as Element)
widechart.onpointerleave = () => trace(null)
widechart.addEventListener('focusin', e => trace(e.target as Element))
widechart.addEventListener('focusout', () => trace(null))
el('order').onclick = ()=>openList('route')
el('successors').onclick = ()=>openList('route',false,true)
el('find').onclick = ()=>openList('all')
el('directory').onclick = ()=>openList('all',true)
query.oninput = fillList
el('fields').onclick=e=>{
  const b = (e.target as Element).closest<HTMLButtonElement>('button')
  if(!b) return
  filter=parseFilter(b.dataset.field||'')
  fillList()
}
function captureList() {
  if(library.open && mode==='all') resultPosition=results.scrollTop
  save()
}
for (const dialog of [library,panorama]) {
  dialog.querySelector<HTMLButtonElement>('.close')!.onclick=()=>{
    captureList()
    dialog.close()
  }
  dialog.addEventListener('click',e=>{
    if(e.target===dialog) {captureList(); dialog.close()}
  })
  dialog.addEventListener('cancel',captureList)
}
function activate(node: Lesson, keyboard: boolean, record=true, end?:Lesson) {
  if(library.open) {captureList();library.close()}
  if(!selected) {
    location.assign(node.after.length||Object.keys(node.needs).length ? skyLink(node.id) : node.url)
    return
  }
  if(panorama.open) panorama.close()
  showLesson(node,record,end)
  if (keyboard) {
    const heading = el('lesson')
    heading.focus({preventScroll:true})
    heading.scrollIntoView({block:'nearest',behavior:'instant'})
  } else if (window.scrollY>12) window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented)return
  const target=e.target as Element
  const link=target.closest('a')
  if(link) {
    captureList()
    if(library.open&&results.contains(link)&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey) {
      const button=link.closest('.finding')?.querySelector<HTMLElement>('[data-id]')
      const openListOnReturn={mode,where:button?.dataset.id,route:routeFor?.id,top:results.scrollTop}
      rememberView({...history.state,openListOnReturn})
    }
    return
  }
  const button=target.closest<HTMLButtonElement>('button[data-id]')
  if(!button) return
  const n=lookup(button.dataset.id!)
  if(widechart.contains(button)) {
    inspect(n)
    focusPoint(n.id,false)
    return
  }
  if(chart.contains(button) && selected===n) {el<HTMLAnchorElement>('read').click();return}
  const explicit = results.contains(button) && mode==='all'
  if(n===selected && !(explicit && goal!==n)) {captureList();library.close();panorama.close();return}
  activate(n,e.detail===0,true,explicit?n:undefined)
})
el('undo').onclick=()=>{
  if(visited.length) history.back()
}
document.addEventListener('keydown', e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing) return
  const writing=e.target instanceof HTMLElement&&(e.target.isContentEditable||e.target.matches('input,textarea,select'))
  if(e.key==='/' && !writing && !library.open && !panorama.open) {
    e.preventDefault()
    openList('all')
  }
  if(e.key==='Enter' && e.target===query) {
    e.preventDefault()
    results.querySelector<HTMLButtonElement>('.finding button')?.click()
  }
})
let lastWidth=0,lastHeight=0
const observer=new ResizeObserver(()=>{
  const w=chart.clientWidth,h=chart.clientHeight
  if(lastWidth===w && lastHeight===h) return
  lastWidth=w;lastHeight=h
  if(selected) redraw()
})
// Restore the exact chart, order or search panel the reader left. The
// scroll position stays in session history and cannot leak into a shared link.
function resumeList(saved:{mode:'route'|'all';route?:string;where:string;top:number}) {
  if(library.open)return
  const article=saved.route&&index.get(saved.route)
  if(saved.mode==='route'&&!article)return
  openList(saved.mode,false,false,article||undefined)
  results.scrollTop=saved.top
  if(index.has(saved.where)){
    const row=results.querySelector<HTMLElement>('[data-id="'+saved.where+'"]')?.closest<HTMLElement>('.finding')
    if(row) {
      const r=row.getBoundingClientRect(), b=results.getBoundingClientRect()
      if(r.bottom < b.top||r.top>b.bottom)row.scrollIntoView({block:'center',behavior:'instant'})
      row.querySelector('a')?.focus({preventScroll:true})
    }
  }
}
function restore() {
  const params=new URLSearchParams(location.search)
  const n=index.get(params.get('star') || '')
  if(!n)return
  const g=index.get(params.get('goal') || '')
  const saved=history.state?.openListOnReturn
  const state=history.state?.sky
  visited = state?.visited ?? []
  filter = parseFilter(state?.filter)
  resultPosition = state?.position || 0
  query.value = state?.query || ''
  showLesson(n,false,g && lineage(g,index).has(n.id) ? g : n)
  if (saved) resumeList(saved)
  else if (params.has('order')) {
    openList('route')
    const row=results.querySelector<HTMLElement>('.is-selected .reason,.is-selected small')
    const from=document.referrer ? new URL(document.referrer) : null
    if (row && from?.origin===location.origin && from.pathname===n.url)
      row.prepend(text('span','刚打开 · ','just-opened'))
  }
}
// This standalone page has its own history. Do not let the blog's document
// transition controller replace the page when going back a star.
const standalone=()=>window.swup?.destroy()
if (window.swup) standalone()
else document.addEventListener('swup:enable',standalone,{once:true})
window.addEventListener('popstate',e=>{
  if (!e.state?.sky) return
  if(library.open) library.close()
  if(panorama.open) panorama.close()
  restore()
})
window.addEventListener('notebook:search',event=>{
  const value=(event as CustomEvent).detail
  if(typeof value!=='string'||!value.trim())return
  event.preventDefault()
  query.value=value
  filter=''
  resultPosition=0
  openList('all')
})
document.documentElement.classList.add('sky-ready')
const target = new URLSearchParams(location.search).get('star')
if(!target && history.state?.openListOnReturn?.mode==='all') resumeList(history.state.openListOnReturn)
else if(target && index.has(target)) restore()
else if(target) {
  const url=new URL(location.href)
  for(const name of ['star','order','goal'])url.searchParams.delete(name)
  location.replace(url)
}
lastWidth=chart.clientWidth
lastHeight=chart.clientHeight
observer.observe(chart)
window.addEventListener('resize',()=>{if(panorama.open) drawMap(true)})
