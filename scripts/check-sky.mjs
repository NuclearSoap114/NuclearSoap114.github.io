// Run on the exact static output that will be served by Pages.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve, sep} from 'node:path'
import {activities} from '../experiments/fuwari/src/data/activities.ts'
import {levels, lineage} from '../experiments/fuwari/src/utils/order.ts'
import {fieldSky,nearSky} from '../experiments/fuwari/src/scripts/constellations.ts'
import {skies} from '../experiments/fuwari/src/data/fields.ts'

const read = path => readFileSync(path,'utf8')
const html = read('dist/stars/index.html')
const json = html.match(/<script\b[^>]*\bid="lessons"[^>]*>(.*?)<\/script>/s)
assert(json, 'Missing star data')
const stars = JSON.parse(json[1])
const map = new Map(stars.map(n=>[n.id,n]))
assert.equal(new Set(stars.map(n=>n.url)).size,stars.length,'Two stars for one article')
const layers = levels(stars)
const root = resolve('dist/notes')
for(const [key, [id,question]] of Object.entries(activities)){
  assert(map.has(key)&&question.trim().length,'Invalid practice key '+key)
  assert(read('experiments/fuwari/src/labs/'+id+'/demo.ts').includes('mount('),'Missing activity '+id)
}
// Build the path as a reader sees it, including the order of parallel
// prerequisites on the printed page. Validate every actual article footer.
const itineraries = new Map(stars.map(n=>[n.id,[]]))
for (const goal of stars) {
  const family = lineage(goal,map)
  const steps = stars.filter(n=>family.has(n.id))
  if (steps.length < 2) continue
  assert.equal(steps.at(-1).id,goal.id)
  for (const [i,current] of steps.entries()) {
    const next = steps[i+1]
    itineraries.get(current.id).push({
      id:goal.id, label:goal.label, size:steps.length, step:i+1,
      ...(next ? {next:[next.label,next.url]} : {})
    })
  }
}
let edges=0
for(const [step,layer] of layers.entries()) {
  for (const n of layer) {
    assert.equal(n.level,step,n.id+' is in the wrong group')
    assert.match(n.url,/^\/notes\/.+\/$/)
    const file = resolve('dist','.'+decodeURIComponent(n.url),'index.html')
    assert(file.startsWith(root+sep),'Bad article path')
    const source=read(file)
    assert(source.includes('data-lesson="'+n.id+'"'),n.id+' missing a return link')
    const paths=source.match(/\bdata-paths="([^"]*)"/)
    assert(paths,'Missing target data '+n.id)
    const encoded=paths[1].replace(/&#34;|&quot;/g,'"').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
    assert.deepEqual(JSON.parse(encoded),itineraries.get(n.id),'Incorrect target navigation '+n.id)
    assert.equal(source.includes('<nav data-reading-next'),!!itineraries.get(n.id).length,'Incorrect target footer '+n.id)
    if (activities[n.id]) {
      assert(source.includes('data-activity="'+activities[n.id][0]+'"'), n.id+' missing a practice panel')
    }
    const parents = Object.keys(n.needs)
    const family = lineage(n,map)
    for (const id of parents) {
      assert(map.get(id).level < step,'Backward edge')
      assert(map.get(id).after.includes(n.id),'Missing successor')
      assert(family.has(id),'Prerequisite missing from route')
      edges++
    }
    for(const id of n.after) assert(map.get(id).needs[n.id])
  }
}
// A link can identify both the current note and a different downstream
// target. Check the actual layout for every valid pair, including forks.
let routes = 0
for (const goal of stars) {
  const path = lineage(goal,map)
  for (const id of path) {
    routes++
    const current = map.get(id)
    for (const [width,height] of [[280,270],[350,270],[509,306],[510,306],[760,410]]) {
      const {points} = nearSky(current,map,width,height,goal)
      const byId = new Map(points.map(point=>[point.id,point]))
      const test = id+' → '+goal.id+' at '+width
      assert.equal(points.length,byId.size,'Repeated point: '+test)
      assert(byId.has(id),'Missing selection: '+test)
      for (const parent of Object.keys(current.needs)) assert(byId.has(parent),'Missing prerequisite: '+test)
      if (current!==goal) assert(current.after.some(next=>byId.has(next)&&path.has(next)),'Lost next step: '+test)
      for (const point of points) {
        for (const parent of Object.keys(map.get(point.id).needs)) {
          if (byId.has(parent)) assert(byId.get(parent).x<point.x,'Backward arrow: '+test)
        }
        for (const other of points) {
          if (point===other) continue
          assert(Math.abs(point.x-other.x)>=44 || Math.abs(point.y-other.y)>=44,'Overlapping touch targets: '+test)
        }
      }
    }
  }
}
for(const s of skies) {
  assert(stars.some(n=>s.fields.includes(n.field)),'Empty subject '+s.name)
}
// A subject shows the whole prerequisite closure, including independent
// notes. The algorithm view merges the data-structure and algorithm fields.
const subject = n=>n.field==='ds'?'algo':n.field
for(const field of new Set(stars.map(subject))){
  const scope=new Set(stars.filter(n=>subject(n)===field).flatMap(n=>[...lineage(n,map)]))
  for(const width of [320,780,1440]){
    const draw=fieldSky(field,map,width,subject)
    const positions=new Map(draw.points.map(p=>[p.id,p]))
    assert.equal(draw.points.length,scope.size,'Duplicated or missing note in '+field)
    assert.deepEqual(new Set(positions.keys()),scope)
    for(const p of draw.points){
      assert(p.x>=0&&p.y>=0&&p.x<=draw.width&&p.y<=draw.height,'Off chart '+field+'/'+p.id)
      for(const parent of Object.keys(map.get(p.id).needs)){
        assert(positions.get(parent).x<p.x,'Arrow points back from '+parent+' to '+p.id)
      }
      if(field==='algo')for(const other of draw.points){
        if(p!==other)assert(Math.hypot(p.x-other.x,p.y-other.y)>=44,'Crowded full chart '+p.id)
      }
    }
  }
}
const route = id => layers.map(items=>items.filter(n=>lineage(map.get(id),map).has(n.id))
  .map(n=>n.id).sort()).filter(items=>items.length)
// Keep the two independent arms and check the new programming prerequisites too.
assert.deepEqual(route('matrix'),[
  ['read-loop'],['bounds','condition'],['integer','loops'],['arrays','functions','io-lines'],
  ['mod','numeral','vector-cpp'],['bits','dp'],['power','transfer'],['matrix']
])
assert.deepEqual(Object.keys(map.get('matrix').needs).sort(),['power','transfer'])
assert.deepEqual(Object.keys(map.get('graph').needs).sort(),['containers','edges','recursion'])
assert.deepEqual(Object.keys(map.get('virtual-tree').needs).sort(),['euler-order','lca','sorting'])
assert.deepEqual(Object.keys(map.get('treap').needs).sort(),['bst','heap'])
for (const [goal,before] of Object.entries({
  'ds-4':['bit-tree','prefix-grid','compress','difference'],
  'mobius-blocks':['sieve','gcd','prefix','divisors'],
  'algo-22':['stars-bars','inclusion','divide-mod','power'],
  expectation:['dp','divide-mod'], 'tree-dp':['trees'], lca:['trees','doubling'],
  diameter:['trees','graph'], 'algo-24':['diameter','tree-dp'], maze:['graph','records'], mo:['pointers','vector-cpp'], 'persistent-tree':['records'],
  'algo-23':['dp','topology'], hld:['trees'], kmp:['functions'], 'prob-dp':['dp'], bounded:['unbounded','knapsack'], 'grid-dp':['dp','functions','vector-cpp']
})){
  const path=lineage(map.get(goal),map)
  for(const parent of before)assert(path.has(parent),'Missing learning step: '+parent+' → '+goal)
}
assert(!lineage(map.get('prob-dp'),map).has('divide-mod'))
assert.deepEqual(route('cpp-virtual'),[['cpp-objects'],['cpp-copy'],['cpp-slice'],['cpp-virtual']])
assert.deepEqual(route('qt-events'),[['qt-loop'],['qt-events']])
assert.deepEqual(route('left-join'),[['sql-group'],['left-join']])
assert.notEqual(map.get('events').url,map.get('qt-events').url)
assert.notEqual(map.get('tcp').url,map.get('tcp-practice').url)
assert(lineage(map.get('tcp-practice'),map).has('tcp'))
assert.deepEqual(Object.keys(map.get('mobius-blocks').needs).sort(),['mobius','quotients'])
assert.throws(()=>levels([{id:'a',needs:{b:'x'}},{id:'b',needs:{a:'x'}}]),/Cycle/)
assert.throws(()=>levels([{id:'x',needs:{u:'v'}}]),/Missing prerequisite/)
assert.throws(()=>levels([{id:'x',needs:{}},{id:'x',needs:{}}]),/Duplicate lesson/)
assert.throws(()=>levels([{id:'x',needs:{}},{id:'y',needs:{x:' '}}]),/Explain/)
console.log('Verified '+stars.length+' public stars, '+edges+' edges and '+layers.length+' layers across '+routes+' views.')
