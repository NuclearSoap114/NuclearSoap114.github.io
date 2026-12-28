---
public: true
title: "树上差分"
series: "算法路线 · 树上算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/tree-diff"
order: 605
---

下面这棵树的点权起初全为 0。把 6 到 5 的路上每个点都加 3，两个端点也算。要是从 6 和 5 各送一个 $+3$ 一直往根走，哪里会出错？

```text
1
├─ 2
│  ├─ 4
│  │  └─ 6
│  └─ 5
└─ 3
   └─ 7
```

两个记号都经过 2 和 1。点 2 收到 6，多了 3。点 1 也收到 6，可它根本不在路径上。若把两个记号都截在到达 2 之前，点 2 又一次都拿不到。

## 一个负号留在会合处，另一个再往上挪一步

在点 2 放一个 $-3$，让它也往上走。这样点 2 只收到 3，点 1 还多出 3。再在 1 放一个 $-3$，这条路就改对了。

设路径两端为 $u,v$，最近公共祖先为 $a$，每个点要加 $w$。把四个记号写进数组 $d$。

$$
d[u]\mathrel{+}=w,\quad d[v]\mathrel{+}=w,\quad
d[a]\mathrel{-}=w,\quad d[\mathrm{parent}(a)]\mathrel{-}=w.
$$

从两个端点到 $a$ 之前，两条分支互不相交，各收到一次 $w$。在 $a$ 两正一负，正好剩一次。再往上两正两负互相抵消。其余点没有任何记号经过。即使 $u=v=a$，前三个记号都写在同一点，合计也只加一次。

这里把根的父亲记成虚点 0。若沿用有些求最近公共祖先的程序，把根的父亲设成根，跨过根的路径就会在根上多扣一次。

## 让所有记号一起上行

每条路逐点走一遍，长链上 $q$ 次操作要花 $O(nq)$ 时间。现在先把所有记号写完。排出一张父亲在孩子前面的名单，再倒着读，每读到一个点就把当前值加到父亲。轮到它时，孩子们都已交齐各自子树的总和，所以它手里正好是所有从它经过的记号。虚点收到多少都不用输出。

第一行 $n,q$，$1\le n\le10^5$，$0\le q\le10^5$。接着按编号给出点 2 到 $n$ 的父亲，构成以 1 为根的树。之后每行 `u v w`，端点合法，$|w|\le10^9$。全部操作结束后按编号输出各点的最终权值。

```text
7 3
1 1 2 2 4 3
6 5 3
7 4 2
2 2 -1
```

第二条路给 7、3、1、2、4 各加 2，最后一条只把 2 减去 1。

```text
2 4 2 5 3 3 2
```

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    int levels = 1;
    while ((1 << levels) <= n) ++levels;
    vector<vector<int>> up(levels, vector<int>(n + 1));
    vector<vector<int>> child(n + 1);
    for (int u = 2; u <= n; ++u) {
        cin >> up[0][u];
        child[up[0][u]].push_back(u);
    }
    vector<int> order{1}, depth(n + 1);
    for (int i = 0; i < n; ++i) {
        int u = order[i];
        for (int v : child[u]) {
            depth[v] = depth[u] + 1;
            order.push_back(v);
        }
    }
    for (int j = 1; j < levels; ++j)
        for (int u = 1; u <= n; ++u)
            up[j][u] = up[j - 1][up[j - 1][u]];

    auto lca = [&](int u, int v) {
        if (depth[u] < depth[v]) swap(u, v);
        int gap = depth[u] - depth[v];
        for (int j = 0; j < levels; ++j)
            if ((gap >> j) & 1) u = up[j][u];
        if (u == v) return u;
        for (int j = levels - 1; j >= 0; --j) {
            if (up[j][u] != up[j][v]) {
                u = up[j][u];
                v = up[j][v];
            }
        }
        return up[0][u];
    };

    vector<long long> d(n + 1);
    while (q--) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        int a = lca(u, v);
        d[u] += w;
        d[v] += w;
        d[a] -= w;
        d[up[0][a]] -= w;
    }
    for (int i = n - 1; i > 0; --i) {
        int u = order[i];
        d[up[0][u]] += d[u];
    }
    for (int u = 1; u <= n; ++u)
        cout << d[u] << (u == n ? '\n' : ' ');
}
```

倍增求最近公共祖先，连同最后一遍汇总，时间 $O((n+q)\log(n+1))$，空间 $O(n\log(n+1))$。所有记号绝对值之和至多 $4\times10^{14}$，用 `long long`。若中途就问点权，只看 $d$ 会漏掉还没送来的记号。

如果改成给路径上的边加 3，仍把边权存在较深的端点，第一条路该怎么标？在 6、5 各写 $+3$，在 2 写 $-6$。汇总后 2 得零，正好表示从 2 到 1 的边没走过。

两种扣法可对照 OI Wiki [前缀和 & 差分](https://oi-wiki.org/basic/prefix-sum/#树上差分)，跳祖先的细节见[最近公共祖先](https://oi-wiki.org/graph/lca/)。
