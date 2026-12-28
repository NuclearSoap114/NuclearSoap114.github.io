---
public: true
title: "离散化"
series: "算法路线 · 基础算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/compress"
order: 409
---

沿一条路记下五次停车的坐标，依次为 `40 -8 40 1000000000 -8`。坐标从西向东递增，按这个方向给停过的地点编号，从 1 起算。每次停车要报两个数，所在地点的编号，以及这次之前已经在这里停过几次。

第一次停在 40，它是第 1 个遇到的地点，可西边还有个 $-8$，所以 40 的编号应该是 2。第三次又停在 40，地点编号仍然是 2，以前来过的次数变成了 1。

## 一份按时间排，一份按位置排

直接用 `count[x]` 记录在坐标 $x$ 停了几次，既会碰到负下标，又得给很远的坐标留出位置。实际上这里只有三个地点，需要三个计数器。先把原记录复制一份，单独排序。

```text
停车顺序     40  -8  40  1000000000  -8
排序副本     -8  -8  40  40  1000000000
去掉重复     -8  40  1000000000
内部下标      0   1   2
```

在最后这张表中，小坐标总在大坐标前，相同的坐标只占一格。这样用连续的下标代替稀疏的原值，叫作离散化。对任意一次停车，二分找表里第一个不小于它的数。由于整份记录已经读进来，这个位置一定存在，而且值恰好相等。

沿原顺序扫一遍，`count[k]` 只统计已经扫过的记录里有多少次落在下标 $k$。先报数，再给这一格加一，就不会把本次也计入过去。把开头的记录写成下面两行输入。

```text
5
40 -8 40 1000000000 -8
```

程序会依次报出这五行。

```text
2 0
1 0
2 1
3 0
1 1
```

## 为什么去重之后还要删一截

第一行输入次数 $1\le n\le2\times10^5$，第二行输入 $n$ 个整数坐标，绝对值不超过 $10^{12}$。每次停车输出一行，地点编号从 1 开始，之前停过的次数从 0 开始。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    int n;
    std::cin >> n;
    std::vector<long long> stops(n);
    for (long long& x : stops) std::cin >> x;

    auto places = stops;
    std::sort(places.begin(), places.end());
    auto tail = std::unique(places.begin(), places.end());
    places.erase(tail, places.end());

    std::vector<int> count(places.size(), 0);
    for (long long x : stops) {
        auto pos = std::lower_bound(places.begin(), places.end(), x);
        int k = static_cast<int>(pos - places.begin());
        std::cout << k + 1 << ' ' << count[k] << '\n';
        ++count[k];
    }
}
```

`std::unique` 把相邻的重复值合并，将有效结果放在前面，返回有效部分的尾后位置。它没有替 `vector` 缩短长度，后面那截也不保证有序，所以用 `erase` 删掉再二分。若省去排序，原记录里的两个 40 被 $-8$ 隔开，连相邻都谈不上。

设不同地点有 $u$ 个，排序耗时 $O(n\log n)$，整理表格耗时 $O(n)$，逐个定位共花 $O(n\log(u+1))$，总空间 $O(n)$。这里能先读完整份记录。若必须边读边给出最终编号，后来出现的新地点可能会把先前的编号挤到后面。

试算从 $-8$ 到 40 走了多远。两个编号差 1，实际距离却是 48。要算距离，得从 `places` 取回原坐标再相减。

同值需要保留不同编号时，可以参照 [OI Wiki《离散化》里的另一种编号方法](https://oi-wiki.org/misc/discrete/)。
