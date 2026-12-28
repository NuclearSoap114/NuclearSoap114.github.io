---
public: true
title: "倍增求最近公共祖先"
series: "算法路线 · 树上算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/lca"
order: 450
---

从 6 和 8 各自沿树枝往根 1 走，两条路最先在哪个点会合？把图横过来画，往左走一步就是回到父亲。

```text
1 ─ 2 ─ 3 ─ 4 ─ 5 ─ 6
│   └─ 7 ─ 8
└─ 9
```

从 6 往上走会经过 5、4、3、2、1。从 8 往上走会经过 7、2、1。公共祖先里最深的是 2，叫最近公共祖先，常写成 LCA。这里把点本身也算作自己的祖先，所以 3 和 6 的答案就是 3。

## 把一长串父亲折成几次跳跃

两点深浅不同，先让深的点单独往上走，直到和浅的点在同一层。刚走过的那些更深的点不可能是浅点的祖先。接下来两点同步往上挪，第一次相遇时就是答案。

若树是一条长链，查一次就可能要走 $n-1$ 步。反复有人问同一棵树，许多父子关系得一遍遍重走。可以预先记下每个点往上 1、2、4、8 步分别到哪里。要走 13 步，就跳 $8+4+1$。

记 $up[j][u]$ 为从 $u$ 往上 $2^j$ 步的点。走 8 步等于先走 4 步，再从落点走 4 步，因此

$$
up[j][u]=up[j-1][up[j-1][u]].
$$

第 0 行存父亲。把根的父亲设为根，跳过头时两个点就都停在根上。

## 落点相同时反倒别跳

从根到一个点的边数叫作深度。回到 6 和 8，它们的深度分别为 5 和 3，先让 6 上跳两步到 4。现在比较 4 和 8。

| 试跳步数 | 从 4 出发 | 从 8 出发 | 这次怎么走 |
| ---: | ---: | ---: | --- |
| 8 | 1 | 1 | 都停在根上，留在原处 |
| 4 | 1 | 1 | 可能跳过了，留在原处 |
| 2 | 2 | 2 | 仍留在原处 |
| 1 | 3 | 7 | 两点一起跳 |

两点只要碰头，再往上就永远相同。若跳完还不同，说明连第一次相遇的位置都没走到，可以放心跳。落点相同却有两种可能，刚好碰头或已经越过，不能直接把落点当答案。

设同深的两个不同点还差 $h$ 步碰头。能安全跳的总步数恰好是 $h-1$。从大到小试每个二进制位，放得下就跳，等于把 $h-1$ 拆成若干个不同的 2 的幂。最后两点各差一步，返回任一方的父亲就行。若刚对齐就已经相同，必须立刻返回。

## 一次建表，多次查

第一行输入 `n q`，随后 $n-1$ 行是树的无向边，根固定为 1。再输入 $q$ 对点，每对输出一行答案。点从 1 到 $n$，$1\le n\le 2\times10^5$。

```text
9 4
1 2
2 3
3 4
4 5
5 6
2 7
7 8
1 9
6 8
3 6
8 9
4 4
```

输出为

```text
2
3
1
4
```

```cpp
#include <algorithm>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<vector<int>> g(n + 1);
    for (int i = 1; i < n; ++i) {
        int a, b;
        cin >> a >> b;
        g[a].push_back(b);
        g[b].push_back(a);
    }
    int levels = 1;
    while ((1LL << levels) <= n) ++levels;
    vector<vector<int>> up(levels, vector<int>(n + 1));
    vector<int> depth(n + 1);
    queue<int> pending;
    up[0][1] = 1;
    pending.push(1);
    while (!pending.empty()) {
        int u = pending.front();
        pending.pop();
        for (int v : g[u]) {
            if (v == up[0][u]) continue;
            depth[v] = depth[u] + 1;
            up[0][v] = u;
            pending.push(v);
        }
    }
    for (int j = 1; j < levels; ++j)
        for (int u = 1; u <= n; ++u)
            up[j][u] = up[j - 1][up[j - 1][u]];

    auto lca = [&](int a, int b) {
        if (depth[a] < depth[b]) swap(a, b);
        int gap = depth[a] - depth[b];
        for (int j = levels - 1; j >= 0; --j)
            if ((gap >> j) & 1) a = up[j][a];
        if (a == b) return a;
        for (int j = levels - 1; j >= 0; --j) {
            if (up[j][a] == up[j][b]) continue;
            a = up[j][a];
            b = up[j][b];
        }
        return up[0][a];
    };
    while (q--) {
        int a, b;
        cin >> a >> b;
        cout << lca(a, b) << '\n';
    }
}
```

输入保证是树，从每个点往外只用跳过父亲。预处理时间、空间都是 $O(n\log(n+1))$，每次查询扫两遍表的行号，时间 $O(\log(n+1))$。

能用同一张表算出 6 到 8 经过几条边吗？从两端各走到 2，分别走了 $5-1$ 和 $3-1$ 步，共 6 条边。一般地，把两个点的深度相加，再减去两倍的最近公共祖先深度即可。

其他求法和倍增的比较见 OI Wiki [最近公共祖先](https://oi-wiki.org/graph/lca/)。
