---
public: true
title: "双向 BFS"
series: "算法路线 · 搜索与分治"
subject: "算法与竞赛"
section: "算法"
slug: "course/bidir"
order: 466
---

从 1 号站去 7 号站，所有线路都能双向走，每过一站算一步。图里只有两条路。

```text
1 — 2 — 3 — 4 — 7
1 — 5 — 6 — 7
```

从两头各跑一次 BFS，轮流从各自队列里取一个点。只要碰到另一边见过的点就停，能找到只用三步的那条路线吗？

## 两边各走一个点，可能停早了

让 1 先发现 2 再发现 5，让 7 先发现 4 再发现 6。两边的队列从左到右排列，左端是队首。

| 刚处理的点 | 从 1 出发的队列 | 从 7 出发的队列 |
| --- | --- | --- |
| 1 | 2，5 | 7 |
| 7 | 2，5 | 4，6 |
| 2 | 5，3 | 4，6 |
| 4 | 5，3 | 6，3 |

两边在 3 碰头了，合起来 4 步。可距离各自起点只有一步的 5 和 6 都还没处理，连着它们的那条边谁也没看过。

把表里的第三步改成处理从 1 出发的整层。处理完 2 继续处理 5，就会发现 6。另一边已经知道从 6 到 7 只用一步，合起来正好 3 步。

## 哪一层走完才能下结论

某轮开始时，起点一侧已发现的恰好是距离起点不超过 $a$ 的所有点，终点一侧已发现的恰好是距离终点不超过 $b$ 的所有点。两边还没有公共点。最初各自只看到了出发站，$a=b=0$。

若有一条长度至多 $a+b$ 的路，从起点沿它走 $a$ 步，路不够长就走到终点。停下来的点离终点至多 $b$ 步，本该两边都见过。既然没有，最短路至少长 $a+b+1$。

现在选起点这边，把距离恰为 $a$ 的一层全部展开。若新发现某个对面见过的点，就拼出一条至多长 $a+1+b$ 的路，正好碰到刚才的下界。换终点这边展开也一样。若没有相遇，展开过的那一侧恰好多发现了完整的一层，下一轮还能继续用这个下界。代码每次挑点数较少的一层，整层处理完再决定下一步搜哪边。

## 用两张表记录距离

第一行输入站数 $n$、边数 $m$、起点 $s$、终点 $t$，点编号为 1 到 $n$。$1\le n\le2\times10^5$，$0\le m\le3\times10^5$。随后 $m$ 行是双向边。输出最少步数，无路输出 `-1`。下面这组输入应当输出 `3`。

```text
7 7 1 7
1 2
2 3
3 4
4 7
1 5
5 6
6 7
```

```cpp
#include <iostream>
#include <vector>

using List = std::vector<int>;
std::vector<List> adj;

int expand(List& layer, List& here, const List& there) {
    List next;
    int best = -1;
    for (int u : layer) {
        for (int v : adj[u]) {
            if (here[v] != -1) continue;
            here[v] = here[u] + 1;
            next.push_back(v);
            if (there[v] != -1) {
                int length = here[v] + there[v];
                if (best == -1 || length < best) best = length;
            }
        }
    }
    layer.swap(next);
    return best;
}

int main() {
    int n, m, s, t;
    std::cin >> n >> m >> s >> t;
    adj.resize(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        std::cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    List left{s}, right{t};
    List ds(n + 1, -1), dt(n + 1, -1);
    ds[s] = dt[t] = 0;
    int answer = (s == t ? 0 : -1);
    while (answer == -1 && !left.empty() && !right.empty()) {
        if (left.size() <= right.size()) answer = expand(left, ds, dt);
        else answer = expand(right, dt, ds);
    }
    std::cout << answer << '\n';
}
```

`layer` 只装这次要处理的点，新发现的点单放在 `next` 里。两端相同时直接得 0。若一边已经没有下一层，还没遇到对方，那么这一边的整个连通块都搜完了，连对方的起点也没找到。

每个点每个方向至多展开一次，算上建图，最坏时间和空间都是 $O(n+m)$。如果图是一条长链，从两头搜也得合起来走完整条链。好处主要出现在往外一层就多出许多分支的图里。

试把唯一的路改成单向边 `1 → 2`，起点在 1，终点在 2。若从 2 开始反查，应该沿哪条边走？得沿反图里的 `2 → 1`，这样量出的才是原图里到终点的距离。

两端同时搜索的思路可读 [OI Wiki 的《双向搜索》](https://oi-wiki.org/search/bidirectional/)，每一端的分层顺序见 [BFS（图论）](https://oi-wiki.org/graph/bfs/)。
