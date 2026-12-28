---
public: true
title: "有向无环图上的 DP"
series: "算法路线 · 图论基础"
subject: "算法与竞赛"
section: "算法"
slug: "course/dag-dp"
order: 482
---

从 1 号站出发，要到 6 号站。车票上写着这段路给的积分，可以是负数。走 $1\to2$ 得 7 分，绕到 $1\to4\to2$ 却能拿 $2+8=10$ 分。两条路最后都要从 2 到 6，扣 5 分。

若按编号从小到大处理各站，轮到 2 时，4 还没算过。先把 7 分送往下一站，6 只能得到 2 分。等 4 把更好的成绩送到 2，谁再通知 6？

## 等所有前一站都处理完

保证路线构成有向无环图。给每个站记下还没处理的入边数。只要它减到零，所有可能到达这里的最后一步就都看过了，可以放心拿这个站的结果去更新下一站。这个顺序就是拓扑序。

令 $f[v]$ 表示从 1 出发到 $v$ 能拿的最高分。沿一条从 $u$ 到 $v$、分值为 $w$ 的边，可以用 $f[u]+w$ 尝试提高 $f[v]$。不同路线到达同一站后，后面能选的边和新得的分都一样。也不用担心接下来撞上旧路线里的点，否则图中就出现了环。因此低分路线可以舍掉。

反过来看，任何到 $v$ 的非空路径都有最后一条边。既然它前面的部分至多拿到 $f[u]$，所有候选中的最大值也就覆盖了最优路径。以 $f[1]=0$ 起步，沿拓扑序推过去即可。

## 没去过的站可以入队吗

再给 5 到 6 加一条得 100 分的边，1 根本到不了 5。若所有站的初值都是 0，6 就会平白拿到这 100 分。这里用 `none` 标记不可达。5 仍然要进队、删去它指向 6 的入边，否则 6 会一直等下去。只有传分那一步需要跳过。

输入第一行是 $n,m$，$1\le n\le 2\times10^5$，$0\le m\le 3\times10^5$。接着每行给 $u,v,w$，表示一条从 $u$ 到 $v$ 的边，点编号从 1 到 $n$，$|w|\le10^9$。输出从 1 到 $n$ 的最高分，走不到就输出 `IMPOSSIBLE`。起终点相同时允许不走。

```text
6 6
1 2 7
1 4 2
4 2 8
2 6 -5
5 6 100
1 6 1
```

直达只能拿 1 分，走 4 和 2 得到

```text
5
```

```cpp
#include <algorithm>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int,int>>> g(n+1);
    vector<int> in(n+1);
    while (m--) {
        int u, v, w;
        cin >> u >> v >> w;
        g[u].emplace_back(v, w);
        ++in[v];
    }
    queue<int> ready;
    for (int i = 1; i <= n; ++i)
        if (in[i] == 0) ready.push(i);
    const long long none = -(1LL << 60);
    vector<long long> f(n+1, none);
    f[1] = 0;
    while (!ready.empty()) {
        int u = ready.front();
        ready.pop();
        for (auto [v, w] : g[u]) {
            if (f[u] != none) f[v] = max(f[v], f[u] + w);
            if (--in[v] == 0) ready.push(v);
        }
    }
    if (f[n] == none) cout << "IMPOSSIBLE\n";
    else cout << f[n] << '\n';
}
```

一条路径至多走 $n-1$ 条边，分数绝对值小于 $2\times10^{14}$，与不可达标记区分得开。每个点只进出队一次，每条边恰好处理一次，时间和空间都是 $O(n+m)$。

试试只有三站、两张车票的情况。1 到 3 扣 4 分，2 到 3 加 9 分。正确输出是 $-4$。去掉第一张票才会变成 `IMPOSSIBLE`，负分和无路可走是两种情况。

把转移关系画成有向无环图的更多例子见 OI Wiki 的 [DAG 上的 DP](https://oi-wiki.org/dp/dag/)。
