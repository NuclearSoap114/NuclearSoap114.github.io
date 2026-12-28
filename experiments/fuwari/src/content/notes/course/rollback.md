---
public: true
title: "可撤销并查集"
series: "算法路线 · 数据结构"
subject: "算法与竞赛"
section: "算法"
slug: "course/rollback"
order: 563
---

先连 1 和 2，再连 3 和 4，最后架一座桥把 1 和 3 连起来。此时 2 能走到 4。再给 2 和 4 加一条直达的线，然后撤销最近一次加线。2 还能走到 4 吗？

当然还能，刚才那座桥没有拆。可并查集在加直达线时会发现两端早就连通，什么也没改。若历史记录里只记真正发生的合并，撤销时弹出的恰好会是那座桥。

## 照着合并的反顺序拆

这里的撤销只针对最近一次还没撤销的加线。查询不写入历史。每次加线都往栈里放一条记录，若两端已经连通，放一个专门表示“这次没改”的记号。

真正合并时，设小树根为 $b$，大树根为 $a$。只改两处，`parent[b]` 从 $b$ 变到 $a$，`size[a]` 增加 `size[b]`。栈里存下这两个根就够了。

为什么不必记下原来的大小？合并后 $b$ 不再是根，只要没有撤销这次合并，它的大小就不会再被写入。等轮到撤销时，更晚的修改也都已经恢复。把 `size[b]` 从大树的大小里扣掉，再让 $b$ 自己做根，两处都还原了。

## 查找时顺手改父亲会怎样

大小相等时，约定把第二棵树接到第一棵下。刚架好桥，4 找根时经过的点是 `4 → 3 → 1`。如果查询时做路径压缩，4 会直接认 1 当父亲。

接下来撤销那座桥，只把 3 接回自己。4 仍然挂在 1 下面。结果 2 和 4 明明应该断开，程序却说能通，3 和 4 反倒分家了。所以这份实现让查找只读父指针。若真要压缩，沿路改过的每个位置都得另记一笔。

输入首行 `n q`，点从 1 编号。`+ u v` 加一条无向边，`-` 撤销最近一次未撤销的加边，保证有边可撤。`? u v` 查询是否连通，连通输出 1，否则输出 0。$1\le n,q\le 2\times10^5$。

```text
4 10
+ 1 2
+ 3 4
+ 1 3
? 2 4
+ 2 4
-
? 2 4
-
? 2 4
? 3 4
```

两次撤销分别弹出空操作和实际合并，输出为

```text
1
1
0
1
```

```cpp
#include <algorithm>
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> parent(n + 1), size(n + 1, 1);
    iota(parent.begin(), parent.end(), 0);
    vector<pair<int, int>> history;
    history.reserve(q);
    auto root = [&](int u) {
        while (parent[u] != u) u = parent[u];
        return u;
    };
    while (q--) {
        char op;
        cin >> op;
        if (op == '-') {
            auto [a, b] = history.back();
            history.pop_back();
            if (b) {
                size[a] -= size[b];
                parent[b] = b;
            }
            continue;
        }
        int u, v;
        cin >> u >> v;
        int a = root(u), b = root(v);
        if (op == '?') {
            cout << (a == b) << '\n';
        } else if (a == b) {
            history.push_back({0, 0});
        } else {
            if (size[a] < size[b]) swap(a, b);
            history.push_back({a, b});
            parent[b] = a;
            size[a] += size[b];
        }
    }
}
```

当前树中每个点的深度每增加一层，它所在的块至少翻倍。撤销只会恢复到以前也满足这个条件的状态。找根和加边最坏 $O(\log(n+1))$，撤销 $O(1)$。初始化和全部操作共 $O(n+q\log(n+1))$ 时间，空间 $O(n+q)$。

若某次试算要一口气加十条边，怎样回到试算前？先保存当时的栈长，再反复撤销直到长度恢复。若要删的是十条里任意指定的一条，这个办法还不能直接用。

按大小合并的界见 OI Wiki [并查集](https://oi-wiki.org/ds/dsu/)。把一段修改倒序撤回的应用可参阅 [CP-Algorithms 的离线删除](https://cp-algorithms.com/data_structures/deleting_in_log_n.html)。
