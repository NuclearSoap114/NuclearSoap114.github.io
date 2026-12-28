---
public: true
title: "虚树与关键点"
series: "算法路线 · 树上算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/virtual-tree"
order: 571
---

九个村庄连成一棵树。今天要让 4、5、8 三个村庄互通，沿现成的路接网线，每条路只铺一次，至少要铺几条？明天换一批村庄还要再问。

```text
         1
       /   \
      2     7
     / \   / \
    3   6 8   9
   / \
  4   5
```

先连 4 和 8，要经过 3、2、1、7，共用 5 条路。再接入 5，只要补上 5 到 3 的一条。若分别计算 4 到 8、5 到 8 的距离再相加，从 3 到 8 的公共部分就被算了两次。

## 只在岔路口停一下

树上两点之间只有一条简单路径，连接这批指定点的方案必须包含每一对之间的路径。把这些路径合起来已经连通，里面的每条边都不能再省。

例子中，2 和 7 虽然都得经过，但沿选中的路走到它们时没有分叉。可以把 1 到 3 的两条边压成一条长 2 的边，1 到 8 也一样。把指定点和需要分叉的祖先留下，按原来的祖先关系接到最近的保留祖先，就得到一棵虚树。

```text
1 ──2步── 3 ──1步── 4
│         └──1步── 5
└──2步── 8
```

## 排好顺序只找相邻点的祖先

若指定点有 $k$ 个，两两求最近公共祖先要查近 $k^2/2$ 次。给原树做一次 DFS，把点第一次被访问的次序记为 $tin$。一棵子树内的点总是连续出现，因为递归返回前不会离开这棵子树。

按这个次序排列指定点。例子里是 4、5、8。只求相邻两对的最近公共祖先，就能找到 3 和 1。

看一个没被指定、却得保留的分叉点 $u$。从它往下走，至少有两个分支通向指定点。按 DFS 序排好以后，每个这样的分支各占连续一段。取相邻两段，一段的末尾和下一段的开头分属两支，最近公共祖先恰好就是 $u$。已经被指定的祖先本来就在名单里。

补入这些祖先再排序去重。原有 $k$ 个不同指定点，最多补入 $k-1$ 个点。没有规定必须连到原树的根，所以当指定点都在 3 的子树时，别额外把 1 加进去。

## 用栈找最近的保留祖先

记 $out[u]$ 为搜完 $u$ 时已进入过的点数，`tin` 从 0 数。若 $tin[v]$ 落在 $[tin[u],out[u])$ 内，$u$ 就是 $v$ 的祖先或它自己。

按 DFS 序扫所有保留点。栈顶若已不是当前点的祖先就弹掉，后面的点也不会再走进那棵子树。最后留下的栈顶就是最近的保留祖先。连接它们的边长恰好是深度差。所有分叉点都已保留，压缩后的不同边不会共用原树的边，所以把这些长度加起来就够了。

输入 `n q`，随后 $n-1$ 行是树边，编号从 1 开始。每次询问给 `k` 和 $k$ 个点，允许重复，输出所需的最少边数。$1\le n,q\le 2\times10^5$，每问至少给一个点，所有询问的 $k$ 之和不超过 $2\times10^5$。

```text
9 4
1 2
2 3
3 4
3 5
2 6
1 7
7 8
7 9
3 4 5 8
3 4 4 5
1 8
3 6 3 5
```

输出为

```text
6
2
0
3
```

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<vector<int>> g(n + 1);
    for (int i = 1; i < n; ++i) {
        int u, v;
        cin >> u >> v;
        g[u].push_back(v);
        g[v].push_back(u);
    }
    int levels = 1;
    while ((1LL << levels) <= n) ++levels;
    vector<vector<int>> up(levels, vector<int>(n + 1));
    vector<int> tin(n + 1), out(n + 1), depth(n + 1), pos(n + 1);
    vector<int> path{1};
    up[0][1] = 1;
    int timer = 0;
    tin[1] = timer++;
    while (!path.empty()) {
        int u = path.back();
        if (pos[u] == int(g[u].size())) {
            out[u] = timer;
            path.pop_back();
            continue;
        }
        int v = g[u][pos[u]++];
        if (v == up[0][u]) continue;
        tin[v] = timer++;
        depth[v] = depth[u] + 1;
        up[0][v] = u;
        path.push_back(v);
    }
    for (int j = 1; j < levels; ++j)
        for (int v = 1; v <= n; ++v)
            up[j][v] = up[j - 1][up[j - 1][v]];

    auto ancestor = [&](int u, int v) {
        return tin[u] <= tin[v] && tin[v] < out[u];
    };
    auto lca = [&](int u, int v) {
        if (ancestor(u, v)) return u;
        for (int j = levels - 1; j >= 0; --j)
            if (!ancestor(up[j][u], v)) u = up[j][u];
        return up[0][u];
    };
    auto normalize = [&](vector<int>& a) {
        sort(a.begin(), a.end(), [&](int u, int v) { return tin[u] < tin[v]; });
        a.erase(unique(a.begin(), a.end()), a.end());
    };
    while (q--) {
        int k;
        cin >> k;
        vector<int> nodes(k);
        for (int& u : nodes) cin >> u;
        normalize(nodes);
        int distinct = int(nodes.size());
        for (int i = 1; i < distinct; ++i) {
            int parent = lca(nodes[i - 1], nodes[i]);
            nodes.push_back(parent);
        }
        normalize(nodes);
        vector<int> stack;
        int length = 0;
        for (int v : nodes) {
            while (!stack.empty() && !ancestor(stack.back(), v))
                stack.pop_back();
            if (!stack.empty()) length += depth[v] - depth[stack.back()];
            stack.push_back(v);
        }
        cout << length << '\n';
    }
}
```

若 $u$ 本来就是 $v$ 的祖先，最近公共祖先直接取 $u$。否则用倍增把 $u$ 抬到刚好还不是 $v$ 祖先的位置，再走一步就是最近公共祖先。预处理时间和空间都是 $O(n\log(n+1))$。每问排序两次、做至多 $k-1$ 次倍增查询，每个保留点进出栈至多一次，时间 $O(k\log(k+1)+k\log(n+1))$，额外空间 $O(k)$。

把第一问改成只连 4 和 5，需要保留哪些点？只留 3、4、5，两条边就够。若强行从 1 往下连，还会多算 1 到 3 的两步。

相邻点补祖先和用栈接边的方法见 OI Wiki [虚树](https://oi-wiki.org/graph/virtual-tree/)。
