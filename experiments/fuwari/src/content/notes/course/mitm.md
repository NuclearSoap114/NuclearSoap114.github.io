---
public: true
title: "折半搜索"
series: "算法路线 · 搜索与分治"
subject: "算法与竞赛"
section: "算法"
slug: "course/mitm"
order: 464
---

四张卡片从左到右写着 `4 -1 3 0`。每张可以选一次，也可以不选。要让总和恰好为 3，有几种选法？

单拿 3 可以，拿 4 和 $-1$ 也可以。最后那张 0 有没有用？题目按选中的位置区分方案，加上它就是另一种选法，所以答案是 4。若把相同的和只记一次，就会少算。

## 一边列清单，一边找搭档

有 40 张时，从第一张一路选到最后，一共 $2^{40}$ 种方案。把它们从中间分开，两边各有 $2^{20}$ 种选法。可要是把左边每种选法和右边每种都试着拼一次，工作量又回到了 $2^{40}$。

先看四张卡。左半 `4 -1` 的所有子集和是 `0 4 -1 3`，右半 `3 0` 的所有子集和排好序是 `0 0 3 3`。设要求的总和是 $T$，选定左半的和 $x$ 以后，右半只需要查 $T-x$ 出现了几次。

| 左半的和 | 右半要找的和 | 能配几种 |
| ---: | ---: | ---: |
| 0 | 3 | 2 |
| 4 | -1 | 0 |
| -1 | 4 | 0 |
| 3 | 0 | 2 |

排序后相同的数挨在一起。找第一个大于等于目标的位置，再找第一个严格大于目标的位置，两者相减就是出现次数。找不到时这两个位置会重合。

## 左半可以算完一个就查一次

先把右半每种选法的和存入表中，保留重复项。左半的递归一到末尾，就拿着当前的和去查表。每种完整选法都能唯一拆成左右两个位置集合。反过来，表里每条匹配记录都来自一种右半的真实选法，和当前左半没有共用的卡，所以把每次查到的次数加起来，既不会重复，也不会漏掉任何一对。

第一行输入卡片数 $1\le n\le40$ 和目标和 $T$，第二行给 $n$ 个整数。卡面绝对值不超过 $10^9$，$|T|\le10^{12}$。允许空选，输出方案数。输入 `4 3` 和下一行 `4 -1 3 0`，输出 `4`。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

int n, mid;
long long target;
std::vector<long long> card, rightSums;

void collect(int i, long long sum) {
    if (i == n) {
        rightSums.push_back(sum);
        return;
    }
    collect(i + 1, sum);
    collect(i + 1, sum + card[i]);
}

long long countWays(int i, long long sum) {
    if (i == mid) {
        auto range = std::equal_range(rightSums.begin(), rightSums.end(),
                                      target - sum);
        return range.second - range.first;
    }
    return countWays(i + 1, sum) + countWays(i + 1, sum + card[i]);
}

int main() {
    std::cin >> n >> target;
    card.resize(n);
    for (long long& x : card) std::cin >> x;
    mid = n / 2;
    collect(mid, 0);
    std::sort(rightSums.begin(), rightSums.end());
    std::cout << countWays(0, 0) << '\n';
}
```

`equal_range` 一次返回刚才要找的两个边界。记左右两半的选法数为 $L=2^{\lfloor n/2\rfloor}$、$R=2^{\lceil n/2\rceil}$。建表花 $O(R)$ 时间，排序花 $O(R\log R)$，左半共查 $L$ 次，总时间 $O((L+R)\log R)$，空间 $O(R+n)$。总方案数最多 $2^{40}$，用 `long long` 保存。

把 40 张都改成 0，目标也为 0，答案就是 $2^{40}$。再试 `4 -1`，目标是 3。若看见 4 大于 3 就剪掉这一支，就漏了唯一一解。允许负数时，后面的卡能把和拉回来。

把这种做法叫作折半搜索。分开搜索再合并的其他例子，可读 [OI Wiki《双向搜索》中的 Meet in the middle](https://oi-wiki.org/search/bidirectional/#meet-in-the-middle)。
