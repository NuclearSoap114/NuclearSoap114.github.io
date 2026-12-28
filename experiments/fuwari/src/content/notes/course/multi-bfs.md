---
public: true
title: "多源 BFS"
series: "算法路线 · 搜索与分治"
subject: "算法与竞赛"
section: "算法"
slug: "course/multi-bfs"
order: 465
---

五个路口沿一条街排成 `1 2 3 4 5`，4 号路口还接着 6 号，7 号孤零零地在另一片街区。1 号和 5 号各有一家早餐店。每过一段路花一分钟。住在 6 号，去最近的店要走几分钟？

从 1 号出发，沿着 2、3、4 走到 6 要 4 分钟。从 5 号出发，经 4 就到，只用 2 分钟。若每家店单独跑一次 BFS，再给每个路口取最小值，上千家店都在同一片相连的街区时，同一条街就得反复走上千次。

## 让两家店都在第 0 分钟出发

先把 1 和 5 的距离都记作 0，一起放进队列，然后才开始取队首、访问邻居。想知道一个路口离最近的店有多远，只要看它最早在哪一分钟被走到。

| 时间 | 第一次到达的路口 | 从哪里来 |
| ---: | --- | --- |
| 0 | 1，5 | 原地 |
| 1 | 2，4 | 从 1 到 2，从 5 到 4 |
| 2 | 3，6 | 2 和 4 都能到 3，4 还能到 6 |

从两家店走到 3 号都要两分钟。先从 2 走过来，就已经能给出答案，另一条等长的路不用再排队。7 号一直没遇到，距离保留为 `-1`。

起初队列里只有各家店，距离都是 0。处理距离为 $d$ 的点时，新发现的邻居都排在队尾，距离记为 $d+1$。同一层剩下的点会先出队，所以先发现的距离不会比后面的大。若某个新点有更短的到店路线，把这条路倒过来走，倒数第二个路口就该在更早的一层，早就能发现它了。这里用到了每条街都能双向走。

## 等所有起点入队再动身

第一行输入路口数 $n$、道路数 $m$ 和店数 $k$。路口编号从 1 到 $n$，$1\le k\le n\le2\times10^5$，$0\le m\le3\times10^5$。第二行给 $k$ 个不同的店址，随后 $m$ 行各给一条双向道路的两个端点。按编号输出到最近店的分钟数，不可达输出 `-1`。下例的输出是 `0 1 2 1 0 2 -1`。

```text
7 5 2
1 5
1 2
2 3
3 4
4 5
4 6
```

```cpp
#include <iostream>
#include <queue>
#include <vector>

int main() {
    int n, m, k;
    std::cin >> n >> m >> k;
    std::vector<int> dist(n + 1, -1);
    std::queue<int> q;
    for (int i = 0; i < k; ++i) {
        int s;
        std::cin >> s;
        dist[s] = 0;
        q.push(s);
    }
    std::vector<std::vector<int>> roads(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        std::cin >> u >> v;
        roads[u].push_back(v);
        roads[v].push_back(u);
    }
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : roads[u]) {
            if (dist[v] != -1) continue;
            dist[v] = dist[u] + 1;
            q.push(v);
        }
    }
    for (int i = 1; i <= n; ++i) {
        if (i > 1) std::cout << ' ';
        std::cout << dist[i];
    }
    std::cout << '\n';
}
```

每个路口第一次入队时就标好距离，至多出队一次。每条路在两个端点各存一份，时间和空间都是 $O(n+m)$。若先跑完第一家店再放第二家，却沿用原来的已访问标记，6 号就会一直错算成 4 分钟。

试把路改成单向，只能从 1 走到 2，店在 2。仍从店沿原路出发，根本走不到 1。要求各处去店的距离，要把所有边反过来，再从店出发搜。若一段路可能花两分钟，按边数分层也就不够了。

分层的依据可见 [OI Wiki 的《BFS（图论）》](https://oi-wiki.org/graph/bfs/)，多起点的接口说明可见 [普林斯顿大学《算法》第四版的 BreadthFirstPaths](https://algs4.cs.princeton.edu/code/javadoc/edu/princeton/cs/algs4/BreadthFirstPaths.html)。
