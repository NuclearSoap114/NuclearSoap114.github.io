---
public: true
title: "强连通分量与缩点"
series: "算法路线 · 图论进阶"
subject: "算法与竞赛"
section: "算法"
slug: "course/scc"
order: 447
---

6 个人按固定方向转发通知。1 和 2 互相转发，3 和 4 也互相转发。另外 2 会转给 3，5 会转给 4。6 谁也不联系。最少直接通知几个人，才能让大家都收到？

若只看谁的入度是 0，就只会通知 5 和 6。等到 3 和 4 都收到消息了，1 和 2 还在等对方先说话。

## 把能互传的一组人画成一个点

若 $u$ 能走到 $v$，$v$ 也能走回 $u$，给其中任何一个发消息，另一个都会收到。这个关系能传递，把两段走法接起来即可。把所有能互相到达的点归到同一组，直到组外再没有点能和组内的点互通。这样得到的每一组叫一个强连通分量。

把每组缩成一个点，只留下组与组之间的有向边。例子中缩完得到

```text
{1,2} → {3,4} ← {5}     {6}
```

若组之间还有一个环，沿环就能来回传消息，它们本该属于同一组。缩点后得到的是有向无环图。入度为 0 的每一组都要单独通知一个人。其余组沿入边倒着走，不能重复经过一个组，最终一定退回某个入度为 0 的组。把走过的路正过来，消息就能传到这里。所以这题要直接通知 3 个人。

## 哪次搜索能恰好搜完一组

从 1 沿原图搜，会把 3 和 4 也带上。把边全反过来再从 1 搜，反倒只能到 1 和 2。原因是这一组没有外来的边。能否先找一组这样的点，搜完就把它们划掉？

在原图做完整的 DFS，每个点等所有出边都处理完才记入 `finish`。用组里最后一个写入的时刻代表整组的完成时间。若有跨组边 $A\to B$，则 $A$ 一定比 $B$ 完成得晚。

- 若先搜到 $A$，从这个点能走遍 $A$、$B$，第一次进入 $A$ 的那次调用要等 $B$ 的点全部退出才能结束。
- 若先搜到 $B$，从 $B$ 走不到 $A$。第一次进入 $B$ 后会在返回前搜完 $B$，这时还没见到 $A$。

所以倒着读 `finish`，每次遇到的第一个未分组的点，在剩余图中一定属于入度为 0 的组。沿反图从它出发，跳过已经分过组的点，既跑不出去，又能走遍组内。这就是 Kosaraju 的两遍搜索。

## 第一遍得记住搜到了哪条边

输入 `n m`，随后 $m$ 行给出有向边 `u v`，编号从 1 开始。输出分量数和最少直接通知的人数。

```text
6 6
1 2
2 1
2 3
3 4
4 3
5 4
```

按这个顺序，第一遍写下 `4 3 2 1 5 6`。第二遍依次从 6、5、1、3 开始新的一组，输出 `4 3`。

```cpp
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> g(n + 1), rev(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        g[u].push_back(v);
        rev[v].push_back(u);
    }
    vector<char> seen(n + 1);
    vector<int> pos(n + 1), finish, path;
    for (int s = 1; s <= n; ++s) {
        if (seen[s]) continue;
        seen[s] = true;
        path.push_back(s);
        while (!path.empty()) {
            int u = path.back();
            if (pos[u] == int(g[u].size())) {
                finish.push_back(u);
                path.pop_back();
                continue;
            }
            int v = g[u][pos[u]++];
            if (!seen[v]) {
                seen[v] = true;
                path.push_back(v);
            }
        }
    }

    vector<int> group(n + 1, -1);
    int k = 0;
    for (auto it = finish.rbegin(); it != finish.rend(); ++it) {
        int s = *it;
        if (group[s] != -1) continue;
        group[s] = k;
        path.push_back(s);
        while (!path.empty()) {
            int u = path.back();
            path.pop_back();
            for (int v : rev[u]) {
                if (group[v] != -1) continue;
                group[v] = k;
                path.push_back(v);
            }
        }
        ++k;
    }

    vector<vector<int>> dag(k);
    for (int u = 1; u <= n; ++u)
        for (int v : g[u])
            if (group[u] != group[v])
                dag[group[u]].push_back(group[v]);

    vector<char> hasIn(k);
    for (const auto& row : dag)
        for (int v : row) hasIn[v] = true;
    int need = 0;
    for (int i = 0; i < k; ++i)
        if (!hasIn[i]) ++need;
    cout << k << ' ' << need << '\n';
}
```

`pos[u]` 让第一遍从子树返回后接着扫下一条边，第二遍只关心可达性，直接弹栈即可。跨组边有重复也不影响入度是否为零。两遍搜索和建缩点图各扫常数次点和边，时间、空间都是 $O(n+m)$。

如果第一遍在刚见到点时就记入 `finish` 呢？只给一条 $1\to2$。倒着读就会先从 2 搜反图，一口气把 1 也划进这一组，错把单向传达当成了互通。

反图和退出顺序的关系可对照 OI Wiki [强连通分量](https://oi-wiki.org/graph/scc/)的 Kosaraju 算法一节。
