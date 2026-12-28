---
public: true
title: "排序与自定义比较"
series: "算法路线 · 基础算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/sorting"
order: 404
---

四个人参加答题赛，先比做对的题数，多的靠前。做对的一样多，就比用时，少的靠前。连用时都一样，先报名的靠前。按报名顺序拿到下面这张表，第二名是谁？

| 报名号 | 做对的题数 | 用时 |
| ---: | ---: | ---: |
| 1 | 4 | 35 |
| 2 | 5 | 60 |
| 3 | 4 | 25 |
| 4 | 4 | 25 |

2 号用时最长，却做对了 5 题，排第一。剩下三个人里，3 号和 4 号用时最短，3 号报名更早，拿第二。整张榜的顺序是 `2 3 4 1`。

## 比较一次，能回答哪件事

调用 `std::sort` 时，比较函数 `before(a, b)` 只需回答“按规则，a 是否应该严格排在 b 前面”。让得分高的靠前，可以写 `a.solved > b.solved`。分数一旦分出高下，这次比较就结束了。

如果改成“分数更高，或者用时更少”，拿 2 号和 1 号试一下。2 号分高，要排到 1 号前面。调换参数再比，1 号用时少，又要排到 2 号前面。两个方向都说自己在前，排序就没有了依据。

比较函数需要给出严格弱序。自己不能排在自己前面，若甲在乙前、乙在丙前，甲也得在丙前。两个方向都不在前叫等价，等价关系也得能传递。这里依次按分数分组、组内按用时分组、最后按编号排。同一组的人在前面的条件上都一样，所以后面的比较不会推翻已经排好的组间次序。三个字段全相等的记录才等价。

## 连报名号一起搬

输入第一行是人数 $1\le n\le2\times10^5$，接着 $n$ 行，每行给做对的题数和用时，均为 0 到 $10^9$ 的整数。报名号就是读入的先后次序，从 1 开始。输出排好序的报名号。上表对应的输入如下。

```text
4
4 35
5 60
4 25
4 25
```

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

struct Player {
    int solved, time, id;
};

bool before(const Player& a, const Player& b) {
    if (a.solved != b.solved) return a.solved > b.solved;
    if (a.time != b.time) return a.time < b.time;
    return a.id < b.id;
}

int main() {
    int n;
    std::cin >> n;
    std::vector<Player> players(n);
    for (int i = 0; i < n; ++i) {
        std::cin >> players[i].solved >> players[i].time;
        players[i].id = i + 1;
    }
    std::sort(players.begin(), players.end(), before);
    for (int i = 0; i < n; ++i) {
        if (i > 0) std::cout << ' ';
        std::cout << players[i].id;
    }
    std::cout << '\n';
}
```

`struct` 把同一个人的三项资料装在一起。`const Player&` 让比较函数直接读原记录，又不能改它。`begin()` 指向第一项，`end()` 在最后一项的后面，传这两个位置就会排整张表。每次比较最多看三个字段，排序耗时 $O(n\log n)$，读写各 $O(n)$，存整张表要 $O(n)$ 空间。

只比较分数和用时，能保证 3 号在 4 号前吗？`std::sort` 不保证等价记录保留原顺序。这里把编号也列入比较。原表已经按报名先后排列，若改用保证稳定的 `std::stable_sort`，就可以省去最后的编号比较。

再试着把最后的 `<` 改成 `<=`。拿 3 号跟自己比，函数就会返回真，违反严格弱序，哪怕某次运行恰好排对了也得改回来。

可在 OI Wiki 的 [排序简介](https://oi-wiki.org/basic/sort-intro/) 里核对稳定性的定义，在 [排序相关 STL](https://oi-wiki.org/basic/stl-sort/) 里查比较函数的写法。
