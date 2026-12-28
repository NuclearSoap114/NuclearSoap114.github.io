---
public: true
title: "Prim 最小生成树"
series: "算法路线 · 图论基础"
subject: "算法与竞赛"
section: "算法"
slug: "course/prim"
order: 570
---

从站点 1 往外铺线，接到 2 要花 2 元，接到 3 要花 4 元，2 和 3 之间只要 3 元。铺好 1 到 2 后，下一个站点 3 应该从哪里接？

如果问从 1 到 3 的最短路，直走只要 4，经过 2 要 $2+3=5$。但现在 1 到 2 的线已经铺好，接入 3 只需要再付 3 元。让所有站点互通时，之前付过的钱不用再付一遍。

## 每个站只记最便宜的一根线

让 $S$ 表示已经接通的站点。对每个集合外的站点 $v$，记 `best[v]` 为从 $S$ 直接连到它的一条边的最低造价。下一步选 `best` 最小的站点 $u$ 加入 $S$。原来接到其他站的候选还在，现在只是多了一种从 $u$ 出发的选择，拿 $w(u,v)$ 和 `best[v]` 比就够了。

给开头的图加一个 4 号站。2 接到 4 要花 6，3 接到 4 有补贴，实际造价为 $-1$。这里要求所选边恰好组成一棵生成树。

| 已接通 | 接到 2 | 接到 3 | 接到 4 |
| --- | ---: | ---: | ---: |
| 1 | 2 | 4 | 暂无 |
| 1、2 | 已接 | 3 | 6 |
| 1、2、3 | 已接 | 已接 | -1 |

最后付 $2+3-1=4$ 元。若用 `best[u] + w(u,v)` 做更新，刚处理 2 就会把经 2 接入的代价算成 $2+3=5$，于是保留原来的 4。开头那笔钱重复算了一遍，反倒错过了造价 3 的线。

## 这次选的边会不会耽误后面

假设有一棵最小生成树包含前面选定的边。一开始没选边，只要图连通就满足。现在选中从 $S$ 连到外面的一条最轻边 $e$。若树里已经有它，继续就行。

否则把它放进树，得到一个环。沿原来两端之间的树上路径走，至少还要经过另一条跨出 $S$ 的边 $f$。已经选定的边都在 $S$ 内，拆掉 $f$ 不会拆掉它们。又因为 $e$ 的权值不超过 $f$，换完仍是最小生成树。每次都添进一个新点，最后恰好选满 $n-1$ 条边。整个论证只比较大小，边权为负也成立。

## 点不多时用一张矩阵

输入 `n m`，随后 $m$ 行 `u v w` 为无向边，编号从 1 开始。$1\le n\le2000$，$0\le m\le 2\times10^6$，$|w|\le10^9$。输出最小生成树的权值和，不连通则输出 `IMPOSSIBLE`。

```text
4 6
1 2 2
1 3 4
2 3 3
2 4 6
3 4 -1
1 2 8
```

最后那条平行边更贵，不会覆盖原来的 2，输出 `4`。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    const int inf = 2000000000;
    vector<vector<int>> cost(n + 1, vector<int>(n + 1, inf));
    for (int i = 0; i < m; ++i) {
        int u, v, w;
        cin >> u >> v >> w;
        cost[u][v] = cost[v][u] = min(cost[u][v], w);
    }
    vector<int> best(n + 1, inf);
    vector<char> used(n + 1);
    best[1] = 0;
    long long answer = 0;
    for (int step = 0; step < n; ++step) {
        int u = 0;
        for (int v = 1; v <= n; ++v)
            if (!used[v] && best[v] < best[u]) u = v;
        if (!u) {
            cout << "IMPOSSIBLE\n";
            return 0;
        }
        used[u] = true;
        answer += best[u];
        for (int v = 1; v <= n; ++v)
            if (!used[v]) best[v] = min(best[v], cost[u][v]);
    }
    cout << answer << '\n';
}
```

`best[1] = 0` 只是指定从 1 开始，第一轮不收费。`best[0]` 一直是无穷大，若扫描后还没选到点，说明两侧之间已经没有边。每轮扫一遍候选、一行矩阵，含建图时间 $O(n^2+m)$，空间 $O(n^2)$。权值和可能达到万亿量级，记在 `long long` 里。

把站点数改成 5，别加新边，会不会仍然输出 4？前四轮确实能攒到 4，最后却没有线能通往 5，输出 `IMPOSSIBLE`。

按点扩展的 Prim 算法见 OI Wiki [最小生成树](https://oi-wiki.org/graph/mst/)。
