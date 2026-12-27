import { skyLink } from '../data/fields'

// Only a real path from this note can appear in the back link, even when
// someone pastes a URL with a stale or arbitrary route parameter.
class RouteCompass extends HTMLElement {
  connectedCallback() {
    const paths: {id:string;label:string;size:number}[] = JSON.parse(this.dataset.paths!)
    const id=this.dataset.lesson!
    const param = new URLSearchParams(location.search).get('route')
    const goal = paths.find(p=>p.id===param)
    const link = this.querySelector<HTMLAnchorElement>('[data-open-route]')!
    const back = this.querySelector<HTMLAnchorElement>('[data-target-route]')!
    if(goal) {
      link.href = skyLink(id)+(goal.id!==id?'&goal='+goal.id:'')
      back.textContent=(id===goal.id?'查看':'回到')+'《'+goal.label+'》的学习顺序 · '+goal.size+' 篇'
      back.href=link.href+'&order=1'
      back.hidden=false
    }
    for(const prior of this.querySelectorAll<HTMLAnchorElement>('[data-prior]')) {
      const url=new URL(prior.href)
      url.searchParams.set('route',goal?.id ?? id)
      prior.href=url.href
    }
  }
}
if (!customElements.get('route-compass')) customElements.define('route-compass',RouteCompass)
