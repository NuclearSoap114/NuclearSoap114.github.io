import program from './course.json' with {type:'json'}
import type {Lesson} from './fields'

export const chapters=program
export const sequence=program.flatMap((part,i)=>part.ids.map((id,j)=>({
  id, chapter:part, part:i+1, step:j+1, position:(i+1)*100+j+1
})))
export const courseOf=new Map(sequence.map(n=>[n.id,n]))
export function syllabus(index:Map<string,Lesson>) {
  return chapters.map(part=>({
    ...part,notes:part.ids.map(id=>{
      const lesson=index.get(id)
      if(!lesson)throw new Error('Unknown course entry '+id)
      return lesson
    })
  }))
}
export const courseLink=(part:string,entry?:string)=>'/algorithm/#'+(entry?'lesson-'+entry:part)
