---
public: true
title: "平面最近点对"
series: "算法路线 · 计算几何"
subject: "算法与竞赛"
section: "算法"
slug: "course/closest"
order: 547
---

格纸上有四个点 $(0,0),(2,4),(3,3),(7,0)$。按横坐标从中间分成两组，左边两个点的距离平方是 20，右边两个是 25。取较小的 20 就结束了吗？

把两组靠中间的点连起来，横、纵方向各差一格，距离平方只有 2。只在两组内部找最近点对，会把这条跨过分界的线段丢掉。

## 离分界太远的点不用再看

把所有点按横坐标排序，对半分开，在两半里递归求最近距离。两边答案的较小值记作 $d$。用右半第一个点的横坐标 $X$ 画竖线。即使有好几个点的横坐标相同，也按排序后的位置分组，左组满足 $x\le X$，右组满足 $x\ge X$。

想找比 $d$ 更近的跨组点对，两个点离竖线都得小于 $d$，否则光横向距离就不够近。只留下竖线左右各宽 $d$ 的带子。再按纵坐标从小到大看，每遇到一个点，只跟前面纵坐标相差小于 $d$ 的点比。

带子里可能有十万个点，为什么这个循环不会重新变成两两比较？

## 看当前点下面那一小块

算上当前点，要看的范围宽 $2d$、高 $d$。按原先分组，左组的点都在左半块，右组的点都在右半块。每半块是一个边长为 $d$ 的正方形，再各自切成四个小正方形。

一个小格的对角线长 $d/\sqrt{2}$，比 $d$ 小。同组两点若同时落在一个小格里，就和这一组已经求出的最近距离矛盾。格线上的点固定归一格，分界线上的点按原组算。于是左右合计最多八个点，扣掉当前点，至多还要算七次点对距离。若 $d=0$，已经有重合的点，答案不可能再小。

## 返回以前，把这一段按纵坐标排好

只有两三个点时，直接算完所有点对距离，再按纵坐标排序就行。若大区间也在每层重新排序，时间会涨到 $O(n\log^2 n)$。让子问题算完时顺便把自己那一段按纵坐标排好，父层就能用一次归并得到整条带子需要的顺序。分界横坐标必须在递归前记下来，否则回来时中间那一格已经换了人。

第一行输入点数 $2\le n\le2\times10^5$，随后每行两个绝对值不超过 $10^9$ 的整数坐标，允许重复。输出不同编号的点之间最小的距离平方。下例输出 `2`。

```text
4
0 0
2 4
3 3
7 0
```

```cpp
#include <algorithm>
#include <iostream>
#include <limits>
#include <vector>

struct Point {
    long long x, y;
};

std::vector<Point> p, temp;

long long sq(long long x) { return x * x; }

long long dist(Point a, Point b) {
    return sq(a.x - b.x) + sq(a.y - b.y);
}

bool byY(Point a, Point b) { return a.y < b.y; }

long long closest(int l, int r) {
    if (r - l <= 3) {
        long long best = std::numeric_limits<long long>::max();
        for (int i = l; i < r; ++i)
            for (int j = l; j < i; ++j)
                best = std::min(best, dist(p[i], p[j]));
        std::sort(p.begin() + l, p.begin() + r, byY);
        return best;
    }

    int mid = l + (r - l) / 2;
    long long x = p[mid].x;
    long long left = closest(l, mid);
    long long right = closest(mid, r);
    long long best = std::min(left, right);
    std::merge(p.begin() + l, p.begin() + mid, p.begin() + mid,
               p.begin() + r, temp.begin() + l, byY);
    std::copy(temp.begin() + l, temp.begin() + r, p.begin() + l);

    int size = 0;
    for (int i = l; i < r; ++i) {
        if (sq(p[i].x - x) >= best) continue;
        for (int j = size - 1; j >= 0; --j) {
            if (sq(p[i].y - temp[j].y) >= best) break;
            best = std::min(best, dist(p[i], temp[j]));
        }
        temp[size++] = p[i];
    }
    return best;
}

int main() {
    int n;
    std::cin >> n;
    p.resize(n);
    temp.resize(n);
    for (auto& v : p) std::cin >> v.x >> v.y;
    std::sort(p.begin(), p.end(), [](Point a, Point b) {
        return a.x < b.x || (a.x == b.x && a.y < b.y);
    });
    std::cout << closest(0, n) << '\n';
}
```

归并结果已经拷回 `p`，所以可以从 `temp[0]` 开始重新存带内的点。程序全程比较平方，最大为 $8\times10^{18}$。找到更小的 `best` 后，筛选条件跟着收紧。先前被排除的点连旧答案都改进不了，也不会改进新答案。

每层归并与扫描总共 $O(n)$，初始排序和整棵递归合计 $O(n\log n)$ 时间。数组占 $O(n)$ 空间，调用栈占 $O(\log n)$。

试把四点改成 $(2,0),(2,3),(2,3),(2,8)$。两个重合点恰好分到两边，答案为 0。若按坐标把重复点直接删掉，就变成了另一道题。

分治时如何限制带内候选个数，见 [OI Wiki 的《平面最近点对》](https://oi-wiki.org/geometry/nearest-points/)。
