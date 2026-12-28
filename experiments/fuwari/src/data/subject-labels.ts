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
export const subjects: Record<Shelf,string> = {
  algo:'算法与竞赛', net:'计算机网络', arch:'计算机组成', os:'操作系统',
  math:'概率论', se:'软件工程', dev:'编程开发', theory:'思政',
}
