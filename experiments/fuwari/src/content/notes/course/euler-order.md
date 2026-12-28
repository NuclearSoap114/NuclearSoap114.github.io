---
public: true
title: "DFS 序与子树区间"
series: "算法路线 · 树上算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/euler-order"
order: 604
---

看这棵树，6 在 2 的子树里吗？3 呢？约定子树包含根结点自己。

```text
1
├─ 2
│  ├─ 4
│  │  └─ 6
│  └─ 5
└─ 3
   └─ 7
```

顺着父亲往上找，6 经过 4 能到 2，3 却直接回到 1。树要是长成一条链，每问一次都可能一路爬到根。想省掉这趟路，光记子树里的最小和最大编号还不行。2 的子树里最小的编号是 2，最大的是 6，夹在中间的 3 却在另一支。

## 自己给结点重编一次号

从 1 出发做深度优先搜索。每到一个新点，把它的原编号抄下来。当前孩子的整棵子树搜完，才去下一个孩子。

| 抄写次序 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 原编号 | 1 | 2 | 4 | 6 | 5 | 3 | 7 |

第二个写下 2，接着写 4、6、5。离开 2 时已经写了五个数。这一段 $[2,5]$ 就是 2 的子树。6 排第四，落在段内，3 排第六，刚好越界。

记进入 $u$ 时它排在第 $in[u]$ 位，离开时总共写了 $out[u]$ 个数。从进入 $u$ 到退出 $u$，搜索可以在它的子树里来回走。要等所有孩子都搜完，才会回到 $u$ 的父亲。这段时间记下的点恰好组成 $u$ 的子树。因此判断 $v$ 是否在 $u$ 的子树里，只需看

$$
in[u]\le in[v]\le out[u].
$$

这个 DFS 序里每个点出现一次。退出时只读计数器，不再加一，叶子的两个端点就相等。若改成沿边来回走时都记一笔，同一个点会出现多次，区间长度就不能直接当作子树大小了。

## 在栈里留一条退出指令

输入第一行 $n,q$，都在 1 到 $2\times10^5$ 之间。接着按 2 到 $n$ 的顺序给出各点的父亲，保证构成以 1 为根的树。然后每行 `u v`，两点编号合法。若 $v$ 在 $u$ 的子树内输出 `YES`，否则输出 `NO`。

```text
7 4
1 1 2 2 4 3
2 6
2 3
4 5
3 3
```

输出为

```text
YES
NO
NO
YES
```

栈里用正数表示进入，用负数表示退出。先压入 `-u`，再倒着压孩子。这样编号小的孩子先弹出，所有孩子都处理完才会轮到 `-u`。

```cpp
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<vector<int>> children(n + 1);
    for (int u = 2; u <= n; ++u) {
        int p;
        cin >> p;
        children[p].push_back(u);
    }
    vector<int> in(n + 1), out(n + 1), todo{1};
    int timer = 0;
    while (!todo.empty()) {
        int u = todo.back();
        todo.pop_back();
        if (u < 0) {
            out[-u] = timer;
            continue;
        }
        in[u] = ++timer;
        todo.push_back(-u);
        for (auto it = children[u].rbegin(); it != children[u].rend(); ++it)
            todo.push_back(*it);
    }
    while (q--) {
        int u, v;
        cin >> u >> v;
        cout << (in[u] <= in[v] && in[v] <= out[u] ? "YES\n" : "NO\n");
    }
}
```

每个点进出各一次，预处理时间和空间都是 $O(n)$，每问 $O(1)$。显式栈也能处理二十万点的长链。换根后子树会变，旧区间不能照搬。

试把 3 的整棵子树先走完，再走 2 的子树。2 的区间改成多少？新次序是 `1 3 7 2 4 6 5`，区间变为 $[4,7]$，原来四问的判断都不变。

可以对照 OI Wiki [DFS（图论）](https://oi-wiki.org/graph/dfs/)的栈实现，再看 USACO Guide 的 [Euler Tour Technique](https://usaco.guide/gold/tree-euler) 如何把子树上的操作移到数组上。
