// Selected notes and short introductions for the home page.
export const homePicks = [
 {title:'矩阵快速幂',label:'题解 · 状态压缩',description:'给颜色重新编号，很多列就成了同一种状态。列数很大时，可以把一次转移写成矩阵，再连续平方。',motif:'matrix'},
 {title:'莫比乌斯反演',label:'算法 · 莫比乌斯函数 · 数论',description:'先用线性筛求出 μ，再按约数做容斥，数一数有多少对数互质。',motif:'sieve'},
 {title:'异或线性基',label:'算法 · 数据结构',description:'从最高位开始消元，把一组数压成一组基，再用它求最大的子集异或和。',motif:'xor'},
 {title:'TCP 拥塞控制',label:'计算机网络 · 传输层',description:'对着窗口曲线看慢开始和拥塞避免，再比较超时与收到重复确认后的变化。',motif:'network'},
 {title:'树上最小支配集',label:'题解 · 树形 DP',description:'一个点可以覆盖自己和邻点。按谁来覆盖当前节点分三种状态，求整棵树最少选几个点。',motif:'tree'},
];
