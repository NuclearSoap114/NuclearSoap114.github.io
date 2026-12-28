---
public: true
title: "无向图的欧拉路"
series: "算法路线 · 图论进阶"
subject: "算法与竞赛"
section: "算法"
slug: "course/euler"
order: 449
---

1、2、3 围成一个三角形，另有一条从 1 接到 4 的路。四条路都能双向走。要求每条路恰好走一次，路口可以重复经过。从 1 出发，第一步偏偏选了去 4 的路，还能把这个选择用上吗？

走到 4 就得停。既然 4 只有这一条路，不妨先把 `1 4` 留作结尾。在 1 还有三条边围成的圈，沿着 `1 2 3 1` 绕回来，接上刚才的结尾，就得到 `1 2 3 1 4`。第一步试走的路，最后才走。

## 选起点时不能随便

每条边恰好经过一次的走法叫欧拉路。途中每进一个路口，就要从另一条边出去，进出消耗的路头总是成对的。起终点不同，就各留一个路头配不成对。起终点相同，连这里也能配上。因此无向图的奇度点只能有两个或零个。

有两个奇度点就得从其中一个出发。若全是偶度，任选一个接着边的点。每走过一条边就把它划掉，直到没边可走。

刚到达起点以外的某个路口时，进入这里的次数比离开的次数多一，已经消耗了奇数个路头。若这里原本度数为偶数，此时就还剩奇数个路头，一定能再走一步。因此全偶时只能停回起点。有两个奇点时，每次回到起点也还剩奇数个路头，只能停在另一个奇点。走完这段以后，剩下的度数全是偶数。

只要还有边没走，且所有接着边的点连成一片，刚走过的路上就一定有点还接着剩余的边。从这个点再出发，只能绕一圈回到这里。把这一圈插在原路的这个位置，仍是连续的路线。每次插入都会消耗新边，最后就能走完全部。

## 从结尾开始写

Hierholzer 算法用栈省去往路线中间插入的麻烦。栈顶有边就走，把到达的点压栈。没有边时才弹出，把这个点记到答案末尾。此时再回到的栈顶如果还有边，就会先绕完它剩下的圈，再把它弹出。最后倒转记录，圈就接在了该接的位置。

开头的图按下列顺序输入。第一行 `n m`，随后每行两个端点，点号从 1 到 $n$，允许重边和自环。输出任意一条欧拉路的点列，不存在时输出 `NO`。$n\ge 1$ 且无边时，约定输出单个点 1。

```text
4 4
1 4
1 2
2 3
3 1
```

选编号小的奇点出发，弹出的顺序是 `4 1 3 2 1`，所以输出 `1 2 3 1 4`。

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
    for (int id = 0; id < m; ++id) {
        int u, v;
        cin >> u >> v;
        g[u].push_back({v, id});
        g[v].push_back({u, id});
    }
    int start = 0;
    vector<int> odd;
    for (int u = 1; u <= n; ++u) {
        if (!g[u].empty() && !start) start = u;
        if (g[u].size() % 2) odd.push_back(u);
    }
    if (!odd.empty() && odd.size() != 2) {
        cout << "NO\n";
        return 0;
    }
    if (!odd.empty()) start = odd.front();
    if (!start) start = 1;

    vector<char> used(m);
    vector<int> pos(n + 1), path{start}, answer;
    while (!path.empty()) {
        int u = path.back();
        if (pos[u] == int(g[u].size())) {
            answer.push_back(u);
            path.pop_back();
            continue;
        }
        auto [v, id] = g[u][pos[u]++];
        if (used[id]) continue;
        used[id] = true;
        path.push_back(v);
    }
    if (int(answer.size()) != m + 1) {
        cout << "NO\n";
        return 0;
    }
    reverse(answer.begin(), answer.end());
    for (int i = 0; i <= m; ++i)
        cout << answer[i] << (i == m ? '\n' : ' ');
}
```

一条无向边在邻接表里出现两次，用同一个边号划去两个方向。每走一条新边就多压栈一次，连起点共应弹出 $m+1$ 个点。若不够，说明还有边在另一个连通块。每个邻接表只向后扫，时间和空间都是 $O(n+m)$。

把图改成两个没有公共点的三角形，会在哪一步失败？奇度点有零个，第一关通过。可栈只能弹出 4 个点，离 $6+1$ 个还差 3 个。若第二个三角形换成三个孤点，倒不影响第一个三角形的欧拉回路。

关于奇度点和回路拼接，见 OI Wiki [欧拉图](https://oi-wiki.org/graph/euler/)。
