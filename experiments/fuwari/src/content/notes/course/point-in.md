---
public: true
title: "点与多边形的位置关系"
series: "算法路线 · 计算几何"
subject: "算法与竞赛"
section: "算法"
slug: "course/point-in"
order: 544
---

把 $(0,0),(4,0),(6,2),(4,4),(0,4)$ 依次连起来，再走回起点，像一个朝右的箭头。点 $P=(2,2)$ 在里面。从它向右画一条水平射线，恰好穿过箭头尖 $(6,2)$。上下两条斜边都接到这个顶点，算穿过一次还是两次？

## 先看点在不在边上

给一个不自交的简单多边形。若点在线段上，包括顶点，直接回答 `BORDER`。余下的点，从它往右一直走，最后一定在多边形外。每真正穿过一次边界，所在的一侧就换一次。穿过奇数次说明出发时在里面，偶数次就在外面。

麻烦在于“碰到”和“穿过”不总是一回事。碰到箭头尖，上下两条边分居射线两侧，确实从内部穿到了外部。若只擦过某个尖角，两条边都在射线上方，进出状态就没变。

## 碰到顶点时，为什么只算下端点

设边的两端为 $A,B$。只在一个端点严格高于射线、另一个不高于射线时，才考虑这条边。也就是让每条非水平边管住自己的下端点，放掉上端点。

- 射线穿过箭头尖。下面的斜边在这里结束，不算。上面的斜边从这里开始，算一次。
- 如果两条边都从这个顶点向上走，会算两次。如果都向下走，会算零次。两种都不改变奇偶性。
- 水平边的两个端点等高，直接跳过。可以想象把射线往上挪极小的一点。查询点已经确认不在边界上，挪得足够小不会改变它的内外关系，邻接的斜边仍按同一条规则计数。

即使高度对得上，交点也可能落在左边。设交点横坐标为 $x_*$，把边上两点之间的横向变化按高度分摊，可得

$$
x_*-P_x=\frac{(B_x-A_x)(P_y-A_y)-(B_y-A_y)(P_x-A_x)}{B_y-A_y}.
$$

分子是叉积 $(B-A)\times(P-A)$，分母不会为零。只要二者同号，交点就在右边。边界已经单独处理，完全不需要浮点除法。

## 一圈里只记奇偶

第一行输入顶点数 $n$ 和询问数 $q$，$3\le n\le10^5$，$1\le q\le10^5$，$nq\le2\times10^7$。先输入 $n$ 个按边界排列的顶点，再输入 $q$ 个查询点，每点一行，整数坐标绝对值不超过 $10^9$。首点不重复输入。每行输出 `IN`、`OUT` 或 `BORDER`。下例依次输出 `IN`、`BORDER`、`OUT`、`BORDER`、`OUT`。

```text
5 5
0 0
4 0
6 2
4 4
0 4
2 2
6 2
7 2
2 0
-1 4
```

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

struct Point {
    long long x, y;
};

const char* locate(const std::vector<Point>& poly, Point p) {
    bool inside = false;
    Point a = poly.back();
    for (Point b : poly) {
        long long turn = (b.x - a.x) * (p.y - a.y)
                       - (b.y - a.y) * (p.x - a.x);
        if (turn == 0 && std::min(a.x, b.x) <= p.x && p.x <= std::max(a.x, b.x)
                      && std::min(a.y, b.y) <= p.y && p.y <= std::max(a.y, b.y)) {
            return "BORDER";
        }
        bool crosses = (a.y > p.y) != (b.y > p.y);
        if (crosses && ((turn > 0) == (b.y > a.y))) inside = !inside;
        a = b;
    }
    return inside ? "IN" : "OUT";
}

int main() {
    int n, q;
    std::cin >> n >> q;
    std::vector<Point> poly(n);
    for (auto& v : poly) std::cin >> v.x >> v.y;
    while (q--) {
        Point p;
        std::cin >> p.x >> p.y;
        std::cout << locate(poly, p) << '\n';
    }
}
```

每个查询至多看 $n$ 条边，总时间 $O(nq)$，存图形的空间 $O(n)$。叉积绝对值至多 $8\times10^{18}$，只比符号，不再乘上分母。

再查 $(-1,2)$。向右先穿过左侧竖边，再穿过箭头尖，共两次，答案是 `OUT`。如果在尖上算了两次，就会把这个外面的点错判成里面。

奇偶判定的依据可看 [OI Wiki《二维计算几何基础》的点与多边形一节](https://oi-wiki.org/geometry/2d/#判断一点是否在多边形内部)。
