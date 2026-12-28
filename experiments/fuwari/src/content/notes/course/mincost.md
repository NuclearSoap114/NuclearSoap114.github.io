---
public: true
title: "最小费用最大流"
series: "算法路线 · 图论进阶"
subject: "算法与竞赛"
section: "算法"
slug: "course/mincost"
order: 569
---

两名送货员各能接一单，东站、西站各要一单。先让尽量多的站点收到货，再让总路费尽量少。

| 路费 | 东站 | 西站 |
| --- | ---: | ---: |
| 甲 | 3 | 5 |
| 乙 | 4 | 12 |

最便宜的一单是甲去东站。把这单固定下来，乙就只能花 12 去西站，合计 15。可让乙去东站、甲去西站，合计只要 9。第一次明明选了最便宜的路，第二次该怎样把它改回来？

## 退掉一单，路费也得退

把源点连向两人，两人各自连向两个站，两站再连到汇点。每条边容量都为 1，只有人到站的边收表中的路费。先沿最便宜的路送出一单，再看残量网络。

```text
第一次  源 → 甲 → 东站 → 汇
第二次  源 → 乙 → 东站 → 甲 → 西站 → 汇
```

第二次经过的“东站到甲”是一条反向边，表示撤掉甲去东站的那一单。它的单位费用必须是 $-3$。这条增广路的净费用为 $4-3+5=6$，比直接再付 12 便宜。于是总费用从 3 变成 9。若把反向费用写成 0，分配即使碰巧对了，账也会算成 12。

## 每次只多送一单位，为什么能得到最便宜的方案

下面只讨论整数容量和整数流。允许原边有负费用，要求初始网络中容量为正的边不能组成负费用环。先看流量为 0 的方案。任何非零的环流都能拆成若干条环，绕环不会省钱，所以从全零流开始已经最优。

假设当前送出 $f$ 单位，且在这个流量下费用最低。残量网络里不可能有负费用环。否则沿环推一单位，各点收支都不变，费用却更少。

拿任意一份送出 $f+1$ 单位的方案和当前方案相减。某条原边用多了，差额放在正向残量边上。用少了，差额放在反向边上。每一笔都不超过对应的剩余容量，费用加起来正好是两份方案的差。

差额在源点多流出 1，在汇点多流入 1，其他点收支相等。临时加一条从汇点回源点的边，让这 1 单位也平衡，就可以沿有流量的边走出环，逐个拆完。把临时边拿掉，它所在的环就变成一条源到汇的路，余下都是环。

余下的环费用非负，所以两份方案的费用差不小于最短增广路的费用，哪怕这条路的费用是负数也一样。沿它送一单位就能达到下界，新的流量下仍然最优。直到残量网络中找不到增广路，流量就达到了最大值。

## 反向边出现以后要能处理负权

用 Bellman-Ford 求残量网络里的最短路，只看容量为正的边。为了让路径上的边容易核对，再沿满足 $d[u]+w=d[v]$ 的边做一次 BFS。最短路的每一段前缀都已最短，因此一定能搜到一条这样的路。BFS 给每个点只记一次前驱，零费用环也不会让回溯绕圈。

输入 `n m s t`，随后 $m$ 行 `u v cap cost` 表示有向边、容量和单位费用。点从 1 编号，源汇不同。$2\le n\le 60$，$0\le m\le150$，容量是 0 到 3 的整数，费用为绝对值不超过 $10^6$ 的整数，满足前面的无负环条件。允许平行边。输出最大流量及该流量下的最小费用。

```text
6 8 1 6
1 2 1 0
1 3 1 0
2 4 1 3
2 5 1 5
3 4 1 4
3 5 1 12
4 6 1 0
5 6 1 0
```

两名送货员编号为 2 和 3，两站编号为 4 和 5，输出 `2 9`。

```cpp
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

struct Edge { int u, v, cap, cost; };

int main() {
    int n, m, s, t;
    cin >> n >> m >> s >> t;
    vector<Edge> edges;
    vector<vector<int>> g(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v, cap, cost;
        cin >> u >> v >> cap >> cost;
        edges.push_back({u, v, cap, cost});
        edges.push_back({v, u, 0, -cost});
        g[u].push_back(2 * i);
        g[v].push_back(2 * i + 1);
    }
    int flow = 0;
    long long total = 0;
    const long long inf = 1LL << 60;
    while (true) {
        vector<long long> d(n + 1, inf);
        d[s] = 0;
        for (int pass = 1; pass < n; ++pass) {
            bool changed = false;
            for (auto e : edges) {
                if (!e.cap || d[e.u] == inf) continue;
                if (d[e.u] + e.cost < d[e.v]) {
                    d[e.v] = d[e.u] + e.cost;
                    changed = true;
                }
            }
            if (!changed) break;
        }
        if (d[t] == inf) break;

        vector<int> pre(n + 1, -1);
        queue<int> q;
        q.push(s);
        pre[s] = -2;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int id : g[u]) {
                auto e = edges[id];
                if (!e.cap || pre[e.v] != -1) continue;
                if (d[u] + e.cost != d[e.v]) continue;
                pre[e.v] = id;
                q.push(e.v);
            }
        }
        for (int v = t; v != s; v = edges[pre[v]].u) {
            int id = pre[v];
            --edges[id].cap;
            ++edges[id ^ 1].cap;
        }
        ++flow;
        total += d[t];
    }
    cout << flow << ' ' << total << '\n';
}
```

最大流记为 $F$，每轮最多扫 $n-1$ 遍边再做一次 BFS。计入最后一次失败搜索，时间 $O((F+1)(nm+n+m))$，空间 $O(n+m)$。这里 $F\le3m$，适合逐单位增广。单次路径费用绝对值至多 $(n-1)10^6$，总费用用 `long long`。

源点到汇点没有路，另有两个点自成一环，绕一圈能省 2 元，边的容量都是 1。沿环送一圈，源汇之间的流量仍为零，费用却降到了 $-2$。只找增广路会漏掉它，所以连与源汇不相通的负费用环也得排除。

逐次最短路增广的条件和证明可对照 OI Wiki [费用流](https://oi-wiki.org/graph/flow/min-cost/)。
