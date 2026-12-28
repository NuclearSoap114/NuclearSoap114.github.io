---
public: true
title: "无向图的桥"
series: "算法路线 · 图论进阶"
subject: "算法与竞赛"
section: "算法"
slug: "course/bridges"
order: 448
---

1 和 2 之间只有一条路，2 和 3 之间有两条，3、4、5 又围成一个三角形。哪一条路单独封闭后，会让原本能互通的两个点走不到一起？

封掉 2 到 3 的一条路，另一条还在。封掉三角形的一边，还能绕另外两边走。只有 1 和 2 之间那条一断，1 就出不去了。删掉后会使连通块数增加的无向边，叫作桥。

## 能不能从子树里绕出去

可以逐条删边，每删一条就从它的一端搜另一端，最坏要花 $O(m(n+m))$ 时间。试着只做一次 DFS，把第一次走到新点的那些边画粗，它们组成搜索树。其余边即使删除，两端也还能沿树相通，所以只检查树边。

考虑从 $u$ 第一次走进 $v$ 的那条边。删掉它，搜索树中 $v$ 的整棵子树被分了出去。只要里面还有别的边通到 $u$ 或更高的祖先，就能从那儿绕回来。

能否通过旁边一棵子树绕回来？无向图的 DFS 会沿每条边试探。若两个分支之间有边，那么先搜到的一边在退出前就会沿这条边发现另一边，两边不会分成独立的分支。

## 平行的第二条路正好能救第一条

给每个点按首次进入的顺序编号，记为 $tin[u]$。让 $low[u]$ 先等于 $tin[u]$。从 $u$ 往子树里走任意多条树边，再用至多一条非树边，能碰到的最早编号就是 $low[u]$。

- 扫到已访问点 $v$，若用的不是进入 $u$ 的那条边，就用 $tin[v]$ 更新 $low[u]$。遇到后代时编号较大，不会让它变小。
- 搜完一个孩子 $v$，它整棵子树的结果都在 $low[v]$ 里，再用这个值更新 $low[u]$。

若 $low[v]\gt tin[u]$，子树里没有别的出口，这条树边才是桥。等号也能回到 $u$，不能算桥。开头从 2 经第一条路进 3，从第二条路就能回到 2，使 $low[3]=tin[2]=2$。若写成“凡是通向父亲的边都跳过”，第二条路就被漏掉了。

## 两个方向共用一个边号

第一行输入 `n m`，随后每行一条无向边 `u v`。点从 1 编号，边按输入顺序从 1 编号。输出桥的条数，随后在同一行按升序写出它们的编号。

```text
5 6
1 2
2 3
2 3
3 4
4 5
5 3
```

输出 `1 1`，表示只有第 1 条是桥。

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
    for (int id = 1; id <= m; ++id) {
        int u, v;
        cin >> u >> v;
        g[u].push_back({v, id});
        g[v].push_back({u, id});
    }
    vector<int> tin(n + 1), low(n + 1), parent(n + 1), via(n + 1);
    vector<int> pos(n + 1), path;
    vector<char> bridge(m + 1);
    int timer = 0, count = 0;
    for (int s = 1; s <= n; ++s) {
        if (tin[s]) continue;
        tin[s] = low[s] = ++timer;
        path.push_back(s);
        while (!path.empty()) {
            int u = path.back();
            if (pos[u] == int(g[u].size())) {
                path.pop_back();
                int p = parent[u];
                if (!p) continue;
                if (low[u] > tin[p]) {
                    bridge[via[u]] = true;
                    ++count;
                }
                low[p] = min(low[p], low[u]);
                continue;
            }
            auto [v, id] = g[u][pos[u]++];
            if (id == via[u]) continue;
            if (tin[v]) {
                low[u] = min(low[u], tin[v]);
            } else {
                parent[v] = u;
                via[v] = id;
                tin[v] = low[v] = ++timer;
                path.push_back(v);
            }
        }
    }
    cout << count;
    for (int id = 1; id <= m; ++id)
        if (bridge[id]) cout << ' ' << id;
    cout << '\n';
}
```

栈顶的点要等邻接表扫完才退出，到这时才有完整的 $low$ 值。外层循环也会处理不连通的部分。每个点只进栈一次，`pos` 总共前进 $2m$ 次，最后扫描边号输出，时间和空间都是 $O(n+m)$。

把第 3 条边从 `2 3` 换成 `3 3`，第 2 条路就成了桥。新添的自环绕一圈又回到 3，没法替代原来的平行边。输出变成 `2 1 2`。

重边对判桥的影响可参考 OI Wiki [割点和桥](https://oi-wiki.org/graph/cut/)。
