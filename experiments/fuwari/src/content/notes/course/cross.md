---
public: true
title: "叉积与转向"
series: "算法路线 · 计算几何"
subject: "算法与竞赛"
section: "算法"
slug: "course/cross"
order: 541
---

在格纸上标出 $A=(1,1)$、$B=(5,2)$、$C=(3,4)$。从 $A$ 走向 $B$，到了 $B$ 再转向 $C$，这是向左拐还是向右拐？

看图能说出向左。要是把路转到竖直方向，再拿两个斜率比较，分母就可能为 0。方向还会颠倒，同一条水平路，朝东走时北边是左手边，朝西走时北边却成了右手边。

## 把朝向转到左手边

约定横轴向右、纵轴向上。把前进方向记作 $u=B-A=(4,1)$。原来向右 4 格、向上 1 格，逆时针转九十度后就变成向上 4 格、向左 1 格。左手指着的方向是 $(-1,4)$。

先假定 $A,B$ 是不同的点。把 $u=(u_x,u_y)$ 左转九十度，得到 $w=(-u_y,u_x)$。用 $v=C-A$ 和 $w$ 做点积，就能看出 $v$ 在左手方向上的投影是正还是负。把这个点积按坐标展开就得到下面的式子。

$$
w\cdot v=u_xv_y-u_yv_x.
$$

右边这个数常叫二维叉积，记作 $u\times v$。它为正表示 $C$ 在左边，为负表示在右边，为零表示三点共线。样例里 $v=(2,3)$，所以 $4\times3-1\times2=10$，确实是左转。

明明从 $B$ 才开始拐弯，用的却是 $C-A$。换成 $C-B$ 会怎样？这两个向量相差一段 $u$。因为 $w$ 和 $u$ 垂直，沿前进方向平移不会改变左手方向上的投影，两种算法正好相同。

## 这个 10 还量出了什么

$w$ 和 $u$ 一样长。把 $w$ 除以自己的长度，就得到了朝左的单位向量。用 $v$ 和这个单位向量做点积，所得的 $\frac{w\cdot v}{|w|}$ 就是向左的有向投影长度。投影长度的绝对值正是从 $C$ 向直线 $AB$ 作垂线的高，所以叉积的绝对值等于底乘高，恰好是三角形面积的两倍。样例中的三角形面积是 5。

输入一行 `Ax Ay Bx By Cx Cy`，都是绝对值不超过 $10^9$ 的整数。输出 `LEFT`、`RIGHT` 或 `LINE` 和两倍面积。若 $A=B$，没有前进方向，另输出 `DEGENERATE 0`。输入 `1 1 5 2 3 4`，输出 `LEFT 10`。

```cpp
#include <iostream>

int main() {
    long long ax, ay, bx, by, cx, cy;
    std::cin >> ax >> ay >> bx >> by >> cx >> cy;
    long long ux = bx - ax, uy = by - ay;
    long long vx = cx - ax, vy = cy - ay;
    long long area = ux * vy - uy * vx;
    if (ux == 0 && uy == 0) std::cout << "DEGENERATE 0\n";
    else if (area > 0) std::cout << "LEFT " << area << '\n';
    else if (area < 0) std::cout << "RIGHT " << -area << '\n';
    else std::cout << "LINE 0\n";
}
```

先做坐标差，再相乘。每个差的绝对值最多 $2\times10^9$，两个乘积相减，绝对值至多 $8\times10^{18}$。从读入起就用 `long long`，时间和空间都是 $O(1)$。

调换样例的 $A,B$，输出应变成 `RIGHT 10`。再把 $C$ 放到 $(9,3)$，它在线段之外，叉积仍为 0。想知道它是否落在两端之间，还要检查坐标范围。

方向约定可对照 [OI Wiki《二维计算几何基础》的直线侧别判断](https://oi-wiki.org/geometry/2d/#判断一个点在直线的哪边)，叉积的几何意义见 [CP-Algorithms 的 Cross product](https://cp-algorithms.com/geometry/basic-geometry.html#cross-product)。
