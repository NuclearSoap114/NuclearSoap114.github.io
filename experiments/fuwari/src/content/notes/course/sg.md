---
public: true
title: "有向无环图上的 SG 函数"
series: "算法路线 · 组合与博弈"
subject: "算法与竞赛"
section: "算法"
slug: "course/sg"
order: 529
---

有一张有向图，2 能走到 1，3 能走到 1 或 2，1 无路可走。两人轮流选一枚棋子沿一条边走一步。棋子能重叠，互相不挡路，无子可动的人输。

只放一枚棋子，放在 2 或 3 都是先手赢，直接走到 1 即可。若在 2 放两枚，先手走一枚，后手就把另一枚也走到 1，先手输了。改成 2 和 3 各放一枚呢？先手可以把 3 走到 2，给对手留下刚才的必败局面。

同样是两个单独能赢的位置，合在一起却有两种结局。只记每个点的胜负，丢掉了 3 可以走到 2 这个额外选择。

## 后继里缺的最小数字

想借用 Nim 的结论，一堆 $k$ 颗石子下一步能变成 $0,1,\ldots,k-1$，唯独不能保持 $k$。对于一个图上的位置 $u$，也可以问它能一步走到哪些数。给它记一个值

$$
g(u)=\operatorname{mex}\{g(v)\mid u\to v\}.
$$

$\operatorname{mex}$ 取集合里没出现的最小非负整数。这样算出的 $g$ 就是 SG 函数。终点没有后继，值为 0。点 2 只能走到终点，后继的 SG 值只有 0，所以它自己的值是 1。点 3 的后继取值为 0、1，缺的最小数是 2。再加一个点 4，能走到 2 和 3，后继的值有 1、2，偏偏少了 0，所以 $g(4)=0$。单放一枚棋子在这里，有路走也会输。

## 有时会走到更大的数，为什么也能异或

设所有棋子位置的 SG 值异或起来为 $S$。每走一步，恰好有一枚棋子的值从 $x$ 变成 $y$。根据最小缺失数的定义，$y$ 不会等于 $x$，因此 $S=0$ 时任何一步都会把异或和改成非零。

若 $S\ne0$，照 Nim 的做法，找一枚在 $S$ 的最高非零位上也有 1 的棋子。目标值 $x\oplus S$ 严格小于 $x$。而小于 $x$ 的每个非负数都在后继集合中，所以真有一条边可以把它送到目标值，恢复异或和 0。

这就够了。走到更大值的选项不会破坏以上两点。图又保证无环，棋子沿拓扑序只往前走，游戏必定结束。所有棋子都不能动时异或和为 0，因而异或和为 0 的局面正好是必败局面。

## 从没有出边的点往回算

第一行读点数 $n$、边数 $m$、棋子数 $k$，分别满足 $1\le n,k\le2\times10^5$、$0\le m\le3\times10^5$。接着 $m$ 行给有向边 $u,v$，保证无环。最后一行给 $k$ 枚棋子的初始点，编号从 1 到 $n$。先手能赢输出 `WIN`，否则输出 `LOSE`。

```text
4 5 2
2 1
3 1
3 2
4 2
4 3
2 3
```

点 2 和 3 的值分别是 1 和 2，异或为 3，输出为

```text
WIN
```

```cpp
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, k;
    cin >> n >> m >> k;
    vector<vector<int>> out(n+1), prev(n+1);
    vector<int> left(n+1), sg(n+1);
    while (m--) {
        int u, v;
        cin >> u >> v;
        out[u].push_back(v);
        prev[v].push_back(u);
        ++left[u];
    }
    queue<int> ready;
    for (int i = 1; i <= n; ++i)
        if (left[i] == 0) ready.push(i);
    while (!ready.empty()) {
        int u = ready.front();
        ready.pop();
        int d = int(out[u].size());
        vector<char> used(d+1, false);
        for (int v : out[u])
            if (sg[v] <= d) used[sg[v]] = true;
        while (used[sg[u]]) ++sg[u];
        for (int p : prev[u])
            if (--left[p] == 0) ready.push(p);
    }
    int s = 0;
    while (k--) {
        int u;
        cin >> u;
        s ^= sg[u];
    }
    cout << (s ? "WIN\n" : "LOSE\n");
}
```

一个点有 $d$ 条出边，最多见到 $d$ 种不同的值，在 $0$ 到 $d$ 中一定有空位。因此只开 $d+1$ 格，跳过大于 $d$ 的值。所有点的出度之和为 $m$，算上读棋子，总时间 $O(n+m+k)$，空间 $O(n+m)$。

只留 $2\to1$ 这一条边。两枚棋子都在 2 时应输出 `LOSE`，去掉一枚就变成 `WIN`。若把同一位置的棋子去重，第一问便会算错。

关于最小缺失数和多个独立游戏的合并，可看 OI Wiki 的[公平组合游戏](https://oi-wiki.org/math/game-theory/impartial-game/)。
