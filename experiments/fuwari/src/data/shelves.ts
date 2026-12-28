import {exercises} from './activities'
import {courseOf} from './course'
import type {Lesson} from './fields'

// The whole sky is a projection of the reading catalogue. A shelf chooses a
// position, never an edge. In particular an exam recap needs no made-up parent.
export const shelves = {
  algo: '算法与竞赛',
  net: '计算机网络',
  arch: '计算机组成原理',
  os: '操作系统',
  math: '概率与统计',
  se: '软件工程',
  dev: '编程开发',
  theory: '思政理论',
} as const
export type Shelf = keyof typeof shelves
export const shelfOf = (n:Lesson):Shelf => n.field==='ds'?'algo':n.field
export {exercises}
export const subjects: Record<Shelf,string> = {
  algo:'算法与竞赛', net:'计算机网络', arch:'计算机组成', os:'操作系统',
  math:'概率论', se:'软件工程', dev:'编程开发', theory:'思政',
}
export function lane(n:Lesson):string {
  const algorithm=courseOf.get(n.id)
  if (algorithm)return algorithm.chapter.name
  if(n.field==='dev'||n.field==='theory')return n.subject
  if(n.field==='net'){
    if(n.order<=131||n.section==='课程笔记')return '网络基础'
    if(n.order<=136)return '数据通信'
    if(n.order<=143)return '链路与局域网'
    if(n.order<=150)return 'IP 与路由'
    if(n.order<=154)return '传输层'
    if(n.order<=163)return '网络应用'
    if(n.order<=168)return '协议与端口'
    if(n.order<=183)return '分层习题'
    return '综合复习'
  }
  if(n.field==='arch')return n.section
  if(n.field==='se'&&n.section==='面向对象分析与 UML')return 'UML 建模'
  if(n.field==='se'&&['软件工程概述','开发模型','名词解释','课程笔记'].includes(n.section))return '概述与过程'
  return n.section
}

// Only the map abbreviates a long title. The directory, search and all
// destinations retain the full wording of the published note.
const short:Record<string,string>={
  dp:'状态与转移', 'note-46':'历年试卷解析','note-47':'考前速记','note-48':'UML 常考图','note-52':'作业题解析',
  'note-54':'软件过程模型','note-55':'黑盒测试','note-57':'过程与对象','note-70':'测试题解析',
  'note-75':'材料与论述题','note-95':'泊松与边缘分布','note-99':'中国特色理论',
  'note-104':'革命与建设','note-108':'填空考点','note-112':'综合题补充',
  'note-113':'选择题型','note-164':'拓扑与分类习题','note-174':'特殊 IP 地址',
  'note-182':'网络模型要点','note-191':'软件危机','mobius-blocks':'莫比乌斯分块',
  'arch-119':'DMA 与中断','expectation':'概率与期望',
}
export function bookKey(n:Lesson) {
  return {id:n.id, title:n.title, label:short[n.id]??n.label, order:courseOf.get(n.id)?.position??n.order, area:shelfOf(n), lane:lane(n),
    url:n.url, section:n.section, level:n.level, parents:Object.keys(n.needs), after:n.after,
    aliases:n.aliases, practice:exercises.includes(n.id)}
}
export type Entry=ReturnType<typeof bookKey>
export const fullMap=(shelf?:Shelf)=>'/stars/'+(shelf?'?area='+shelf:'')
