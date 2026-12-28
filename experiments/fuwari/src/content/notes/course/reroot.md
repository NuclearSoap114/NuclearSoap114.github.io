---
public: true
title: "换根 DP"
series: "算法路线 · 树上算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/reroot"
order: 485
---

村子 2 和 1、3、4 各有一条路，路长都是 1。四个村子依次住着 1、0、2、1 人。每个人都要从家走到同一个集合点。把集合点从 2 搬到 3，大家加起来要多走几步？

3 号村的两个人各少走一步，1 和 4 号村的人各多走一步。两边刚好抵消，集合点放在 2 或 3，总路程都是 4。若只按村子的个数算，明明一边三个村、一边一个村，怎么会抵消？

## 把要跨的那条路剪开

每个村子都要当一回集合点。要是每换一次就把树走一遍，总共得花 $O(n^2)$ 时间。刚才从 2 搬到 3，不必重算 1 和 4 到新地点的距离。用原集合点这边的人数减去新集合点那边的人数，就知道总路程增加了多少步。

先以 1 为根，记 $s[v]$ 为 $v$ 的子树里总共有多少人，$W$ 为全树人数。沿父亲 $u$ 到孩子 $v$ 的边剪开树。树上任意两点之间只有一条简单路径，$v$ 这边的人原来去 $u$ 都要经过 $v$，改到 $v$ 就少走一步。另一边的人恰好多走一步。

记集合点放在 $u$ 的总路程为 $F[u]$。沿一条边换根的变化量就是

$$
F[v]=F[u]-s[v]+(W-s[v])=F[u]+W-2s[v].
$$

算完一个新集合点后，原先统计的 $s$ 还能用吗？这里始终沿最初的父子方向，从 1 向外算。每次跨边用到的都是剪开这条边后孩子一侧的人数，跟上一步把集合点放在哪儿无关。

## 第一份总路程也按边算

所有人先到 1 集合，边 $(u,v)$ 被走过的次数刚好是 $s[v]$。把每个非根点的 $s[v]$ 加起来，就得到了 $F[1]$。样例里 $s[3]=2$，$s[4]=1$，$s[2]=3$，所以 $F[1]=6$。再算 $F[2]=6+4-2\times3=4$，接下来就能分别去 3 和 4。

输入点数 $1\le n\le 2\times10^5$，第二行给各点人数，每个都是 0 到 $10^5$ 的整数。再读 $n-1$ 行无向边的两个端点，保证是编号从 1 到 $n$ 的树。按编号顺序输出 $n$ 个总路程。

```text
4
1 0 2 1
1 2
2 3
2 4
```

输出为

```text
6 4 4 6
```

```cpp
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> s(n+1), f(n+1);
    for (int i = 1; i <= n; ++i) cin >> s[i];
    vector<vector<int>> edges(n+1);
    for (int i = 1; i < n; ++i) {
        int u, v;
        cin >> u >> v;
        edges[u].push_back(v);
        edges[v].push_back(u);
    }
    vector<int> parent(n+1), order{1};
    for (int i = 0; i < n; ++i) {
        int u = order[i];
        for (int v : edges[u]) {
            if (v == parent[u]) continue;
            parent[v] = u;
            order.push_back(v);
        }
    }
    for (int i = n-1; i >= 1; --i) {
        int v = order[i];
        f[1] += s[v];
        s[parent[v]] += s[v];
    }
    for (int i = 1; i < n; ++i) {
        int v = order[i];
        f[v] = f[parent[v]] + s[1] - 2*s[v];
    }
    for (int i = 1; i <= n; ++i)
        cout << f[i] << (i == n ? '\n' : ' ');
}
```

`order` 里父亲在孩子前面。倒着扫时才能等齐子树人数，正着扫时又恰好先知道父亲的答案。每趟只看一遍点或边，时间和空间都是 $O(n)$。总路程小于 $4\times10^{15}$，人数总和也有可能超过 32 位，两者都用 `long long`。

若村子排成 $1\to2\to3$ 的一条直路，只有 3 号村住着 5 个人，三个答案分别是 10、5、0。把子树人数误写成子树点数，光从 1 搬到 2 就会算错。

从固定根的递推转到所有根的做法见 OI Wiki [树形 DP](https://oi-wiki.org/dp/tree/)中的换根部分。
