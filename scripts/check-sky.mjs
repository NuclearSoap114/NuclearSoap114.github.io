// Run on the exact static output that will be served by Pages.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve, sep} from 'node:path'
import {levels, lineage} from '../experiments/fuwari/src/utils/order.ts'
import {nearSky} from '../experiments/fuwari/src/scripts/constellations.ts'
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
const activities = {matrix:'matrix', mobius:'mobius', xor:'basis', replacement:'pages', bayes:'bayes'}
let edges=0
for(const [step,layer] of layers.entries()) {
  for (const n of layer) {
    assert.equal(n.level,step,n.id+' is in the wrong group')
    assert.match(n.url,/^\/notes\/.+\/$/)
    const file = resolve('dist','.'+decodeURIComponent(n.url),'index.html')
    assert(file.startsWith(root+sep),'Bad article path')
    const source=read(file)
    assert(source.includes('data-lesson="'+n.id+'"'),n.id+' missing a return link')
    if (activities[n.id]) {
      assert(source.includes('data-activity="'+activities[n.id]+'"'), n.id+' missing a practice panel')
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
  assert(s.fields.includes(map.get(s.entry)?.field),'Invalid starting point for '+s.name)
}
const route = id => layers.map(items=>items.filter(n=>lineage(map.get(id),map).has(n.id))
  .map(n=>n.id).sort()).filter(items=>items.length)
assert.deepEqual(route('matrix'),[['bits','dp'],['power','transfer'],['matrix']])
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
