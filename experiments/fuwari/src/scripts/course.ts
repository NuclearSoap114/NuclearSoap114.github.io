// Recording a read is a deliberate action. No account, tracking or network request.
const key='nuclearsoap.algorithm.read.v1'
const motionOff=matchMedia('(prefers-reduced-motion:reduce)')
type Clicker=HTMLButtonElement
const readMarks=()=>{
  try {
    const ids:unknown=JSON.parse(localStorage.getItem(key)||'[]')
    if(Array.isArray(ids)) return new Set<string>(ids.filter(id=>typeof id==='string'))
  }catch{}
  return new Set<string>()
}
class ReadMark extends HTMLElement {
  private unbind?:()=>void
  connectedCallback(){
    this.unbind?.()
    const life=new AbortController()
    const {signal}=life
    const buttons=[...this.querySelectorAll<Clicker>('[data-mark]')]
    const stat=this.querySelector<HTMLElement>('[data-counter]')
    const resume=this.querySelector<HTMLAnchorElement>('[data-resume]')
    const start=this.querySelector<HTMLElement>('[data-course-start]')
    const titles=new Map(buttons.map(button=>[button.dataset.mark!,
      button.closest('[data-lesson-row]')?.querySelector('strong')?.textContent||'']))
    const refresh=(ids=readMarks())=>{
      let counter=0
      for (const button of buttons) {
        const checked=ids.has(button.dataset.mark!)
        if(checked)counter++
        button.disabled=false
        button.setAttribute('aria-pressed',String(checked))
        button.title=checked?'取消已读':'标记已读'
        const word=button.querySelector('span[data-word]')
        if(word){
          word.setAttribute('aria-live','polite')
          word.textContent=checked?'已读':'标记已读'
        }
        else button.setAttribute('aria-label',button.title+'《'+titles.get(button.dataset.mark!)+'》')
      }
      if(resume && start){
        // The set retains mark order. Unchecking or retiring a lesson naturally
        // restores the previous bookmark without recording page visits.
        const last=[...ids].reverse().find(id=>titles.has(id))
        resume.hidden=!last
        start.hidden=!!last
        if(last){
          const title=titles.get(last)!
          resume.href='#lesson-'+last
          resume.querySelector('strong')!.textContent=title
          resume.title='回到上次标记的《'+title+'》'
        }else resume.removeAttribute('href')
      }
      if(stat) {
        stat.parentElement!.hidden=false
        stat.textContent=counter?'已读 '+counter+' / '+buttons.length+' 篇':'点序号标记已读'
      }
    }
    let current=readMarks()
    refresh(current)
    const restore=()=>{current=readMarks();refresh(current)}
    for(const button of buttons) button.addEventListener('click',()=>{
      const id=button.dataset.mark!
      if(current.has(id))current.delete(id)
      else current.add(id)
      refresh(current)
      try{localStorage.setItem(key,JSON.stringify([...current]))}
      catch{
        if(stat)stat.textContent='当前浏览器无法保存记录'
        else {
          button.title='浏览器无法保存记录，重新打开时会恢复原状态'
          const word=button.querySelector('span[data-word]')
          if(word)word.textContent=(current.has(id)?'已读':'未读')+'（仅本页有效）'
        }
      }
    },{signal})
    window.addEventListener('storage',restore,{signal})
    window.addEventListener('pageshow',restore,{signal})
    this.unbind=()=>life.abort()
  }
  disconnectedCallback(){this.unbind?.()}
}
class AlgorithmCourse extends ReadMark {
  private controller?:AbortController
  connectedCallback(){
    super.connectedCallback()
    this.controller?.abort()
    this.controller=new AbortController()
    const signal=this.controller.signal
    const chapters=[...this.querySelectorAll<HTMLElement>('.course-chapter')]
    const anchors=[...this.querySelectorAll<HTMLAnchorElement>('[data-chapter]')]
    const rail=this.querySelector<HTMLElement>('.chapter-index')!
    const jump=this.querySelector<HTMLSelectElement>('[data-jump-chapter]')!
    jump.parentElement!.hidden=false
    jump.addEventListener('change',()=>{
      const selected=chapters.find(chapter=>chapter.id===jump.value)
      if(!selected)return
      if(location.hash==='#'+selected.id)selected.scrollIntoView({block:'start'})
      else location.hash=selected.id
    },{signal})
    let active=-1
    const follow=()=>{
      const y=Math.min(innerHeight*.34,190)
      let index=0
      for(const [i,section] of chapters.entries()) {
        if(section.getBoundingClientRect().top>y)break
        index=i
      }
      if(index===active)return
      active=index
      jump.value=chapters[active]?.id||''
      for(const [i,a] of anchors.entries()){
        if(i===active)a.setAttribute('aria-current','location')
        else a.removeAttribute('aria-current')
      }
      const item=anchors[active]
      if(!item||!rail.clientWidth)return
      const view=rail.getBoundingClientRect()
      const rect=item.getBoundingClientRect()
      if(rect.left<view.left||rect.right>view.right||rect.top<view.top||rect.bottom>view.bottom){
        rail.scrollBy({left:rect.left+rect.width/2-view.left-view.width/2,
          top:rect.top+rect.height/2-view.top-view.height/2,behavior:motionOff.matches?'instant':'smooth'})
      }
    }
    document.addEventListener('scroll',follow,{passive:true,signal})
    window.addEventListener('resize',()=>{active=-1;follow()},{signal})
    follow()
  }
  disconnectedCallback(){this.controller?.abort();super.disconnectedCallback()}
}
class SortPrint extends HTMLElement{
  private running:Animation[]=[]
  connectedCallback(){
    const button=this.querySelector('button')!
    const waves=[...this.querySelectorAll<SVGGElement>('[data-rows]')]
    let lastStart=-2000
    const step=()=>{
      if(motionOff.matches){
        const at=waves.findIndex(node=>node.classList.contains('verm'))
        waves[at].classList.remove('verm')
        waves[(at+1)%waves.length].classList.add('verm')
        return
      }
      if(performance.now()-lastStart<1450)return
      lastStart=performance.now()
      this.stop()
      for(const node of waves){
        const rows=node.dataset.rows!.split(',').map(Number)
        const frames:Keyframe[]=[]
        for(let i=0;i<=72;i++){
          const at=Math.min(2,Math.floor(i/24)),t=i/24-at,u=1-t
          const x=48+96*at+150*t*u*u+138*t*t*u+96*t**3
          const y=22+40*(rows[at]+(rows[at+1]-rows[at])*t*t*(3-2*t))
          frames.push({transform:'translate('+x+'px,'+y+'px)',opacity:Math.min(1,i/3,(72-i)/3)})
        }
        for(const glyph of node.querySelectorAll('[data-value],[data-bead]')) {
          this.running.push(glyph.animate(frames,{duration:1590,easing:'cubic-bezier(.32,.09,.32,1)'}))
        }
      }
    }
    button.onclick=step
    button.onpointerenter=e=>{if(e.pointerType==='mouse'&&!motionOff.matches)step()}
  }
  private stop(){ for(const task of this.running)task.cancel();this.running=[] }
  disconnectedCallback(){this.stop()}
}
if(!customElements.get('algorithm-course'))customElements.define('algorithm-course',AlgorithmCourse)
if(!customElements.get('course-mark'))customElements.define('course-mark',ReadMark)
if(!customElements.get('sort-print'))customElements.define('sort-print',SortPrint)
export {}
