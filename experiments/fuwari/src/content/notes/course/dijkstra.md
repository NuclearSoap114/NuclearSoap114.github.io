---
public: true
title: "Dijkstra 单源最短路"
series: "算法路线 · 图论基础"
subject: "算法与竞赛"
section: "算法"
slug: "course/dijkstra"
order: 442
---

从仓库 1 到 2，直走 12 分钟。路过 3 换一条路，先走 4 分钟，再走 3 分钟。2 到 4 还要 2 分钟，3 到 4 直走则要 10 分钟。所有路都是单向的。

先知道直走要 12 分钟，就拿这个数去算到 4 的时间，得到 14。等发现经 3 到 2 只要 7 分钟，2 后面的路又得重算。能不能挑个顺序，每个路口的出边只算一遍？

## 先确定谁的距离

从 1 直接能到的路口里，3 比 2 近。要花不到 4 分钟赶到 3，只能另找一条路。可从 1 出发，光走完第一段就至少要 4 分钟。

先把 3 的距离定成 4。沿它的出边往前试，2 的距离降到 7，4 的距离暂定 14。再选 2，4 就降到了 9。沿一条边试着缩短距离，这一步叫松弛。

一般地，先把起点的距离设为 0，其他点暂定为无穷大。起点最先确定。记已经确定距离的点集为 $S$，每次从集合外挑一个暂定距离有限且最小的点 $u$。假定 $S$ 内的答案已经正确，考虑任意一条从起点到 $u$ 的路，找出它第一次离开 $S$ 到达的点 $v$。

当时从集合内的前一个点向 $v$ 松弛过，因此暂定距离 $d[v]$ 至多是走到这里的路长。所有边权非负，剩下的路再短也不能把总长降下去。于是

$$
d[u]\le d[v]\le \text{走到 }v\text{ 的路长}\le \text{整条路长}.
$$

另一方面，每个有限的暂定距离都来自一条实际走过的路线。$d[u]$ 既能达到，又不会比任何一条路更长，可以放心放进 $S$。若再也挑不出这样的点，剩下的点都不可达。否则沿路第一次走出 $S$ 时，就会遇到一个暂定距离有限的点。

## 堆里的两个 2 号路口

每次扫遍所有点去找最小值，光是选点就可能要 $O(n^2)$ 时间。用小根堆存 `(距离,点号)`，发现更短的路就再放一项。开头的 `(12,2)` 不用在堆里找出来删掉。等它到堆顶时，`d[2]` 早就变成了 7，两者一比就能跳过。

第一行是 `n m s`。随后 $m$ 行每行 `u v w`，表示从 $u$ 到 $v$ 的有向边，边权 $0\le w\le10^9$。$1\le n\le 2\times10^5$，$0\le m\le 5\times10^5$。输出从 $s$ 到 1 至 $n$ 的距离，不可达写 `-1`。

```text
5 5 1
1 2 12
1 3 4
3 2 3
2 4 2
3 4 10
```

第 5 个点没有接路，输出为 `0 7 4 9 -1`。

```cpp
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m, s;
    cin >> n >> m >> s;
    vector<vector<pair<int, int>>> g(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v, w;
        cin >> u >> v >> w;
        g[u].push_back({v, w});
    }
    using Item = pair<long long, int>;
    priority_queue<Item, vector<Item>, greater<Item>> pending;
    const long long inf = 1LL << 60;
    vector<long long> d(n + 1, inf);
    d[s] = 0;
    pending.push({0, s});
    while (!pending.empty()) {
        auto [du, u] = pending.top();
        pending.pop();
        if (du != d[u]) continue;
        for (auto [v, w] : g[u]) {
            if (du + w < d[v]) {
                d[v] = du + w;
                pending.push({d[v], v});
            }
        }
    }
    for (int v = 1; v <= n; ++v)
        cout << (d[v] == inf ? -1 : d[v]) << (v == n ? '\n' : ' ');
}
```

每次只在严格变短时入堆。每个可达点只用展开一次，每条边至多引起一次入堆。加上起点，全程最多入堆 $m+1$ 次。计入初始化，总时间 $O(n+m\log(m+2))$，总空间 $O(n+m)$。删掉绕圈的部分就能让最短路至多含 $n-1$ 条边，在给定范围内多加一条边也不会超过 `long long`。

若只问到 4 的距离，第一次把 4 放进堆就返回会得到多少？会得到 14。等到 4 第一次带着有效距离出堆，才能返回 9。若把 $3\to2$ 的权值改成 $-3$，从 1 到 3 的前半段长 4，走完到 2 却只要 1。证明中的最后一个不等式就失去了保证。

证明和其他选点方法见 OI Wiki [最短路](https://oi-wiki.org/graph/shortest-path/)的 Dijkstra 算法一节。
