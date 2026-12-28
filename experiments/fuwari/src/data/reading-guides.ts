// Short jumps in the expanded contents for the longest original notes.
// Match a rendered heading slug, never a sequence number from the old vault.
type Jump = [slug:string, action:string, question:string]
export const guides: Record<string,Jump[]> = {
  expectation: [
    ['五指示变量','初读','十次抛硬币，能有几个正面？'],
    ['二十三三道相似的抛硬币题','对照','数正面和等正面，差在哪儿？']
  ],
  xor: [
    ['十一为什么这样贪心是正确的','初读','没有存下 6，怎么还能凑出 6？'],
    ['十七线性基和-01-trie-的区别','辨析','只能挑一个，还是可以挑几个？']
  ],
  mobius: [
    ['十二莫比乌斯函数最重要的性质','初读','6 的四个约数怎样互相抵消？'],
    ['十九用约数个数验算反演','验算','把 12 代回去试一遍']
  ],
  flow: [
    ['十三dinic-完整顺序','初读','已经推了 4，为什么还要跑 BFS？'],
    ['二十三用开头的例子查实现','查错','两个人怎么只配成了一对？']
  ],
  'ds-4': [
    ['2-区间加--区间和双树状数组','初读','两棵树各存什么？'],
    ['67-双-bit-公式不能混用','验算','试算 3、3、5、4 的前三项']
  ],
  cartesian: [
    ['构造过程','初读','6 入栈后，3 和 5 在哪儿？'],
    ['3-两条边的方向不要写反','查错','最后弹出的点接在哪边？']
  ],
  'algo-15': [
    ['4-最重要的问题到底按照什么属性聚合','初读','要同时查颜色和类型，怎么存？'],
    ['8-为什么顺序非常重要','查错','先存再查会不会把自己算进去？']
  ],
  knapsack: [
    ['五完全背包','初读','顺着扫得 6，倒着扫为什么得 3？'],
    ['3-方案数组合和排列','辨析','1 + 2 和 2 + 1 算几种？']
  ]
}

export const exercisesByLesson: Record<string,{label:string;title:string;url:string}> = {
  'algo-22': {label:'原题', title:'CF451E · Devu and Flowers', url:'https://codeforces.com/problemset/problem/451/E'},
  knapsack: {label:'练习', title:'AtCoder DP D · Knapsack 1', url:'https://atcoder.jp/contests/dp/tasks/dp_d?lang=en'},
  kmp: {label:'练习', title:'CSES 1753 · String Matching', url:'https://cses.fi/problemset/task/1753/'}
}
