---
public: true
title: "无向图的割点"
series: "算法路线 · 图论进阶"
subject: "算法与竞赛"
section: "算法"
slug: "course/cuts"
order: 565
---

两个三角形共用一个路口 2。左边的路口是 1、2、3，右边是 2、4、5。任意封一条路，两边还能通。若把整个 2 号路口封起来呢？

左边只剩 1 和 3，右边剩 4 和 5，两边就分开了。删掉某个点以及所有接到它的边后，图的连通块数上升，这个点叫割点。同一张图可以没有桥，却有割点。

## 只能绕回自己，还不够

从 1 做 DFS，按先左后右的顺序走。给每个点记下第一次见到它的时刻 $tin$。对树上一个孩子 $v$，用 $low[v]$ 表示从它往下走若干条树边，再至多走一条非树边，能到达的最早时刻。沿树返回时，孩子把这个最小值交给父亲。

在右边从 2 走进 4，再经 5 回到 2。此时 $low[4]=tin[2]$。如果只删去 2 到 4 的那条路，绕经 5 还能回到 2。可连 2 本身一起删掉，这条绕路就没有出口了。判桥时用的严格大于，在这里要带上等号。

设 $u$ 不是搜索树的根。删掉它以后，父亲那一侧仍然存在。每个孩子的子树若要接回去，必须能绕到 $u$ 的某个严格祖先。没有边能跨到另一个孩子的子树，否则 DFS 在搜完第一支之前就会沿它发现第二支。

因此只要有一个孩子满足 $low[v]\ge tin[u]$，$u$ 就是割点。反过来，若所有孩子都能绕到更早的祖先，它们就都能与父亲那一侧连起来，删除 $u$ 不会把这块拆开。

## 根有几个 DFS 孩子

根没有父亲。删根以后，每个 DFS 孩子的子树各成一块，孩子至少有两个才会使块数增加。例子中 1 同时连着 2、3，可是沿 2 已经搜到了 3，根 1 只有一个孩子。孤点作为根连一个孩子都没有，删去它还会让连通块总数减少。

第一行输入 `n m`，随后每行给出一条无向边。$1\le n\le 2\times10^5$，$0\le m\le5\times10^5$。点从 1 编号，允许平行边和自环。输出割点数，随后在同一行升序输出割点编号。下例额外放了孤立点 6 和一条平行边，输出 `1 2`。

```text
6 7
1 2
2 3
3 1
2 4
2 4
4 5
5 2
```

```cpp
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, int>>> g(n + 1);
    for (int id = 1; id <= m; ++id) {
        int u, v;
        cin >> u >> v;
        g[u].push_back({v, id});
        g[v].push_back({u, id});
    }
    vector<int> tin(n + 1), low(n + 1), parent(n + 1), via(n + 1);
    vector<int> child(n + 1), pos(n + 1), path;
    vector<char> cut(n + 1);
    int time = 0;
    for (int root = 1; root <= n; ++root) {
        if (tin[root]) continue;
        tin[root] = low[root] = ++time;
        path.push_back(root);
        while (!path.empty()) {
            int u = path.back();
            if (pos[u] == int(g[u].size())) {
                path.pop_back();
                int p = parent[u];
                if (!p) {
                    cut[u] = child[u] >= 2;
                } else {
                    if (p != root && low[u] >= tin[p]) cut[p] = true;
                    low[p] = min(low[p], low[u]);
                }
                continue;
            }
            auto [v, id] = g[u][pos[u]++];
            if (id == via[u]) continue;
            if (tin[v]) low[u] = min(low[u], tin[v]);
            else {
                ++child[u];
                parent[v] = u;
                via[v] = id;
                tin[v] = low[v] = ++time;
                path.push_back(v);
            }
        }
    }
    cout << count(cut.begin(), cut.end(), 1);
    for (int u = 1; u <= n; ++u)
        if (cut[u]) cout << ' ' << u;
    cout << '\n';
}
```

`via` 记来时的边号，只跳过同一条边的反向记录。每个连通块单独选根。栈中保留还没搜完的点和各自读到的邻居位置，点各进栈一次，边各看两次，时间和空间都是 $O(n+m)$。

若只有两条边 `1 2` 和 `1 3`，输出是什么？这次 1 的两个邻居确实分别成了两个孩子，输出 `1 1`。再加一条 `2 3` 就变成 `0`。

根和非根的两种判定可对照 OI Wiki [割点和桥](https://oi-wiki.org/graph/cut/)。
