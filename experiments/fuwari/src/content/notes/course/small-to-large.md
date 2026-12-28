---
public: true
title: "树上启发式合并"
series: "算法路线 · 树上算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/small-to-large"
order: 606
---

每个书架上放一本书，架子按下面的树连接。括号内是书号。同一个书号可能有好几本。对每个架子，求它和它下面所有架子中，恰好只出现一次的书号有几种。

```text
1(7)
├─ 2(3)
│  ├─ 4(7)
│  └─ 5(3)
└─ 3(2)
   ├─ 6(2)
   ├─ 7(2)
   └─ 8(2)
```

2 的子树里有两本 3 和一本 7，答案是 1。3 那边只有一种书号，却有四本，答案是 0。到根时又多出一本 7，最后一个只出现一次的书号也没了。单把孩子的两个答案相加，没法知道根上这本书和谁重复。

## 留下频次，合并时只改受影响的书号

给每棵处理完的子树留一张表，键是书号，值是出现次数。再记下其中值为 1 的键有几个，叫 `once`。给某个书号补进 $c$ 本时，先看旧次数是否为 1，若是就从 `once` 扣掉它。加上 $c$，再看新次数是否为 1，若是就补回去。

比如把 1 上的那本 7 并入 2 的表。7 的次数从 1 变到 2，`once` 从 1 降到 0。再把 3 的整张表并过来，书号 2 的次数从 0 直接变到 4，没有一步要把它算进答案。每次只动一个书号，另外的键都没变，更新后计数仍然准确。

## 小表到底怎么量

如果每到父亲都新建一张空表，把孩子的书号逐个抄进来，一条书号各异的长链会抄 $1+2+\cdots+(n-1)$ 次。直接接管孩子的大表，再添父亲那一本就便宜得多。

有重复书号时，要小心“搬过一次，表长至少翻倍”这句话。两摞各有一本 7 的书合起来，表里依旧只有一个键。这里用 `mass` 记表所代表的**书本总数**，每次遍历书本总数较少的那张表，合进另一张。必要时交换两张表，`mass` 和 `once` 也要跟着交换。

小表里每个键都能挑出一本不同的书替它承担这次插入。合完后这些书所在的一摞至少翻倍，最多翻到 $n$ 本。每本书至多承担 $O(\log(n+1))$ 次插入，每次操作有序映射再花 $O(\log(n+1))$ 时间。清空小表只需按键数计费。总时间 $O(n\log^2(n+1))$，空间 $O(n)$。

## 子树交出去以前先记答案

第一行给 $1\le n\le10^5$，第二行按编号给 $n$ 个书号，都在 1 到 $10^9$ 之间。随后按编号给点 2 到 $n$ 的父亲，保证是以 1 为根的树。按编号输出各子树中恰好只出现一次的书号种数。

```text
8
7 3 2 7 3 2 2 2
1 1 2 2 3 3 3
```

五个叶子都只有自己的一本书。

```text
0 1 0 1 1 1 1 1
```

```cpp
#include <iostream>
#include <map>
#include <utility>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> book(n + 1), mass(n + 1, 1), once(n + 1, 1), ans(n + 1);
    for (int u = 1; u <= n; ++u) cin >> book[u];
    vector<vector<int>> children(n + 1);
    for (int u = 2; u <= n; ++u) {
        int p;
        cin >> p;
        children[p].push_back(u);
    }
    vector<int> order{1};
    for (int i = 0; i < n; ++i) {
        int u = order[i];
        for (int v : children[u]) order.push_back(v);
    }
    vector<map<int, int>> freq(n + 1);
    for (int i = n - 1; i >= 0; --i) {
        int u = order[i];
        freq[u][book[u]] = 1;
        for (int v : children[u]) {
            if (mass[u] < mass[v]) {
                freq[u].swap(freq[v]);
                swap(mass[u], mass[v]);
                swap(once[u], once[v]);
            }
            for (auto [id, copies] : freq[v]) {
                int& count = freq[u][id];
                if (count == 1) --once[u];
                count += copies;
                if (count == 1) ++once[u];
            }
            mass[u] += mass[v];
            freq[v].clear();
        }
        ans[u] = once[u];
    }
    for (int u = 1; u <= n; ++u)
        cout << ans[u] << (u == n ? '\n' : ' ');
}
```

试把 8 上的书换成 9。哪些答案会变？8 上仍然只有一本。3 和 1 的子树各多了一个只出现一次的 9，答案都从 0 变成 1。

交换容器的做法见 USACO Guide [Small-To-Large Merging](https://usaco.guide/plat/merging)。OI Wiki [树上启发式合并](https://oi-wiki.org/graph/dsu-on-tree/)还介绍了保留重儿子统计结果的写法。
