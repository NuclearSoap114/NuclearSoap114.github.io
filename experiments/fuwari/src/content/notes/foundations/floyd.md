---
public: true
title: "Floyd 的中转点顺序"
series: "基础补记"
subject: "算法与竞赛"
section: "算法"
slug: "foundations/floyd"
order: 312
---

有向图里，$0\to1$ 的直达边长 9，另有一条绕路 $0\to2\to3\to1$，每条边长 1。只给这四条边。

把 Floyd 的三层循环按 `i, j, k` 从小到大各跑一遍，算出的 $d[0][1]$ 仍然是 9。为什么连这么短的一条路都找不到？

## 轮到点对 (0, 1) 时，缺两段路

这时刚处理完 $(0,0)$。尝试经 2 中转，手里有 $0\to2$，还没算出 $2\to1$。改经 3 中转，又只有 $3\to1$，还没算出 $0\to3$。等后面两段路都补齐了，循环早已走过 $(0,1)$。

把 $k$ 放到最外层，每放开一个中转点，就把所有起终点组合算一遍。

- 放开 2 时，$d[0][3]$ 由 $0\to2\to3$ 更新成 2。
- 放开 3 时，$d[0][1]$ 便能用刚算出的 $2+1$ 更新成 3。

## 这一轮能用哪些点

点号从 0 开始。令 $D_k(i,j)$ 表示从 $i$ 到 $j$，途中只允许用编号小于 $k$ 的点中转时的最短距离。起点和终点不受这个限制，所以刚才放开 2 时，终点可以是 3。

假设图中没有负环。对任意可达的点对，都能挑出一条不重复经过顶点的最短路。放开 $k$ 后，若最短路没用它中转，原来的距离就够了。若用到了它，在 $k$ 处分成两段，两段内部都只用更早放开的点。

$D_{k+1}(i,j)=\min(D_k(i,j),D_k(i,k)+D_k(k,j))$

这一轮反复要读的是第 $k$ 列和第 $k$ 行。它们会被自己写坏吗？看第 $k$ 列，候选距离是 $d[i][k]+d[k][k]$，而 $d[k][k]=0$，加完还是原值。第 $k$ 行同理。于是可以直接在原表更新，内层两个循环也可以互换。

## 实现

先把 $n\times n$ 的表填成 `INF`，对角线填 0，再读边并取最小值，避免重边把更短的边盖掉。这里假定每轮算出的有限距离的绝对值都小于 `INF`，两段相加能放进 `long long`。

```cpp
constexpr long long INF = 1LL << 60;

void floyd(std::vector<std::vector<long long>>& d) {
    for (std::size_t k = 0; k < d.size(); ++k) {
        const auto& fromK = d[k];
        for (auto& row : d) {
            const auto toK = row[k];
            if (toK == INF) continue;
            for (std::size_t j = 0; j < d.size(); ++j) {
                if (fromK[j] == INF) continue;
                row[j] = std::min(row[j], toK + fromK[j]);
            }
        }
    }
}
```

两段有一段不可达就跳过，否则遇到负边，`INF - 1` 会被当成一条更短的路。共 $n$ 轮，每轮最多检查 $n^2$ 对点，时间 $O(n^3)$，距离表占 $O(n^2)$ 空间。

路线题里，若只要求若干指定点至少各去一次，允许重复经过，可以先跑 Floyd，取出指定点之间的距离，再用状压 DP 枚举访问顺序。若要求每个点恰好走一次，就得当心。给开头的图再加一条边 $1\to2$，长度为 1。现在安排 $0\to1\to2$，查两次表得到 $3+1=4$。展开看看，实际走的是 $0\to2\to3\to1\to2$。刚出发就经过了 2，最后又去一次。

参考 [CP-Algorithms 对 Floyd 分阶段递推的说明](https://cp-algorithms.com/graph/all-pair-shortest-path-floyd-warshall.html)。
