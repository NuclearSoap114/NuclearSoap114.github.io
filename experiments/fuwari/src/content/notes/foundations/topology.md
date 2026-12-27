---
public: true
title: "拓扑排序与学习星图"
series: "基础补记"
subject: "算法与竞赛"
section: "算法"
slug: "foundations/topology"
order: 307
---

要读《矩阵快速幂》，先弄懂两件事。怎么算一串相同的乘法，怎么把一步转移写成矩阵。先学哪件都行。

把“读完 A 再读 B”画成 $A\to B$。数一数指向 B 的边有几条，就是它的入度。读完一篇，顺着它发出的边，把后面几篇的入度各减一。

## 别把同一轮拆散了

拿五篇笔记做个小例子。

```text
位运算基础 → 二进制快速幂 ─┐
                          ├→ 矩阵快速幂
动态规划   → 转移矩阵 ─────┘
```

第一轮能读位运算和动态规划。第二轮能读二进制快速幂和转移矩阵。第三轮才轮到矩阵快速幂。

一种合法顺序是“位运算基础 → 二进制快速幂 → 动态规划 → 转移矩阵 → 矩阵快速幂”。前两篇可以先读完，最后一篇却得等两条支线都齐了。想看到哪些内容可以并行，就得记住这一轮开始时有哪些点。

```cpp
// 编号 0 到 n-1，g[u] 存直接后继。空图返回空结果。
std::vector<std::vector<int>> layers(const std::vector<std::vector<int>>& g) {
    const int n = int(g.size());
    std::vector<int> in(n);
    for (const auto& edges : g)
        for (int v : edges) ++in[v];

    std::vector<int> ready;
    for (int u = 0; u < n; ++u)
        if (!in[u]) ready.push_back(u);

    std::vector<std::vector<int>> result;
    int done = 0;
    while (!ready.empty()) {
        std::vector<int> next;
        for (int u : ready) {
            ++done;
            for (int v : g[u])
                if (--in[v] == 0) next.push_back(v);
        }
        result.push_back(std::move(ready));
        ready = std::move(next);
    }
    if (done != n) throw std::logic_error("cycle");
    return result;
}
```

每个点最多进队一次，每条边在统计入度和删边时各扫一次，时间是 $O(V+E)$。

## 排不出来时查哪条边

假设又加上一条“矩阵快速幂 → 转移矩阵”。两篇互相等，队列迟早会空掉。没排出的点里一定有环，但环后面的点也会被堵住。直接把剩下的点全叫成“环上的点”就错了。

<a data-no-swup href="/stars/?star=matrix">学习星图</a>用的也是分轮的办法。点开学习顺序，排在目标前面的都是能连到它的前置。这样就不会因为另一条无关支线排得靠前，误以为得先把那条线学完。

参考 [USACO Guide 的 Kahn 算法](https://usaco.guide/gold/toposort)。
