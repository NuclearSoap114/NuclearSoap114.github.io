---
public: true
title: "搜索剪枝"
series: "算法路线 · 搜索与分治"
subject: "算法与竞赛"
section: "算法"
slug: "course/prune"
order: 463
---

背包能装 13 千克，五个包裹重 `10 8 5 4 1` 千克。每件最多拿一次，不能拆。先装 10，再把能装的都装上，只能凑到 11。要是放下 10，拿 8 和 5，刚好装满。

从重到轻试可以很快拿到一个答案，却不能替我们决定哪件必拿。每件都有拿和不拿两条路。试过 10 和 1 之后，已经知道至少能装 11。这个数能帮后面的搜索少走多少路？

## 在岔路口看两个方向

假设前两件都放弃了，手上只剩 `5 4 1`。这一支下面还有 $2^3=8$ 种选法。可把剩下的全拿走也只有 10，比已经装过的 11 还轻，八种都不用看。

再看已经拿了 10 的那条路。下一件 8 加进去就成了 18。后面只有正重量，怎么选也补救不了。这里能删掉的是“再拿 8”这一支，放弃 8 以后还得接着试。

这两次判断依据不同。前一次即使能装，也不可能改善答案，叫最优性剪枝。后一次连重量限制都无法满足，叫可行性剪枝。每次跳过的都是当前选择下面的一整棵子树。

## 还剩多重，不用临时再算

将包裹从大到小排列，下标从 0 开始。轮到下标 $i$ 时，已经装了 `load`。从第 $i$ 项起，连同这一项在内，所有还没决定的包裹总重量记作 `suffix[i]`。空的那一段 `suffix[n]` 为 0，从后往前加就能把整张表算好。

`best` 只记录实际装出来的重量。即使还有包裹没考虑，也可以全部放弃，所以没有超重的 `load` 随时都能用来更新 `best`。如果 `load + suffix[i]` 仍然不超过 `best`，任何后续选择也不会更好。

第一行输入件数 $1\le n\le24$ 和容量 $0\le B\le10^{12}$，第二行给 $n$ 个 1 到 $10^9$ 的整数重量。允许空包，输出不超重的最大总重量。输入 `5 13` 和下一行 `10 8 5 4 1`，输出 `13`。

```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <vector>

int n;
long long capacity, best = 0;
std::vector<long long> w, suffix;

void pack(int i, long long load) {
    best = std::max(best, load);
    if (i == n || best == capacity) return;
    if (load + suffix[i] <= best) return;

    if (load + w[i] <= capacity) pack(i + 1, load + w[i]);
    pack(i + 1, load);
}

int main() {
    std::cin >> n >> capacity;
    w.resize(n);
    for (long long& x : w) std::cin >> x;
    std::sort(w.begin(), w.end(), std::greater<long long>());
    suffix.resize(n + 1);
    for (int i = n - 1; i >= 0; --i) suffix[i] = suffix[i + 1] + w[i];
    pack(0, 0);
    std::cout << best << '\n';
}
```

先试拿重的，有时能早些找到一个较大的 `best`，后面也就能多剪掉几支。即使换个顺序试，刚才的上界仍然成立。搜到容量本身就可以返回，再重一定违规。每个结点只做常数次判断，最坏仍可能访问指数级的结点，连排序在内时间上界 $O(n\log n+2^n)$。数组和递归栈合计 $O(n)$ 空间。

如果还想知道最优装法有几种，容量 10，包裹 `6 4 3 1`，找到 `6 4` 就能停吗？`6 3 1` 也有 10。要统计并列方案，装满一包后还得试别的分支。上界小于当前最优值才能剪，等于时要保留。等所有包裹都决定完，再给这一种选法计数。

关于不同剪枝条件的分类，可看 [OI Wiki 搜索部分的《优化》](https://oi-wiki.org/search/opt/)。
