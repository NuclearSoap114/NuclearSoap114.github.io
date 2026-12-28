---
public: true
title: "线段相交"
series: "算法路线 · 计算几何"
subject: "算法与竞赛"
section: "算法"
slug: "course/intersection"
order: 542
---

在横轴上画两条线段。第一条从 0 到 4，第二条从 3 到 6。它们重叠了一小段，当然算相交。把第二条向右挪两格，改成从 5 到 8，交集就没有了。

两张图里，四个端点都在同一条直线上。叉积全是 0，怎么分清这两种情况？

## 先把落在边上的端点找出来

题目问的是两条闭线段有没有公共点，只碰到端点也算。先看一个点 $P$ 和线段 $AB$。叉积为 0 时，继续确认 $P$ 的横坐标在 $A,B$ 的横坐标之间，纵坐标也在它们的纵坐标之间，两个区间都包含端点。

这两个检查为什么够用？从 $A$ 沿直线走向 $B$，只要有一个坐标在变化，就可以拿它判断是否已经超出两端。两个坐标都查一遍，竖直和水平线段也能用。若 $A=B$，两个区间都只剩一个数，只有 $P=A$ 才能通过。

开头的第一张图里，第二条的左端点 3 落在第一条上，直接回答相交。第二张图四个端点都不在另一条上。两段若共线且有重叠，把它们沿直线排成两个区间，起点较靠后的那一段，其起点一定落在另一段里。因此四个端点查完，所有共线相交都已经找到了。

## 剩下的交点必须在两段内部

让 $C,D$ 分别在直线 $AB$ 两侧，线段 $CD$ 就会穿过这条直线。可是穿过的位置会不会已经跑到 $AB$ 的延长线上？

取 $A=(0,0), B=(2,0)$，再取 $C=(4,-1), D=(4,1)$。$CD$ 从下往上穿过横轴，穿过的位置是 $(4,0)$，离线段 $AB$ 还差两格。还得反过来确认 $A,B$ 也在直线 $CD$ 两侧。

两边都严格跨过时，两条直线不平行，只有一个交点。第一组判断保证它在线段 $CD$ 内，第二组保证同一个点也在线段 $AB$ 内。

输入两行，每行依次给一条线段的两个端点 `x1 y1 x2 y2`。坐标都是绝对值不超过 $10^9$ 的整数。相交输出 `YES`，否则输出 `NO`。下面这两段有重叠，程序输出 `YES`。

```text
0 0 4 0
3 0 6 0
```

```cpp
#include <algorithm>
#include <iostream>

struct Point {
    long long x, y;
};

long long turn(Point a, Point b, Point p) {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

bool on(Point a, Point b, Point p) {
    return turn(a, b, p) == 0
        && std::min(a.x, b.x) <= p.x && p.x <= std::max(a.x, b.x)
        && std::min(a.y, b.y) <= p.y && p.y <= std::max(a.y, b.y);
}

bool opposite(long long x, long long y) {
    return (x < 0 && y > 0) || (x > 0 && y < 0);
}

int main() {
    Point a, b, c, d;
    std::cin >> a.x >> a.y >> b.x >> b.y;
    std::cin >> c.x >> c.y >> d.x >> d.y;
    bool touch = on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b);
    bool cut = opposite(turn(a, b, c), turn(a, b, d))
            && opposite(turn(c, d, a), turn(c, d, b));
    std::cout << (touch || cut ? "YES\n" : "NO\n");
}
```

一次叉积的绝对值至多 $8\times10^{18}$。两个叉积各自能放进 `long long`，把它们相乘却很容易溢出，所以 `opposite` 分开看正负。只做固定次数的判断，时间和空间都是 $O(1)$。

把第二行改成 `4 0 4 0`，第二条线段缩成了一个点。它正好是第一条的右端，仍应输出 `YES`。再往右挪一格，就要输出 `NO`。

另一种顺序是先排除外接矩形不相交的情形，见 [OI Wiki《二维计算几何基础》的快速排斥实验与跨立实验](https://oi-wiki.org/geometry/2d/#快速排斥实验与跨立实验)。
