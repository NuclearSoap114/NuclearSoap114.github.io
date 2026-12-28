---
public: true
title: "二分答案求最小瓶颈路径"
series: "算法路线 · 图论基础"
subject: "算法与竞赛"
section: "算法"
slug: "course/kth-path"
order: 608
---

从营地 1 走到营地 3，直达的路上有一段 6 米高的岩壁。绕道营地 2，两段路各有一面 4 米高的岩壁。绳子每爬完一面就能收回再用。最短要带多长的绳子？

按攀爬的总高度算，直达是 6 米，绕道是 8 米。可绕道只要一根 4 米的绳子，直达却要 6 米。对一条定好的路，决定绳长的是沿途最高的那一面墙。要在所有走法里把这个最大值压到最低，这叫最小瓶颈路径。

## 绳长定下来，图上还剩什么

先借来一根长 $x$ 米的绳子。在无向图里只保留高度不超过 $x$ 的边，从起点做一次广度优先搜索。

- 若能走到终点，搜出来的路每一段都爬得过，$x$ 够用。
- 若存在一条能用这根绳子走通的路，它的每条边都会留下，搜索也一定能走到终点。

所以用搜索得到的“能到”恰好等价于“够长”。把绳子换得更长，旧路仍然在，只会多出可用的边。即使搜索每次找到的路线不同，判断结果也只会从不可行变成可行。

样例里最长的边是 6，先确认 6 可行。接着维护一个包含最小可行整数的闭区间。

| 当前范围 | 试用绳长 | 能走到吗 | 新范围 |
| --- | ---: | --- | --- |
| $[0,6]$ | 3 | 否 | $[4,6]$ |
| $[4,6]$ | 5 | 能 | $[4,5]$ |
| $[4,5]$ | 4 | 能 | $[4,4]$ |

试到 5 时要保留 5，因为还不知道它是不是最短的。试到 3 却可以连 3 一起丢掉，所有更短的都不够。

## 没有路时先退出

第一行输入点数 $n$、边数 $m$、起点 $s$ 和终点 $t$。$1\le n\le10^5$，$0\le m\le2\times10^5$，编号均在 1 到 $n$ 之间。随后每行 `u v w` 表示一条双向路，高度 $w$ 是 0 到 $10^9$ 的整数，允许重边。输出最小绳长，不连通输出 $-1$，起终点相同输出 0。

```text
3 3 1 3
1 3 6
1 2 4
2 3 4
```

输出为

```text
4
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
    int n, m, s, t;
    cin >> n >> m >> s >> t;
    vector<vector<pair<int, int>>> g(n + 1);
    int high = 0;
    while (m--) {
        int u, v, w;
        cin >> u >> v >> w;
        g[u].push_back({v, w});
        g[v].push_back({u, w});
        high = max(high, w);
    }
    auto reach = [&](int limit) {
        vector<char> seen(n + 1);
        queue<int> q;
        q.push(s);
        seen[s] = 1;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            if (u == t) return true;
            for (auto [v, w] : g[u]) {
                if (w > limit || seen[v]) continue;
                seen[v] = 1;
                q.push(v);
            }
        }
        return false;
    };

    if (!reach(high)) {
        cout << -1 << '\n';
        return 0;
    }
    int low = 0;
    while (low < high) {
        int mid = low + (high - low) / 2;
        if (reach(mid)) high = mid;
        else low = mid + 1;
    }
    cout << low << '\n';
}
```

若所有边都留下也走不通，直接二分会把最大的边权误当答案。每次试绳长还得重新清空访问标记，上一次能到的点这次未必能到。

设最大边权为 $W$，无边时取 0。一次搜索用 $O(n+m)$ 时间，加上最初的连通性检查，总时间 $O((n+m)\log(W+2))$，空间 $O(n+m)$。

把绕行时遇到的两面岩壁都改成 0 米，直达那面仍有 6 米高。走绕行路线就用不着绳子，最短绳长是 0。二分若从 1 开始，正好漏掉这个答案。

可对照 OI Wiki [二分](https://oi-wiki.org/basic/binary/#二分答案)里的最小可行值写法，以及 [BFS（图论）](https://oi-wiki.org/graph/bfs/)里的入队标记。
