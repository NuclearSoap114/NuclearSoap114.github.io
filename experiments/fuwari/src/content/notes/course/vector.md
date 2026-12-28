---
public: true
title: "向量、点积与投影"
series: "算法路线 · 计算几何"
subject: "算法与竞赛"
section: "算法"
slug: "course/vector"
order: 540
---

在格纸上连起 $A=(0,0)$ 和 $B=(4,2)$。从 $P=(2,2)$ 走到这段路上，能不能比走到中点 $(2,1)$ 更近？

中点离 $P$ 正好 1 格。把落脚处顺着路再往右挪一点，到 $(2.4,1.2)$，距离的平方变成 $0.4^2+0.8^2=0.8$。再往前走，距离还会继续变小吗？

## 用一个数指定落脚处

从 $A$ 走到 $B$，横着走 4 格，竖着走 2 格。把这个位移写成向量 $u=B-A=(4,2)$。从 $A$ 出发，只走这段位移的 $t$ 倍，就到 $A+tu$。取 $t=0$ 在起点，取 $t=1$ 在终点，中间所有位置恰好对应 $0\le t\le1$。

再记 $v=P-A$。从落脚处回到 $P$ 的位移是 $v-tu$。按勾股定理，距离的平方等于横、纵分量分别平方再相加。把括号展开，会反复遇到横分量相乘、纵分量相乘再求和的运算。这个量叫点积，记作 $u\cdot v=u_xv_x+u_yv_y$。特别地，$u\cdot u$ 就是长度的平方。

令 $L=u\cdot u$，$s=u\cdot v$，则距离平方为

$$
(v-tu)\cdot(v-tu)=v\cdot v-2st+Lt^2.
$$

只要 $A,B$ 不重合，$L$ 就是正数。把含 $t$ 的部分配成平方，得到

$$
L(t-s/L)^2+v\cdot v-s^2/L.
$$

在整条直线上，取 $t=s/L$，第一项恰好变成 0。样例里 $L=20,s=12$，所以 $t=3/5$，刚才试的 $(2.4,1.2)$ 已经是最近点。

这也是平常作垂线得到的投影点。把从它指向 $P$ 的向量记作 $w=v-tu$，代入上式的 $t$，得到 $u\cdot w=s-tL=0$。这意味着 $|u-w|^2=|u|^2+|w|^2$。若 $w$ 不为零，按勾股定理的逆定理，两条方向正好垂直。若 $w$ 为零，$P$ 自己就在直线上。

## 垂足落在线段外怎么办

第一项只看 $t$ 离 $s/L$ 多远。若 $s\le0$，允许的参数里 0 最近，直接走到 $A$。若 $s\ge L$，就走到 $B$。若 $L=0$，整条线段只有一个点，先处理它，免得除以 0。

输入一行 `Ax Ay Bx By Px Py`，坐标都是绝对值不超过 $10^4$ 的整数。输出点到闭线段的最短距离的平方，写成最简分数，整数也保留分母 1。输入 `0 0 4 2 2 2`，输出 `4/5`。

```cpp
#include <iostream>
#include <numeric>

struct Point {
    long long x, y;
};

Point sub(Point a, Point b) {
    return {a.x - b.x, a.y - b.y};
}

long long dot(Point a, Point b) {
    return a.x * b.x + a.y * b.y;
}

int main() {
    Point a, b, p;
    std::cin >> a.x >> a.y >> b.x >> b.y >> p.x >> p.y;
    Point u = sub(b, a), v = sub(p, a);
    long long length2 = dot(u, u), s = dot(u, v);
    long long num, den = 1;
    if (length2 == 0 || s <= 0) {
        num = dot(v, v);
    } else if (s >= length2) {
        Point w = sub(p, b);
        num = dot(w, w);
    } else {
        num = dot(v, v) * length2 - s * s;
        den = length2;
    }
    long long g = std::gcd(num, den);
    std::cout << num / g << '/' << den / g << '\n';
}
```

垂足在两端之间时，把 $v\cdot v-s^2/L$ 通分，分子是 $(v\cdot v)L-s^2$。点积的绝对值至多 $8\times10^8$，分子里每个乘积至多 $6.4\times10^{17}$，用 `long long` 足够。几何判断只需常数次运算，最后用最大公约数约分，欧几里得算法需要 $O(\log(L+2))$ 次取余，额外空间 $O(1)$。

把 $P$ 挪到 $(6,3)$。它就在延长线上，点到直线的距离是 0。点到线段的最近距离却要从 $B$ 开始算，程序应当输出 `5/1`。

坐标与位移的关系见 [OI Wiki 的《向量》](https://oi-wiki.org/math/linear-algebra/vector/)，点积与投影的关系见 [CP-Algorithms 的 Dot product](https://cp-algorithms.com/geometry/basic-geometry.html#dot-product)。
