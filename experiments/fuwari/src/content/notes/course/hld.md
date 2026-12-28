---
public: true
title: "树链剖分"
series: "算法路线 · 树上算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/hld"
order: 430
---

有棵树，1 的孩子是 2、3，2 的孩子是 4、5，3 的孩子是 6、7，4 还有一个孩子 8。每个点的初值等于编号。从 8 走到 7，把沿途所有点的值加起来，得到多少？

顺着路径 $8\to4\to2\to1\to3\to7$ 加起来是 25。如果往后还能给某个点加数，就得经常重算路径和。树长成一条链时倒好办，按顺序给点编号，用树状数组就能一段查完。有岔路时，能否多走几段，每段仍按区间求和？

## 经过岔口，哪边接着编号

从 1 开始往下，每个非叶子选子树最大的孩子作为重儿子，大小相同任选一个。通向重儿子的边叫重边，其他向下的边叫轻边。顺着重边一直走就得到一条重链。每条链从上往下连续编号，链与链之间的顺序暂时随意。

| 链顶 | 链上各点 | 数组位置 |
| --- | --- | --- |
| 1 | 1、2、4、8 | 1 到 4 |
| 3 | 3、6 | 5 到 6 |
| 5 | 5 | 7 |
| 7 | 7 | 8 |

这里 3 在两个一样大的孩子里选了 6。为何偏要选子树大的？假如 $v$ 是 $u$ 的轻儿子，$u$ 还得有另一个孩子，子树至少和 $v$ 一样大。把 $u$ 自己也算进去，有

$$
\mathrm{size}(u)\ge 1+2\mathrm{size}(v).
$$

从下往上每跨一次轻边，子树大小都翻倍有余，最多跨 $\log_2 n$ 次。要是随便选重儿子，就可能让一条很长的主路在每个岔口都被切断。

## 链顶更深的那端先走

8 深度更大，却不能直接把 8 往上跳过链顶 1，否则连根也越过去了。比较的是两个**链顶**的深度。先收下链顶较深的一侧，从该端点一直算到它的链顶，再把端点移到链顶的父亲。

为什么整段都在路径上？设两点不同链，选中的链顶是 $t$。如果另一端也在 $t$ 的子树里，它一定在向下走时离开了这条链。它的链顶就会比 $t$ 更深，和选择矛盾。所以这条路径必须经过 $t$ 再走向它的父亲。两个链顶一样深时，两边任选。

样例先收 7，跳到 3。再收 3，跳到 1。这时 8 和 1 同链，只需查询位置 1 到 4。三段的和分别是 7、3、15。每算完一段，都要跳到链顶的父亲。比如从 7 跳到 3，数组下标从 8 变成 5，直接减一就走错了。最后同链的那一段把两端都算进去，公共祖先只算一次。

## 不靠递归给链编号

第一行输入 $n,q$，都在 $1$ 到 $2\times10^5$ 之间。接下来是 $n$ 个点权、$n-1$ 条无向边，保证构成一棵树，编号从 1 到 $n$。每条边占一行。最后 $q$ 行，`A u d` 给点 $u$ 加 $d$，`Q u v` 输出两点间含端点的路径和。初值和增量的绝对值不超过 $10^9$。

```text
8 4
1 2 3 4 5 6 7 8
1 2
1 3
2 4
2 5
3 6
3 7
4 8
Q 8 7
A 1 -3
Q 5 6
Q 4 4
```

点 1 改成了 $-2$，输出为

```text
25
14
4
```

程序先用 `order` 排出父亲在前的次序，倒过来算子树大小。接下来遇到根或轻儿子，就从这里向下编完一整条链。约定 0 表示没有父亲或重儿子，它的子树大小也设为 0。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

struct Fenwick {
    vector<long long> bit;
    explicit Fenwick(int n) : bit(n+1) {}
    void add(int i, long long d) {
        for (; i < int(bit.size()); i += i & -i) bit[i] += d;
    }
    long long prefix(int i) const {
        long long s = 0;
        for (; i > 0; i -= i & -i) s += bit[i];
        return s;
    }
    long long range(int l, int r) const {
        return prefix(r) - prefix(l-1);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> weight(n+1);
    for (int i = 1; i <= n; ++i) cin >> weight[i];
    vector<vector<int>> g(n+1);
    for (int i = 1; i < n; ++i) {
        int u, v;
        cin >> u >> v;
        g[u].push_back(v);
        g[v].push_back(u);
    }
    vector<int> parent(n+1), depth(n+1), order{1};
    for (int i = 0; i < n; ++i) {
        int u = order[i];
        for (int v : g[u]) {
            if (v == parent[u]) continue;
            parent[v] = u;
            depth[v] = depth[u] + 1;
            order.push_back(v);
        }
    }
    vector<int> sz(n+1, 1), heavy(n+1);
    sz[0] = 0;
    for (int i = n-1; i > 0; --i) {
        int u = order[i], p = parent[u];
        sz[p] += sz[u];
        if (sz[u] >= sz[heavy[p]]) heavy[p] = u;
    }
    vector<int> top(n+1), pos(n+1);
    Fenwick ft(n);
    int timer = 0;
    for (int h : order) {
        if (h == heavy[parent[h]]) continue;
        for (int u = h; u != 0; u = heavy[u]) {
            top[u] = h;
            pos[u] = ++timer;
            ft.add(pos[u], weight[u]);
        }
    }
    while (q--) {
        char op;
        int u, v;
        cin >> op >> u >> v;
        if (op == 'A') {
            ft.add(pos[u], v);
            continue;
        }
        long long ans = 0;
        while (top[u] != top[v]) {
            if (depth[top[u]] < depth[top[v]]) swap(u, v);
            ans += ft.range(pos[top[u]], pos[u]);
            u = parent[top[u]];
        }
        if (pos[u] > pos[v]) swap(u, v);
        cout << ans + ft.range(pos[u], pos[v]) << '\n';
    }
}
```

剖分本身只扫过常数遍点和边，耗时 $O(n)$。逐点建立树状数组花 $O(n\log(n+1))$ 时间。修改一个点花 $O(\log(n+1))$，查一条路径至多分成 $O(\log(n+1))$ 段，合计 $O(\log^2(n+1))$ 时间，空间 $O(n)$。

按表里的编号，以 2 为根的子树占了位置 2、3、4、7。中间插进了另一条链，整棵子树就没法当作一个区间查。这套编号只保证重链连续。要让子树也连续，可以改用深度优先遍历，每次先走重儿子。

后一种编号和子树操作见 OI Wiki 的[树链剖分](https://oi-wiki.org/graph/hld/)。
