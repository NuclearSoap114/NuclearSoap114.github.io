---
public: true
title: "树上点分治"
series: "算法路线 · 树上算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/centroid"
order: 564
---

这棵树的每条边都长 1。选两个不同的点，让它们相隔恰好两条边，有几种选法？一对点交换顺序只算一次。

```text
        1
      /   \
     2     3
    / \   / \
   4   5 6   7
```

经过 1 的路有五条。1 可以和四个叶子分别配对，还有一条从 2 经过 1 到 3。不经过 1 的路，左边有 4 到 5，右边有 6 到 7。合起来是 7 条。

## 先查一整支，再把这一支放进去

若一条路经过 1，两个端点到 1 的距离相加，就是真正的路长。若两点都在 2 这一支，这样算就可能多走。4 和 5 到 1 的距离都是 2，相加是 4，实际只隔两条边。

要求的长度记作 $K$。用 `freq[d]` 存已经处理过的分支里，距离当前中心为 $d$ 的点数。开始先放中心自己，所以 `freq[0]` 是 1。距离一旦超过 $K$ 就可以停，沿树向下只会更远，已经没有非负的距离能与它凑成 $K$。

- 左支的距离为 `1 2 2`。每个距离 $d$ 去查 `freq[K-d]`，当 $K=2$ 时，两片叶子各能和中心配一次。查完三次，才把这三个距离加入表。
- 右支的距离也是 `1 2 2`。这时距离 1 能找到左支的 2 号点，两个距离 2 仍然各能找到中心，再添三对。

每对跨分支的点只在处理较晚那一支时遇到一次。同一支内的点不会相互查询，留给删掉中心后的各个连通块去算。沿着分治过程看，一条长为 $K$ 的路径第一次碰到被删的中心时就会被统计，此后两端不会再留在同一块里。

## 中心选得偏了怎么办

在长链上每次删一个端点，剩下的链只短一格，遍历总量就会达到平方级。选一个点，让删掉它后最大的块也不超过原来的一半，这个点叫树的重心。

这样的点一定存在。若当前点旁边有一块超过一半，就往那一侧走一步。回头的一块已经小于一半，往后不可能走回头路。树是有限的，总能停在没有大块的位置。

实际找重心时，随便选个根算子树大小。删掉 $u$ 后，孩子方向各剩一棵子树，父亲方向还剩当前块总大小减去 $u$ 的子树大小。把这几项都检查一遍即可。

## 长链只让分治本身递归

输入 `n K`，随后 $n-1$ 行给出无向树边，点号从 1 开始。$1\le n\le 2\times10^5$，$0\le K\le n$。输出满足距离要求的无序点对数。下例输出 `7`。

```text
7 2
1 2
2 4
2 5
1 3
3 6
3 7
```

```cpp
#include <algorithm>
#include <array>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, K;
    cin >> n >> K;
    vector<vector<int>> g(n + 1);
    for (int i = 1; i < n; ++i) {
        int a, b;
        cin >> a >> b;
        g[a].push_back(b);
        g[b].push_back(a);
    }
    vector<int> parent(n + 1), size(n + 1), freq(K + 1);
    vector<char> removed(n + 1);
    auto center = [&](int start) {
        vector<int> order{start};
        parent[start] = 0;
        for (size_t i = 0; i < order.size(); ++i) {
            int u = order[i];
            size[u] = 1;
            for (int v : g[u]) {
                if (removed[v] || v == parent[u]) continue;
                parent[v] = u;
                order.push_back(v);
            }
        }
        for (auto it = order.rbegin(); it != order.rend(); ++it) {
            int u = *it;
            if (parent[u]) size[parent[u]] += size[u];
        }
        int total = int(order.size());
        for (int u : order) {
            int largest = total - size[u];
            for (int v : g[u])
                if (!removed[v] && parent[v] == u)
                    largest = max(largest, size[v]);
            if (2 * largest <= total) return u;
        }
        return start;
    };

    long long answer = 0;
    auto solve = [&](auto&& self, int start) -> void {
        int c = center(start);
        removed[c] = true;
        freq[0] = 1;
        int deepest = 0;
        for (int v : g[c]) {
            if (removed[v]) continue;
            vector<array<int, 3>> stack{{v, c, 1}};
            vector<int> dist;
            while (!stack.empty()) {
                auto [u, p, d] = stack.back();
                stack.pop_back();
                if (d > K) continue;
                answer += freq[K - d];
                dist.push_back(d);
                for (int w : g[u])
                    if (w != p && !removed[w])
                        stack.push_back({w, u, d + 1});
            }
            for (int d : dist) {
                ++freq[d];
                deepest = max(deepest, d);
            }
        }
        fill(freq.begin(), freq.begin() + deepest + 1, 0);
        for (int v : g[c])
            if (!removed[v]) self(self, v);
    };
    solve(solve, 1);
    cout << answer << '\n';
}
```

点的收集和距离遍历都用显式容器，只有点数至少减半的分治才会递归。每层各块互不相交，涉及的邻接表总长至多 $2(n-1)$，每张表只扫常数遍，清空频数表也只清到当前块用过的最大深度。总时间 $O(n\log(n+1))$，空间 $O(n)$。星形树里叶子两两相距 2，答案可能超过 32 位。

把 $K$ 改成 3，2 能配 6、7，3 能配 4、5，共 4 对。要是查完一个点就立刻入表，还会把 2 和 4 配在一起。它们到中心的距离加起来是 3，图上却只隔一条边。

重心选取和跨子树计数见 OI Wiki [树分治](https://oi-wiki.org/graph/tree-divide/)。
