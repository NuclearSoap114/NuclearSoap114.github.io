type Module = { mount: (host: HTMLElement) => () => void }
const demos = import.meta.glob<Module>('../labs/*/demo.ts')

// Do not load exercises outside their own article, or until the reader
// requests one. A closed panel keeps its current step for the next look.
class StudyLab extends HTMLElement {
  private teardown?: () => void
  private version=0
  private pending=false

  connectedCallback() {
    const toggle=this.querySelector<HTMLButtonElement>('.lab-launch')!
    const box=this.querySelector<HTMLElement>('#lab-body')!
    const host=this.querySelector<HTMLElement>('[data-lab]')!
    const status=this.querySelector<HTMLElement>('.lab-loading')!
    const load=demos['../labs/'+this.dataset.activity+'/demo.ts']
    this.hidden=!load
    if(!load) return
    const show=async ()=>{
      if(this.teardown || this.pending) return
      this.pending=true
      const request=++this.version
      status.hidden=false
      status.textContent='正在打开…'
      try {
        const demo=await load()
        if(!this.isConnected || request!==this.version || box.hidden) return
        status.hidden=true
        this.teardown=demo.mount(host)
      } catch {
        if(request!==this.version) return
        host.replaceChildren()
        status.hidden=false
        status.textContent='演算暂时没能打开。收起后再试一次，正文可以继续读。'
      } finally {
        if(request===this.version) this.pending=false
      }
    }
    toggle.onclick=()=>{
      box.hidden=!box.hidden
      toggle.setAttribute('aria-expanded',String(!box.hidden))
      if(!box.hidden) void show()
    }
    if(!box.hidden) void show()
  }

  disconnectedCallback() {
    this.version++
    this.pending=false
    this.teardown?.()
    this.teardown=undefined
    this.querySelector('[data-lab]')?.replaceChildren()
  }
}
if(!customElements.get('study-lab'))customElements.define('study-lab',StudyLab)
