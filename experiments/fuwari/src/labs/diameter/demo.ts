import './demo.css'
import { stepKeys } from '../step-keys'

type Edge = [number, number]
const base: Edge[] = [[1,2],[1,3],[2,4],[3,7],[3,8],[4,5],[4,6]]
const positions: Edge[] = [[0,0],[170,24],[91,82],[249,82],[91,140],[40,198],[142,198],[198,140],[301,140]]
const vertices = positions.slice(1).map((_,i)=>i+1)

// The last layer can contain several equally good ends. Use the smallest
// vertex number, matching the tie-break in the accompanying C++ program.
function layers(from:number,edges:Edge[]) {
  const parent=positions.map(()=>-1)
  const distance=positions.map(()=>-1)
  const queue=[from]
  distance[from]=0
  for(const u of queue) {
    for(const [a,b] of edges) {
      if(a!==u && b!==u) continue
      const v = u===a ? b : a
      if(distance[v]!==-1) continue
      parent[v]=u
      distance[v]=distance[u]!+1
      queue.push(v)
    }
  }
  const last = Math.max(...distance)
  const ends = vertices.filter(v=>distance[v]===last)
  const path:number[]=[]
  for(let t=ends[0]!; t>=0; t=parent[t]!) path.unshift(t)
  return {from,distance,ends,last,path}
}

export function mount(host:HTMLElement) {
  const root=document.createElement('div')
  root.className='diameter-walk'
  const events=new AbortController()
  const options={signal:events.signal}
  root.innerHTML=`
    <div class="walk-tools">
      <label><input type="checkbox" data-rewire>把 6 改接到 7 下面</label>
      <button type="button" data-original>还原题图</button>
    </div>
    <div class="walk-board">
      <div class="walk-tree" role="group" aria-label="选一个点作为第一趟起点">
        <svg viewBox="0 0 340 222" aria-hidden="true"></svg>
      </div>
      <div class="walk-aside">
        <div class="walk-caption" aria-live="polite" aria-atomic="true">
          <span data-pass></span>
          <b data-depth></b>
          <span data-story></span>
        </div>
        <span class="walk-hint">点圆圈换起点，角标是离本趟起点的距离。</span>
      </div>
    </div>
    <div class="walk-actions">
      <button type="button" data-prev>上一步</button>
      <span data-number></span>
      <button type="button" data-next>下一步</button>
      <button type="button" data-last>看结果</button>
    </div>`
  const find=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!
  const plot=find('.walk-tree')
  const changed=find<HTMLInputElement>('[data-rewire]')
  const svg=root.querySelector('svg')!
  const before=find<HTMLButtonElement>('[data-prev]')
  const after=find<HTMLButtonElement>('[data-next]')
  const end=find<HTMLButtonElement>('[data-last]')
  const lines=base.map(()=>{
    const line=document.createElementNS('http://www.w3.org/2000/svg','line')
    svg.append(line)
    return line
  })
  const nodes=vertices.map(v=>{
    const dot=document.createElement('button')
    dot.type='button'
    dot.innerHTML='<span>'+v+'</span><sup aria-hidden="true"></sup>'
    dot.dataset.vertex=String(v)
    dot.addEventListener('click',()=>start(v),options)
    plot.append(dot)
    return dot
  })
  let first=layers(1,base)
  let second=layers(first.ends[0]!,base)
  let step=0
  const finish=()=>first.last+second.last+2
  const show=(at:number)=>{
    step=Math.max(0,Math.min(finish(),at))
    const result=step===finish()
    const run=step<=first.last?first:second
    const depth=run===first ? step : Math.min(second.last,step-first.last-1)
    const level=vertices.filter(v=>run.distance[v]===depth)
    const far=run.ends[0]!
    const route=second.path
    nodes.forEach((dot,i)=>{
      const v=i+1
      const d=run.distance[v]!
      const visited=d<=depth
      dot.querySelector('sup')!.textContent=visited?String(d):''
      dot.setAttribute('aria-label',v+' 号点'+(visited?'，距离 '+d:'，还没到达')+'，设为起点')
      dot.setAttribute('aria-pressed',String(v===first.from))
      dot.classList.toggle('visited',visited)
      dot.classList.toggle('here',!result&&d===depth)
      dot.classList.toggle('start',v===run.from)
      dot.classList.toggle('on-route',result?route.includes(v):depth===run.last&&v===far)
    })
    lines.forEach(line=>{
      const a=Number(line.dataset.a),b=Number(line.dataset.b)
      line.classList.toggle('visited',Math.max(run.distance[a]!,run.distance[b]!)<=depth)
      line.classList.toggle('on-route',result&&route.includes(a)&&route.includes(b))
    })
    const prefix=run===first?'第一趟':'第二趟'
    find('[data-pass]').textContent=result?'沿父指针还原路径':prefix+' · 从 '+run.from+' 出发'
    find('[data-depth]').textContent=result?'直径长 '+second.last+' 条边':'距离 '+depth
    let message='这一层走到 '+level.join('、')+' 号点。再向外走一条边。'
    if(!depth)message=run===first?'先把起点的距离写成 0，再依次看它的邻居。':'把 '+run.from+' 当作一端。距离清零，从这里重新量。'
    if(depth===run.last) {
      message=run.ends.length>1?run.ends.join('、')+' 并列最远，按编号选 '+far+'。':'最远的是 '+far+' 号点。'
      if(run===first&&first.from===1)message=changed.checked?'5、6 都在最后一层。6 换了位置，这次从 5 到 6 要走几步？':'5、6 都在最后一层，彼此只隔 2 条边。换 5 做起点。'
      if(run===second)message+='从 '+far+' 往回找每一步的来处。'
    }
    if(result)message=route.join(' → ')+'。\n经过 '+route.length+' 个点，共走 '+second.last+' 条边。'
    find('[data-story]').textContent=message
    find('[data-number]').textContent=(step+1)+' / '+(finish()+1)
    // Keep controls focusable at the ends so Home / End never lose focus.
    before.setAttribute('aria-disabled',String(!step))
    after.setAttribute('aria-disabled',String(result))
    end.textContent=result?'再走一遍':'看结果'
  }
  function start(id:number) {
    const edges=base.map(([a,b]):Edge=>[changed.checked&&b===6?7:a,b])
    first=layers(id,edges)
    second=layers(first.ends[0]!,edges)
    const xy=(i:number)=>changed.checked&&i===6?[198,198] as Edge:positions[i]!
    lines.forEach((line,i)=>{
      const [a,b]=edges[i]!
      const [x1,y1]=xy(a),[x2,y2]=xy(b)
      line.dataset.a=String(a)
      line.dataset.b=String(b)
      for(const [k,v] of Object.entries({x1,x2,y1,y2}))line.setAttribute(k,String(v))
    })
    nodes.forEach((dot,i)=>{
      const [x,y]=xy(i+1)
      dot.style.left=(x/340)*100+'%'
      dot.style.top=(y/222)*100+'%'
    })
    show(0)
  }
  before.addEventListener('click',()=>show(step-1),options)
  after.addEventListener('click',()=>show(step+1),options)
  end.addEventListener('click',()=>show(step===finish()?0:finish()),options)
  changed.addEventListener('change',()=>start(first.from),options)
  find('[data-original]').addEventListener('click',()=>{changed.checked=false;start(1)},options)
  stepKeys(find('.walk-actions'),()=>step,()=>finish()+1,show,options)
  host.append(root)
  start(1)
  return ()=>{ events.abort();root.remove() }
}
