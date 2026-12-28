---
public: true
title: "选择、冒泡与插入排序"
series: "算法路线 · 基础算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/simple-sort"
order: 624
---

把 `2甲 2乙 1丙` 这三张卡按面值从小到大排，只要把两头一换，就得到 `1丙 2乙 2甲`。面值排对了。再看甲和乙，明明没直接交换过，先后顺序却反了。

如果一种排法对任何输入都能保住同值元素原来的先后顺序，就叫稳定排序。给卡片背面写上原编号，排完再翻面，就能检查相同面值之间有没有换位。

## 选最小的，还是只和邻居换

选择排序从还没排好的部分挑最小值。遇到相同的最小值就留第一次看到的，把它和这段开头的卡交换。每次把剩下最小的一张放到前面，已经放好的部分就不用再动了。开头三张卡说明，即使挑的是第一个最小值，换出去的那张仍可能越过同值的卡。

冒泡排序从左往右比邻居，左边严格大才交换。比完一对，走到右边的就是到目前为止见过的最大值。扫到末尾，最大值已经到位，下一趟可以少看一张。若整趟都没换过，相邻两张处处有序，便可以停了。

```text
2甲 2乙 1丙
2甲 1丙 2乙   第一趟，丙和乙换
1丙 2甲 2乙   第二趟，丙和甲换
```

插入排序先认定第一张已经排好。拿起下一张，只要左邻居比它大，就和左邻居交换。它经过的全比它大，停下时左边又都不比它大，排好的部分就多了一张。这回乙先停在甲后面，轮到丙时，一口气往左换了两次。

## 两种走法，交换次数为什么总一样

前面严格大于后面的一对卡叫一对逆序。甲和丙、乙和丙各算一对。交换一对相邻的逆序卡，别的卡还在它俩同一侧，只有这一对的顺序变了，逆序数恰好减一。冒泡和这里的插入排序都只做这种交换，最后逆序数变成零。所以两者的交换次数都等于起初的逆序数。相等的卡永远不会互相跨过，两种排法都稳定。

第一行输入 $1\le n\le2000$，第二行是 $n$ 个绝对值不超过 $10^9$ 的面值。按选择、冒泡、插入的顺序各输出一行，先写交换次数，再写排好后的原编号，从 1 开始编号。原地不动算零次交换。

```text
3
2 2 1
```

输出为

```text
1 3 2 1
2 3 1 2
2 3 1 2
```

```cpp
#include <iostream>
#include <utility>
#include <vector>

struct Card {
    int value, id;
};

void print(const std::vector<Card>& a, int count) {
    std::cout << count;
    for (const Card& card : a) std::cout << ' ' << card.id;
    std::cout << '\n';
}

int main() {
    int n;
    std::cin >> n;
    std::vector<Card> original(n);
    for (int i = 0; i < n; ++i) {
        std::cin >> original[i].value;
        original[i].id = i + 1;
    }

    auto a = original;
    int count = 0;
    for (int i = 0; i + 1 < n; ++i) {
        int best = i;
        for (int j = i + 1; j < n; ++j) {
            if (a[j].value < a[best].value) best = j;
        }
        if (best != i) {
            std::swap(a[i], a[best]);
            ++count;
        }
    }
    print(a, count);

    a = original;
    count = 0;
    for (int end = n - 1; end > 0; --end) {
        bool changed = false;
        for (int j = 0; j < end; ++j) {
            if (a[j].value > a[j + 1].value) {
                std::swap(a[j], a[j + 1]);
                ++count;
                changed = true;
            }
        }
        if (!changed) break;
    }
    print(a, count);

    a = original;
    count = 0;
    for (int i = 1; i < n; ++i) {
        int j = i;
        while (j > 0 && a[j - 1].value > a[j].value) {
            std::swap(a[j - 1], a[j]);
            ++count;
            --j;
        }
    }
    print(a, count);
}
```

每次先复制原数组，否则后两次拿到的已经是排好的牌。选择排序比较 $n(n-1)/2$ 次，至多交换 $n-1$ 次。另两种遇到已经有序的输入只需 $O(n)$ 时间。遇到严格递减的输入，它们各要交换 $n(n-1)/2$ 次，最多 1999000 次，32 位 `int` 够用。三次排序合计花 $O(n^2)$ 时间。保留原数组和工作副本共占 $O(n)$ 空间。

把冒泡里的 `>` 换成 `>=`，拿两张 5 试试。它会输出 `1 2 1`，正确结果是 `0 1 2`。只有两张牌也足够查出不稳定的写法。

三种排序的具体步骤见 OI Wiki 的[选择排序](https://oi-wiki.org/basic/selection-sort/)、[冒泡排序](https://oi-wiki.org/basic/bubble-sort/)和[插入排序](https://oi-wiki.org/basic/insertion-sort/)。
