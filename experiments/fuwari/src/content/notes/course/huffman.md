---
public: true
title: "霍夫曼编码与合并果子"
series: "算法路线 · 进阶技巧"
subject: "算法与竞赛"
section: "算法"
slug: "course/huffman"
order: 609
---

四堆果子分别重 2、3、7、8 千克。每次挑两堆合成一堆，要搬动两堆的全部重量。一直合到只剩一堆，至少要搬多少千克？

把大小接近的先凑在一起，两次分别搬 $2+3=5$ 和 $7+8=15$，最后搬 20，一共 40。可第一次合出 5 以后，接着把它跟 7 合，第二次只需搬 12。最后照样搬 20，总共省了 3。

## 哪堆果子值得少搬一趟

每次合并画一个父结点，原来的两堆画成它的孩子。最后的大堆在根，最初的四堆是叶子。沿叶子往上走过几个父结点，这堆果子就搬了几趟。

```text
        20
       /  \
      8    12
          /  \
         5    7
        / \
       2   3
```

根的深度算 0，叶子的深度为 $d_i$，重量为 $w_i$，总成本就是 $\sum_i w_i d_i$。图中算出 $8+7\times2+(2+3)\times3=37$。

## 为什么最轻的两堆可以先合

先拿一棵总成本最小的树。挑一个最深的叶子，它的兄弟一定也是叶子，否则下面还会有更深的叶子。

把最轻的一堆换到这对兄弟的一个位置。设它重 $a$，原来深度为 $d$，换下来的那堆重 $b$，在深度 $D$。交换后总成本的变化是

$$
aD+bd-ad-bD=(a-b)(D-d)\le0.
$$

再把剩下的最轻一堆换到另一个位置，同样不会变差。因此总能找到一个最优方案，让选中的两堆互为兄弟。它们可以最先合并，别的枝条怎么合都不受影响。

把这对兄弟缩成一片叶子，重量为两者之和。缩小后的问题只少了一次固定的搬运费，它也得是最优的，否则换成更便宜的树再展开就能改进原方案。这样一步步缩到只剩一堆，就证明了每回都取最轻的两堆可行且最优。

## 把左右两条边写成 0 和 1

沿根到叶的方向读，刚才四堆按原顺序得到 `100`、`101`、`11`、`0`。叶子下面没有别的叶子，因此没有一个码字是另一个的前缀。读到叶子就能认出一个符号，再回到根读下一个。

若 2、3、7、8 表示四个符号的出现次数，总代码长度恰好也是 37 位。反过来，任意二进制前缀码都能按共同前缀画成树。若某个点只有一个孩子，跳过这一层就能省位数。于是求最短总长度也归结到上述合并过程，这就是霍夫曼编码。

第一行输入符号数 $1\le n\le10^5$，第二行给 $n$ 个出现次数，均在 1 到 $10^9$ 之间。第一行输出最小总位数，第二行按原顺序输出各符号的码长。约定次数相同时先取编号小的，初始编号从 1 到 $n$，新结点从 $n+1$ 起顺次编号。只有一种符号时，已知原文长度，约定空码长为 0。

```text
4
2 3 7 8
```

输出为

```text
37
3 3 2 1
```

```cpp
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    using Node = pair<long long, int>;
    priority_queue<Node, vector<Node>, greater<Node>> heap;
    for (int i = 1; i <= n; ++i) {
        long long w;
        cin >> w;
        heap.push({w, i});
    }
    vector<int> parent(2 * n), depth(2 * n);
    long long cost = 0;
    int last = n;
    while (heap.size() > 1) {
        auto [a, u] = heap.top();
        heap.pop();
        auto [b, v] = heap.top();
        heap.pop();
        ++last;
        parent[u] = parent[v] = last;
        heap.push({a + b, last});
        cost += a + b;
    }
    for (int i = last - 1; i >= 1; --i)
        depth[i] = depth[parent[i]] + 1;
    cout << cost << '\n';
    for (int i = 1; i <= n; ++i)
        cout << depth[i] << (i == n ? '\n' : ' ');
}
```

父亲总比孩子晚编号，倒序算深度时父亲的答案已知。小根堆维护剩余各堆，时间 $O(n\log(n+1))$，空间 $O(n)$。十万种符号用等长 17 位已经足够，最优总长度不会超过 $17\times10^{14}$，用 `long long` 保存。

试把次数改成 `1 1 2 2`。第一步合出编号 5 的新 2，第二步先取哪两个？按约定先取 3、4，总代价 $2+4+6=12$，四个码长都是 2。

关于前缀码和合并树的关系，可以参照 OI Wiki [霍夫曼树](https://oi-wiki.org/ds/huffman-tree/)。
