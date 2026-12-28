---
public: true
title: "Kruskal 最小生成树"
series: "算法路线 · 图论基础"
subject: "算法与竞赛"
section: "算法"
slug: "course/kruskal"
order: 444
---

4 栋楼要铺网线，要求任意两栋都能通过已铺的线互通，可以经过别的楼。线路和造价如下，怎样花钱最少？

| 两端 | 1 和 2 | 2 和 3 | 1 和 3 | 3 和 4 | 1 和 4 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 造价 | 1 | 2 | 3 | 6 | 9 |

最便宜的三条线合计只要 6，却把 4 号楼落下了。铺完前两条线后，1 已经能通过 2 连到 3。第三条即使铺了，也只能让这三栋楼多一种走法。省下这笔钱，选 3 和 4 之间那条，花费共 $1+2+6=9$。

## 哪一条线可以换掉

在无向图里，连通所有点又不含环的边集构成一棵生成树。造价非负时，任何连通方案都能沿环删边，删到只剩一棵树，花费不会更高。若题目直接要求最小生成树，边权也可以为负。

Kruskal 把所有边按权值从小到大排列，只有当两端属于不同连通块时才选。每选一条，连通块数就少一。这样能防止成环，怎么保证总价最小？

设图连通，先找一棵包含之前所有选择的最小生成树 $T$。第一次还没选边，任意一棵最小生成树都行。现在准备选边 $e=(u,v)$，记已选边中 $u$ 所在的连通块为 $A$。

如果 $T$ 已经有 $e$，直接保留它。否则看 $T$ 中从 $u$ 到 $v$ 的唯一路径，找它第一条离开 $A$ 的边 $f$。这条边不可能是之前选过的。它也不可能比 $e$ 便宜，因为连通块只会合并，若更早遇到 $f$，当时它的两端肯定还分开，就该选它了。

把 $e$ 加入 $T$，刚好形成一个经过 $f$ 的环。拆掉 $f$，树仍然连通，价格没涨，之前选过的边也都还在。于是每一步之后总能保留一棵包含全部已选边的最小生成树。选满 $n-1$ 条时，选出来的边恰好就是这棵树。

## 不必每加一条边就搜全图

用并查集表示连通块，每个点起初单独成块。若两端找到的根相同，就跳过这条边。否则把小块的根接到大块的根下。

首行输入 `n m`，点号为 1 到 $n$，随后 $m$ 行 `u v w` 表示无向边。$1\le n\le 2\times10^5$，$0\le m\le5\times10^5$，$|w|\le10^9$。输出最小生成树的权值和，图不连通时输出 `IMPOSSIBLE`。

```text
4 5
1 4 9
1 2 1
2 3 2
1 3 3
3 4 6
```

输出是 `9`。

```cpp
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

struct Edge { int u, v, w; };

int main() {
    int n, m;
    cin >> n >> m;
    vector<Edge> edges(m);
    for (auto& e : edges) cin >> e.u >> e.v >> e.w;
    sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) {
        return a.w < b.w;
    });

    vector<int> parent(n + 1), size(n + 1, 1);
    iota(parent.begin(), parent.end(), 0);
    auto root = [&](int u) {
        while (u != parent[u]) u = parent[u];
        return u;
    };
    int parts = n;
    long long cost = 0;
    for (auto [u, v, w] : edges) {
        int a = root(u), b = root(v);
        if (a == b) continue;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        cost += w;
        if (--parts == 1) break;
    }
    if (parts == 1) cout << cost << '\n';
    else cout << "IMPOSSIBLE\n";
}
```

若扫完还有多个块，原图中就没有边能连起它们。单点图本来就只有一个块，总代价为 0。

每当一个点到根的距离增加一，它所在块的大小至少翻倍，因此找根至多走 $\lfloor\log_2 n\rfloor$ 步。总时间 $O(n+m\log(m+2)+m\log(n+1))$，空间 $O(n+m)$。树只有 $n-1$ 条边，权值和用 `long long` 足够。

把 1 和 4 之间的造价也改成 6，最优方案有几种？两种。最便宜的两条线都要保留，通往 4 的两条线任选一条。上面的换边理由允许等价交换，排在前面的同价边未必出现在每一棵最小生成树里。

关于按边选取和按点扩展的区别，见 OI Wiki [最小生成树](https://oi-wiki.org/graph/mst/)。
