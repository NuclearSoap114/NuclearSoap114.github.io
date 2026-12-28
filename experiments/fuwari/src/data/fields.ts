export const fields = {
  algo: '算法与竞赛',
  math: '数学',
  ds: '数据结构',
  arch: '计算机组成原理',
  os: '操作系统',
  net: '计算机网络',
  se: '软件工程',
  dev: '编程开发',
  theory: '思政理论',
} as const
export type Field = keyof typeof fields
export type Lesson = {
  id: string
  label: string
  title: string
  url: string
  subject: string
  section: string
  field: Field
  hook: string
  aliases: string
  needs: Record<string, string>
  after: string[]
  level: number
  order: number
}

export const skies = [
  { key: 'algo', name: '算法', fields: ['algo'] },
  { key: 'math', name: '数学', fields: ['math'] },
  { key: '408', name: '408', fields: ['ds','arch','os','net'] },
  { key: 'se', name: '软件工程', fields: ['se'] },
  { key: 'dev', name: '开发', fields: ['dev'] },
  { key: 'theory', name: '思政', fields: ['theory'] },
]
export const skyLink = (id: string) => '/stars/?star=' + encodeURIComponent(id)
