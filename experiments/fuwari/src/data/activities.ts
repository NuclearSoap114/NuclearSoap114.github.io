// Lesson ID → lazy-loaded demo directory and the question on its cover.
export const activities: Record<string, [string, string]> = {
 matrix: ['matrix', '这一列右边能接几种？'],
 mobius: ['mobius', '把不互质的点减掉'],
 xor: ['basis', '插入 6，为什么变成了 0？'],
 replacement: ['pages', '多一个页框，反而多一次缺页？'],
 diameter: ['diameter', '离 1 最远的两个点，彼此也最远吗？'],
 maze: ['maze', '两条路都是 7 步，为什么走上面？'],
 'read-loop': ['read-loop', '两个 4，哪个算得分？'],
 prefix: ['prefix', '左端的 −3 怎么没了？'],
 bits: ['bits', '第 3 位为什么只移两格？'],
 dsu: ['dsu', '一座桥，为什么能连通四对岛？'],
 segtree: ['segtree', '第 3 项改成 9，哪几段跟着变？'],
 hull: ['hull', '来了一个点，为什么要连删两个？'],
 lis: ['lis', '末尾表里的 1 能接上 5 吗？'],
 knapsack: ['knapsack', '为什么同一格能算出 3 和 6？'],
 lca: ['lca', '跳到同一个点，为什么要等？'],
 binary: ['binary', '同厚的书插在哪个缝？'],
 dijkstra: ['dijkstra', '堆里为什么有两个 2 号？'],
 kmp: ['kmp', '失配后，这个 b 还要比吗？'],
 bayes: ['bayes', '抽到的次品来自哪条线？'],
}
export const exercises = Object.keys(activities)
