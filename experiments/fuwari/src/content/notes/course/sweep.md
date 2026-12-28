---
public: true
title: "扫描线与矩形面积并"
series: "算法路线 · 计算几何"
subject: "算法与竞赛"
section: "算法"
slug: "course/sweep"
order: 548
---

在方格纸上涂两个矩形。第一块的左下角和右上角是 $(0,0),(4,2)$，第二块是 $(2,1),(5,4)$。涂过的地方只算一次，面积是多少？

两块各有 8 格、9 格，重叠的 2 格扣掉一次，得到 15。再涂一小块 $(4,2),(5,3)$，它完全落在第二块里面，面积应该不变。要是十万块矩形都互相压着，逐块去扣重叠的部分就很难算清。

## 竖着切成几条

从左往右移动一条竖线。只要没碰到新的矩形边，竖线上被涂过的那些区间就不变。用它们合起来的长度乘以向右走的距离，正好得到一条竖带的面积。

| 横坐标范围 | 竖线上被盖住的区间 | 合起来多长 | 面积 |
| --- | --- | ---: | ---: |
| $[0,2)$ | $[0,2)$ | 2 | 4 |
| $[2,4)$ | $[0,2)$ 和 $[1,4)$ | 4 | 8 |
| $[4,5)$ | $[1,4)$ 和 $[2,3)$ | 3 | 3 |

扫到 $x=4$ 时，第一块结束，第三块开始。刚走过的两格宽，应该乘更新前的长度 4。先把这笔面积记下来，再处理横坐标为 4 的所有进出事件。边界线本身没有面积，用左闭右开区间就能描述每一条竖带。

## 线段树的一片叶子有多长

把全部上下边的纵坐标排序去重，得到 $y_0,\ldots,y_{k-1}$。只有 $k-1$ 段间隙。编号为 $i$ 的叶子代表 $[y_i,y_{i+1})$，长度要用原坐标相减。若端点是 1 和 100，哪怕编号相邻，这一段也长 99。

遇到左边界，给对应的纵向区间加一层覆盖，遇到右边界就撤掉一层。把每个区间拆成若干个线段树结点，能整段记下就停。`cover` 只数直接记在本结点上的覆盖次数。管理下标区间 $[l,r)$ 的结点，按下面的规则求长度。

- 只要 `cover` 为正，这一段全被覆盖，长度是 $y_r-y_l$。
- 否则看两个孩子的长度之和，叶子没有孩子，就记 0。

整段已被盖住时，若新来的矩形只盖一半，仍要下去更新孩子。等整段的那一层撤走，孩子里记着的半段就该重新露出来。同一矩形进出时拆到的结点完全相同，撤销时原路减回去即可。

## 把事件按横坐标排好

输入第一行是矩形数 $1\le n\le10^5$，随后每行给 `x1 y1 x2 y2`，满足 $x_1\le x_2,y_1\le y_2$。坐标为绝对值不超过 $10^9$ 的整数。零宽或零高的矩形不贡献面积。输出所有矩形合起来覆盖的面积，下例输出 `15`。

```text
3
0 0 4 2
2 1 5 4
4 2 5 3
```

```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <vector>

using Int = long long;
struct Event {
    Int x, low, high;
    int delta;
};

std::vector<Int> y, length;
std::vector<int> cover;

void add(int p, int l, int r, int a, int b, int delta) {
    if (b <= l || r <= a) return;
    int mid = (l + r) / 2;
    if (a <= l && r <= b) {
        cover[p] += delta;
    } else {
        add(p * 2, l, mid, a, b, delta);
        add(p * 2 + 1, mid, r, a, b, delta);
    }
    if (cover[p] > 0) length[p] = y[r] - y[l];
    else if (r - l == 1) length[p] = 0;
    else length[p] = length[p * 2] + length[p * 2 + 1];
}

int indexOf(Int value) {
    return static_cast<int>(std::lower_bound(y.begin(), y.end(), value) - y.begin());
}

int main() {
    int n;
    std::cin >> n;
    std::vector<Event> events;
    for (int i = 0; i < n; ++i) {
        Int x1, y1, x2, y2;
        std::cin >> x1 >> y1 >> x2 >> y2;
        if (x1 == x2 || y1 == y2) continue;
        events.push_back({x1, y1, y2, 1});
        events.push_back({x2, y1, y2, -1});
        y.push_back(y1);
        y.push_back(y2);
    }
    if (events.empty()) {
        std::cout << 0 << '\n';
        return 0;
    }
    std::sort(y.begin(), y.end());
    y.erase(std::unique(y.begin(), y.end()), y.end());
    int gaps = static_cast<int>(y.size()) - 1;
    length.resize(4 * gaps + 4);
    cover.resize(4 * gaps + 4);
    std::sort(events.begin(), events.end(), [](Event a, Event b) {
        return a.x < b.x;
    });

    Int area = 0, last = events.front().x;
    for (std::size_t i = 0; i < events.size();) {
        Int x = events[i].x;
        area += (x - last) * length[1];
        while (i < events.size() && events[i].x == x) {
            Event e = events[i++];
            add(1, 0, gaps, indexOf(e.low), indexOf(e.high), e.delta);
        }
        last = x;
    }
    std::cout << area << '\n';
}
```

最多 $2n$ 个事件，排序和全部区间修改共花 $O(n\log n)$ 时间，空间 $O(n)$。总面积不超过整个坐标框的 $4\times10^{18}$，各条竖带的面积都是非负数，乘法和累计用 `long long` 都装得下。

把相同的两个矩形 $(0,0),(2,3)$ 叠在一起。覆盖次数会升到 2，竖线上的长度仍是 3，面积是 6。若把长度直接乘以覆盖次数，就会错算成 12。

从下往上扫的做法可对照 [OI Wiki 的《扫描线》](https://oi-wiki.org/geometry/scanning/)。
