---
public: true
title: "2-SAT 与蕴含图"
series: "算法路线 · 图论进阶"
subject: "算法与竞赛"
section: "算法"
slug: "course/two-sat"
order: 566
---

两盏灯 A、B，各自可以开或关。值班表上留了三条要求，每一行里至少一句要成立。

```text
A 开，或 B 开
A 关，或 B 开
B 关，或 A 关
```

假设 B 关，第一行就逼着 A 开，第二行又逼着 A 关。于是 B 必须开。再读第三行，A 只能关。两盏灯还可以枚举四种开法，十万盏灯时怎么把这些推论串起来？

## 一行要求给出两条有向边

把“开”记为真，“关”记为假。每行是两个条件的“或”，要求所有行同时成立，这类问题叫 2-SAT。每盏灯拆成两个点，分别表示 $A$ 和 $\neg A$ 这样的相反命题。每一行写成 $a\lor b$，其中 $a,b$ 都可以是原命题或它的否定。

只要 $a$ 不成立，$b$ 就得成立。反过来，$b$ 不成立时也必须有 $a$。于是加两条边

$$
\neg a\to b,\qquad \neg b\to a.
$$

沿一条边，起点为真就要求终点也为真。两句话都假时一定违反边的要求。至少一句真时，两条边都满足。每一行都能这样换成两个推论。由这些推论连出的图叫蕴含图。

若某个点和它的否定互相可达，它们就在同一强连通分量里。无论选哪一个为真，沿路都能推出另一个也真，必然无解。反过来，没遇到这样的冲突就一定能选出来吗？

## 把拓扑序靠后的那个选为真

把强连通分量缩成点，按拓扑序从前往后编号，记命题 $a$ 的编号为 $r(a)$。每对相反命题的编号都不相同时，就让较大的那个为真。这样每盏灯恰好选了一种状态。

还要检查所有推论能否同时满足。假设有一条边 $a\to b$，恰好 $a$ 真而 $b$ 假。这样一来，

$$
r(\neg a)\lt r(a)\le r(b)\lt r(\neg b).
$$

但建边时还同时加了 $\neg b\to\neg a$，这又要求 $r(\neg b)\le r(\neg a)$，矛盾。没有一条边能被违反，所以这份开关方案真的可用。

## 先确认分量编号朝哪个方向

下面先沿原图做 DFS，倒着读退出顺序，在反图里依次划分强连通分量。剩余图中没有入边的分量先取到编号，跨组边由小号指向大号。若改用按出栈次序编号的 Tarjan，需要重新确认比较方向。

输入 `n m`，随后 $m$ 行每行两个非零整数。正数 $i$ 表示第 $i$ 盏灯开，负数 $-i$ 表示它关，编号从 1 到 $n$。$1\le n\le 10^5$，$0\le m\le 2\times10^5$。无解输出 `NO`，有解按编号输出任意一组 0 和 1，1 表示开。

```text
2 3
1 2
-1 2
-2 -1
```

这三行只允许一种开法，输出 `0 1`。

```cpp
#include <cstdlib>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    int N = 2 * n;
    vector<vector<int>> g(N), rev(N);
    auto id = [](int a) { return 2 * (abs(a) - 1) + (a < 0); };
    auto imply = [&](int u, int v) {
        g[u].push_back(v);
        rev[v].push_back(u);
    };
    while (m--) {
        int x, y;
        cin >> x >> y;
        int a = id(x), b = id(y);
        imply(a ^ 1, b);
        imply(b ^ 1, a);
    }

    vector<int> pos(N), order, path;
    vector<char> seen(N);
    for (int s = 0; s < N; ++s) {
        if (seen[s]) continue;
        seen[s] = true;
        path.push_back(s);
        while (!path.empty()) {
            int u = path.back();
            if (pos[u] == int(g[u].size())) {
                order.push_back(u);
                path.pop_back();
            } else {
                int v = g[u][pos[u]++];
                if (seen[v]) continue;
                seen[v] = true;
                path.push_back(v);
            }
        }
    }
    vector<int> group(N, -1);
    int count = 0;
    for (auto it = order.rbegin(); it != order.rend(); ++it) {
        int s = *it;
        if (group[s] != -1) continue;
        group[s] = count;
        path.push_back(s);
        while (!path.empty()) {
            int u = path.back();
            path.pop_back();
            for (int v : rev[u]) {
                if (group[v] != -1) continue;
                group[v] = count;
                path.push_back(v);
            }
        }
        ++count;
    }

    for (int i = 0; i < N; i += 2) {
        if (group[i] == group[i + 1]) {
            cout << "NO\n";
            return 0;
        }
    }
    for (int i = 0; i < N; i += 2)
        cout << (group[i] > group[i + 1]) << (i + 2 == N ? '\n' : ' ');
}
```

每对相反命题占相邻的偶数号和奇数号，所以 `^ 1` 就能找到对方。两遍搜索一共处理 $2n$ 个点和每个方向各 $2m$ 条边，时间和空间都是 $O(n+m)$。

若只有一盏灯，怎样用一行强制开灯？填 `1 1` 即可。再加一行 `-1 -1`，两个相反命题互相可达，程序就会输出 `NO`。

关于子句建图与解的构造，见 OI Wiki [2-SAT](https://oi-wiki.org/graph/2-sat/)。
