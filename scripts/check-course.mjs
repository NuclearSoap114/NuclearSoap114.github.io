// Verify the exact document sent to Pages, not a development-only fixture.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { geometry, readingPage } from '../experiments/fuwari/src/scripts/reading-layout.ts'
import { lessonSearch } from '../experiments/fuwari/src/utils/lesson-terms.ts'
import { findTitles } from '../experiments/fuwari/src/utils/note-search.ts'
import { drawPage, fitMarks, magnify } from '../experiments/fuwari/src/scripts/star-layout.ts'

const read=path=>readFileSync(path,'utf8')
const course=JSON.parse(read('experiments/fuwari/src/data/course.json'))
const home=read('dist/index.html')
const index=read('dist/notes/index.html')
const syllabus=read('dist/algorithm/index.html')
const overview=read('dist/stars/index.html')
const stars=JSON.parse(overview.match(/<script\b[^>]*\bid="lessons"[^>]*>(.*?)<\/script>/s)[1])
const points=JSON.parse(home.match(/<script\b[^>]*\bdata-book[^>]*>(.*?)<\/script>/s)[1])
const headers = JSON.parse(read('dist/search-titles.json'))
assert.deepEqual(headers,points.map(({id,url,title,label,aliases,section,lane,order,area})=>
  ({id,url,title,label,aliases,section,lane,order,area})),'Search and atlas disagree')
// The map is enhanced in the browser. Its two sets of subject links and
// the view switch must still be usable in the server-rendered document.
const linksFor=attr=>new Map([...home.matchAll(/<a\b[^>]*>/g)].flatMap(([a])=>{
  const key=a.match(new RegExp(' '+attr+'="([^"]+)"'))?.[1]
  return key?[[key,a.match(/ href="([^"]+)"/)?.[1]]]:[]
}))
const rail=linksFor('data-shelf-link')
assert.deepEqual(rail,linksFor('data-area'),'Map and rail must open the same subjects')
assert.equal(rail.size,new Set(points.map(n=>n.area)).size)
assert.deepEqual(linksFor('data-view'),new Map([['map','/?home'],['list','/notes/']]))
for (const [area,name] of Object.entries({algo:'算法与竞赛',net:'计算机网络',arch:'计算机组成原理',os:'操作系统',
  se:'软件工程',math:'概率与统计',dev:'编程开发',theory:'思政理论'})) {
  const href=rail.get(area)
  if(area==='algo')assert.equal(href,'/algorithm/')
  else assert(href?.startsWith('/notes/#')&&index.includes('id="'+href.split('#')[1]+'"'),'Broken directory link for '+name)
  const [subject,...matches]=findTitles(headers,name)
  assert.equal(subject.url,'/?home&area='+area)
  const links=new Set(matches.map(hit=>hit.url))
  assert(points.filter(n=>n.area===area).every(n=>links.has(n.url)), 'Search lost subject '+name)
}
const ids=new Map(stars.map(n=>[n.id,n]))
const articles=new Set(points.map(p=>p.url))
for (const [q,id] of [
  ['网络流','flow'],['深度优先搜索','graph'],['01背包','knapsack'],['0-1 背包','knapsack'],
  ['ＢＩＴ','bit-tree'],['读入输出','read-loop'],['A*','astar'],['C++','read-loop']
]) {
  const match=lessonSearch(q)
  const point=points.find(n=>n.id===id)
  assert(match([point.title,point.label,point.section,point.lane,point.aliases].join(' ')), 'Shelf search lost '+q)
  assert(findTitles(headers,q).some(hit=>hit.url===point.url),'Title search lost '+q)
}
for (const [term,other] of [['DP','UDP'],['BIT','bitmask'],['ST','s-t']]) {
  assert(!lessonSearch(term)(other),term+' should not match '+other)
}
const same=(a,b,why)=>assert.deepEqual([...a].sort(),[...b].sort(),why)
const rows=[...index.matchAll(/<a class="notes-row"[^]*?href="([^"]+)"/g)].map(m=>m[1])
assert.equal(rows.length,points.length,'The home map must include every public note')
same(rows,articles,'Directory and map link to different notes')
same(ids.keys(),points.map(p=>p.id),'Missing star on the homepage')
assert(!home.includes('data-home-article'),'Homepage should open on the complete map')
assert(overview.includes('id="sky-overview"') && overview.includes('<book-atlas'),'Missing full-page atlas')
const order=course.flatMap(c=>c.ids)
const algorithm=stars.filter(n=>n.subject==='算法与竞赛')
same(order,algorithm.map(n=>n.id),'Syllabus does not cover every algorithm note exactly once')
assert.deepEqual([...syllabus.matchAll(/data-lesson-row="([^"]+)"/g)].map(m=>m[1]),order)
const quiz=JSON.parse(read('experiments/fuwari/src/data/checkpoints.json'))
const drills=JSON.parse(read('experiments/fuwari/src/data/drills.json'))
assert.equal(new Set(Object.values(drills).flat().map(d=>d.url)).size,course.length*2)
for(const part of course){
  assert.equal(drills[part.key].length,2,'Check practice pair: '+part.key)
  for(const task of drills[part.key]){
    assert(task.cue && part.ids.includes(task.lesson),'Practice outside chapter '+part.name)
    const target=new URL(task.url)
    assert(target.protocol==='https:'&&['atcoder.jp','cses.fi'].includes(target.hostname),'Review exercise host '+task.url)
    assert(syllabus.includes('href="'+task.url+'"'),'Missing exercise '+task.url)
  }
  assert(quiz[part.key]?.question && quiz[part.key]?.answer,'Missing self-check in '+part.name)
  assert(syllabus.includes('id="'+part.key+'"'),'Broken chapter link '+part.key)
  for(const id of part.ids){
    const lesson=ids.get(id)
    const source=read('dist/'+decodeURIComponent(lesson.url)+'/index.html')
    assert(source.includes('/algorithm/#lesson-'+id+'"'),'Missing route back to '+id)
    for(const p of Object.keys(lesson.needs)){
      if(ids.get(p).subject==='算法与竞赛')assert(order.indexOf(p)<order.indexOf(id),
        'Course order does not honor '+p+' → '+id)
    }
    if(!lesson.url.startsWith('/notes/course/'))continue
    assert(source.includes('data-language="cpp"'),'Missing implementation in '+id)
    assert(!source.includes('class="katex-error"'),'Invalid formula in '+id)
    assert(/<a\b[^>]*href="https?:\/\/[^"]+"/.test(source.split('note-reading').at(-1).split('</article>')[0]),'Missing reference in '+id)
  }
}
// The local layout may change the order of independent notes to fit a phone.
// Every visible arrow must retain its direction after the layout.
const groups=new Map()
for(const n of points){
  const key=n.area+'/'+n.lane
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(n)
}
for(const [name,subset] of groups){
  assert(subset.length<=22,'Split this topic before the labels become too small: '+name)
  for(const [w,h] of [[280,235],[350,330],[430,520],[750,406],[1240,707]]){
    const draft=geometry(subset,w,h)
    const page=readingPage(draft,w,Math.max(h,draft.requiredHeight))
    assert.equal(page.pins.length,subset.length,'Incomplete topic '+name)
    for(const {start,end} of page.links){
      const axis=draft.vertical?'y':'x'
      assert(start[axis]<end[axis],'Reversed edge in '+name+' at '+w)
    }
    for(const p of page.pins)for(const other of page.pins){
      if(p!==other)assert(Math.hypot(p.x-other.x,p.y-other.y)>=44,'Closely spaced names in '+name)
    }
  }
}
for(const [w,h] of [[280,313],[350,467],[528,168],[760,600],[1032,340],[1288,462]]){
  const names=[...new Set(points.map(n=>n.area))]
  const labels=names.map(key=>({x:0,y:0,key,w:(key==='algo'?104:72)*(w>=720?1.65:1),h:w>=720?24:19}))
  const sheet=drawPage(points,w,h,labels,undefined,false)
  for(const [i,p] of sheet.pins.entries()){
    const radius=q=>q.r*(!q.note.practice&&q.note.parents.length+q.note.after.length>=4?1.44:1)
    const r=radius(p)
    assert(p.x>=r&&p.y>=r&&p.x<=w-r&&p.y<=h-r,'Clipped star '+p.note.id)
    for(const box of labels){
      assert(Math.abs(p.x-box.x)>=box.w/2+r||Math.abs(p.y-box.y)>=box.h/2+r,'Star behind heading '+p.note.id)
    }
    for(const q of sheet.pins.slice(0,i))assert(Math.hypot(p.x-q.x,p.y-q.y)>=r+radius(q),'Overlapping stars '+p.note.id+' '+q.note.id+' at '+w)
  }
  assert.equal(sheet.pins.length,points.length)
  assert.equal(sheet.links.length,stars.reduce((sum,n)=>sum+n.after.length,0))
  // Test both directions. The incoming node can be under a fixed heading
  // even if the initial map and every outgoing node look correct.
  for(const {start,end} of sheet.links){
    for(const [from,to] of [[start,end],[end,start]]){
      const {x,y}=magnify(to,from,1,sheet)
      assert(!labels.some(box=>Math.abs(x-box.x)<box.w/2&&Math.abs(y-box.y)<box.h/2),
        'Lens hid '+to.note.id+' when pointing at '+from.note.id+' at '+w)
    }
  }
  for(const mouse of [{x:0,y:0},{x:w/2,y:h/2},{x:w,y:h},...sheet.pins.filter(p=>p.note.id==='lca'||p.note.id==='graph')]){
    const fixed=magnify(mouse,mouse,1,sheet)
    assert.equal(fixed.x,mouse.x)
    assert.equal(fixed.y,mouse.y)
    const frame=sheet.pins.map(p=>magnify(p,mouse,1,sheet))
    fitMarks(sheet,frame)
    const radii=sheet.pins.map((p,i)=>frame[i].k*p.r*(!p.note.practice&&p.note.parents.length+p.note.after.length>=4?1.44:1))
    for(const [i,{x,y,k}] of frame.entries()){
      assert(x>=0&&y>=0&&x<=w&&y<=h&&k>0,'Lost point at the edge of the lens')
      for(let j=0;j<i;j++) {
        const separation=Math.hypot(x-frame[j].x,y-frame[j].y)
        assert(separation+.001>=radii[i]+radii[j],'Lens overlapped two points at '+w)
      }
    }
  }
}
console.log('Verified '+points.length+' home points, '+groups.size+' subjects & topics, '+course.length+' chapters and '+algorithm.length+' algorithm notes.')
