---
public: true
title: "图的遍历：BFS 与 DFS"
series: "基础补记"
subject: "算法与竞赛"
section: "算法"
slug: "foundations/graph"
order: 305
---

从 $1$ 到 $4$，明明有一条直达的边，为什么搜索会走出 $1\to2\to3\to4$？

把有向图的邻接表按访问顺序写下来。$5$ 是个孤点。

```text
1  →  2, 4
2  →  3
3  →  4
4  →  2
5  →  ∅
```

## BFS 在什么时候记距离

广度优先搜索（BFS）处理 $1$ 时，先把邻居 $2,4$ 都排进队尾，距离都记成 $1$。轮到 $2$ 时，新发现的 $3$ 只能排在 $4$ 后面。等 $3$ 再沿边找到 $4$，它早就有距离了。

用一个数组当队列，`head` 指向下一个要处理的点。邻接表 `g` 开 $n+1$ 行，点从 $1$ 编号。

```cpp
using Graph = vector<vector<int>>;

vector<int> bfs(const Graph& g, int s) {
    vector<int> dist(g.size(), -1), q{s};
    dist[s] = 0;
    for (size_t head = 0; head < q.size(); ++head) {
        int u = q[head];
        for (int v : g[u]) {
            if (dist[v] != -1) continue;
            dist[v] = dist[u] + 1;
            q.push_back(v);
        }
    }
    return dist;
}
```

队列里第 $d$ 层的点都排在第 $d+1$ 层前面。若刚给 $v$ 记下距离 $d+1$，却有一条至多走 $d$ 步的路，那么沿那条路走到 $v$ 的前一个点至多用 $d-1$ 步。它早该出队并发现 $v$ 了。所以算最少边数时，入队就能定下距离，也顺便防止了重复入队。

例子里 $1$ 到 $5$ 号点的结果依次是 `0 1 2 1 -1`。如果边有不同的费用，这组数还表示最少边数，不能直接当最低费用。

## DFS 递归返回时能拿到什么

深度优先搜索（DFS）在 $1$ 看到第一个邻居 $2$，就暂停扫描 $1$，先去搜 $2$。一路走到 $4$，发现它的邻居 $2$ 已经来过，才开始往回退。等退到 $1$ 再看第二个邻居，$4$ 已经搜完了。

```cpp
void dfs(const Graph& g, int u, vector<char>& seen,
         vector<int>& finish) {
    seen[u] = true;
    for (int v : g[u])
        if (!seen[v]) dfs(g, v, seen, finish);
    finish.push_back(u);
}
```

准备好全零的 `vector<char> seen(g.size())` 和空的 `vector<int> finish`，从 $1$ 开始搜。进函数的顺序是 `1 2 3 4`，写进 `finish` 的顺序是 `4 3 2 1`。在树上求子树大小，可以先给每个点记上自己这 $1$ 个点，等 `dfs(g, v, ...)` 返回，再把儿子 $v$ 的大小累加给父亲。若树可能退化成很长的链，递归有爆栈风险，可以自己用栈记下每个点扫到了第几个邻居。

这两次搜索都没碰到 $5$。要数无向图的连通块，就逐个检查所有点，遇到没访问的点才新开一次 DFS，保留之前的标记。新开的次数就是连通块数。

两种搜索都只处理每个可达点一次，每条无向边最多从两端各看一次。用邻接表存 $n$ 个点、$m$ 条边的图，遍历花 $O(n+m)$ 时间，队列或递归栈最坏要 $O(n)$ 空间。

延伸阅读见 CP-Algorithms 的[广度优先搜索](https://cp-algorithms.com/graph/breadth-first-search.html)和[深度优先搜索](https://cp-algorithms.com/graph/depth-first-search.html)。
