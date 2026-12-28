---
public: true
title: "最小割与残量网络"
series: "算法路线 · 图论进阶"
subject: "算法与竞赛"
section: "算法"
slug: "course/mincut"
order: 568
---

货物从 1 号站出发，经单向运输线送往 4 号站。关闭一条线要赔付与它的运力相等的钱。想让货物再也运不到 4，最少得花多少？同一对站点间可以有多条独立线路。

| 线路编号 | 方向 | 运力 |
| ---: | --- | ---: |
| 1 | $1\to2$ | 5 |
| 2 | $1\to3$ | 2 |
| 3 | $2\to3$ | 1 |
| 4 | $2\to4$ | 2 |
| 5 | $3\to4$ | 5 |
| 6 | $3\to2$ | 11 |
| 7 | $2\to4$ | 1 |

把 1 发出的两条线全关，要花 7。换个办法，允许货物送到 2，只要它出不了 1、2 这两个站就行。关掉编号 2、3、4、7，合计只要 6。第 6 条线虽然也跨过两边，可它开回 2，留着没关系。

## 任意一份运输方案都能给出下界

把全部站点分成两组，源点在 $S$，汇点在 $T$。这叫一个割。割的容量等于原图里所有从 $S$ 指向 $T$ 的边的容量之和。关掉它们一定能截断运输。反过来，任取一种能截断运输的关线方案，把关完以后从源点还能到达的点当成 $S$。原图中从 $S$ 到外面的线一定都关过了，所以只考虑这种割不会漏掉更便宜的方案。

把 $S$ 内所有站点的流出减流入相加，内部的线正好抵消。除源点外，其他站点都满足流量守恒。于是总运输量等于流出 $S$ 的量减去流回 $S$ 的量，最多只能达到割的容量。

例子里，先从 1 经过 2 直送 3 单位到 4，再经过 3 直送 2 单位，最后沿 $1\to2\to3\to4$ 送 1 单位。真的运出了 6，所以上面花 6 的方案已经最便宜。

## 让最后一次搜索指出关哪些线

一条运力为 5 的线送了 2 单位，还能往前多送 3，也能撤回已送的 2。在图上给这两个选择各画一条边，正向容量为 3，反向容量为 2。把每条线都这样拆开，就得到了残量网络。

从源点到汇点找一条还有余量的路，沿路能多送的量，取决于最窄的那条边。这样多送一次叫一次增广。每次都把正反两边的余量更新好，再找下一条路。最后一次从源点搜不到汇点时，把搜到的所有点放在 $S$ 里。这个割恰好让上面的下界取等。

- 每条从 $S$ 到 $T$ 的原边都已送满。只要还有空位，就能顺着它再搜到一个点。
- 每条从 $T$ 到 $S$ 的原边上流量都是 0。若有正流量，就能沿它的反向残量边从 $S$ 走到 $T$。

因此当前流量等于这个割的容量，同时证明了流量最大、割的容量最小。要输出线路编号，只扫原边，检查两端分别在哪一侧。把所有送满的边都输出会多选，因为同侧的边也可能送满。

首行输入 `n m s t`，$s,t$ 是不同的源点、汇点，点编号从 1 开始。随后 $m$ 行是 `u v cap`，按读入顺序给边从 1 编号。$2\le n\le 200$，$0\le m\le 500$，容量为 0 到 20 的整数。第一行输出最小割容量，第二行先写割边数，再升序列出一组最小割的原边编号。

```text
4 7 1 4
1 2 5
1 3 2
2 3 1
2 4 2
3 4 5
3 2 11
2 4 1
```

输出为

```text
6
4 2 3 4 7
```

```cpp
#include <algorithm>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

struct Edge { int from, to, cap; };

int main() {
    int n, m, s, t;
    cin >> n >> m >> s >> t;
    vector<vector<int>> g(n + 1);
    vector<Edge> edges;
    for (int i = 0; i < m; ++i) {
        int u, v, c;
        cin >> u >> v >> c;
        edges.push_back({u, v, c});
        edges.push_back({v, u, 0});
        g[u].push_back(2 * i);
        g[v].push_back(2 * i + 1);
    }
    vector<int> pre(n + 1);
    int flow = 0;
    while (true) {
        fill(pre.begin(), pre.end(), -1);
        queue<int> q;
        q.push(s);
        pre[s] = -2;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int id : g[u]) {
                auto e = edges[id];
                if (!e.cap || pre[e.to] != -1) continue;
                pre[e.to] = id;
                q.push(e.to);
            }
        }
        if (pre[t] == -1) break;
        int delta = edges[pre[t]].cap;
        for (int v = t; v != s; v = edges[pre[v]].from)
            delta = min(delta, edges[pre[v]].cap);
        for (int v = t; v != s; v = edges[pre[v]].from) {
            int id = pre[v];
            edges[id].cap -= delta;
            edges[id ^ 1].cap += delta;
        }
        flow += delta;
    }
    vector<int> cut;
    for (int i = 0; i < m; ++i) {
        auto e = edges[2 * i];
        if (pre[e.from] != -1 && pre[e.to] == -1)
            cut.push_back(i + 1);
    }
    cout << flow << '\n' << cut.size();
    for (int id : cut) cout << ' ' << id;
    cout << '\n';
}
```

每条原边单独配一条反向边，两者编号最低位相反。每次成功的 BFS 至少多送 1，设最大流为 $F$，连最后一次搜索共用 $O((F+1)(n+m))$ 时间和 $O(n+m)$ 空间。这里 $F\le 20m$，容量大时可改用 Dinic，最后仍按残量可达性找割。

若把 3 到 2 的运力从 11 改成 20，最优值会变吗？原来的 6 单位运输完全没用这条线，原来的割也没切它，上下界都还在 6。

定义见 OI Wiki [最小割](https://oi-wiki.org/graph/flow/min-cut/)，流量和割容量的关系见[最大流](https://oi-wiki.org/graph/flow/max-flow/)。
