---
public: true
title: "极角排序"
series: "算法路线 · 计算几何"
subject: "算法与竞赛"
section: "算法"
slug: "course/polar"
order: 550
---

站在原点，面朝横轴正方向，逆时针转一圈。三面旗子分别在 $A=(1,0),B=(-1,1),C=(-1,-1)$。按看到的先后把它们排好，应该是 $A,B,C$。

既然叉积为正表示左转，能不能把“从甲转向乙是左转”直接交给 `std::sort` 当比较规则？

算一下，$A\times B=1$，$B\times C=2$，$C\times A=1$。这个规则会要求 $A$ 在 $B$ 前、$B$ 在 $C$ 前、$C$ 又在 $A$ 前。最后一次左转绕过了出发方向，已经转到了下一圈。

## 从哪里把一圈切开

从横轴正方向量起的逆时针转角，叫作极角。把一圈分成两个半圈，先排角度在 $[0,\pi)$ 内的点，再排 $[\pi,2\pi)$ 内的点。横轴正向归前半圈，负向归后半圈。写成坐标判断，前半圈就是 $y\gt0$，或 $y=0$ 且 $x\gt0$。

同一半圈里的两个方向相差严格不到半圈。若第二个方向的角度较大，从第一个方向转到它一定是左转，叉积为正。角度较小则为负。若叉积为 0，两个方向只能相同，因为相反方向已经分到不同半圈。这样每次比较都和真实角度的先后顺序一致，就不会出现刚才的循环。

## 一条射线上有好几面旗子

同一个方向，先报离原点近的。坐标也相同，就按输入编号从小到大报。原点本身没有方向，题目另约定放在所有有方向的点之前，多个原点也按编号排。

第一行输入 $1\le n\le2\times10^5$，随后 $n$ 行每行给一对绝对值不超过 $10^9$ 的整数坐标。按上述顺序输出编号，编号从 1 开始。试着在纸上圈出前半圈的点。

```text
7
-1 0
0 -1
2 0
0 1
1 0
0 0
1 0
```

6 号在原点，最先报。横轴正向有 5、7、3 号，先报两个重合的近点，再报远点，接着报正上方的 4 号。后半圈从横轴负向的 1 号开始，最后是正下方的 2 号。输出 `6 5 7 3 4 1 2`。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

struct Flag {
    long long x, y;
    int id;
};

int group(Flag p) {
    if (p.x == 0 && p.y == 0) return 0;
    if (p.y > 0 || (p.y == 0 && p.x > 0)) return 1;
    return 2;
}

bool before(Flag a, Flag b) {
    int ga = group(a), gb = group(b);
    if (ga != gb) return ga < gb;
    long long cross = a.x * b.y - a.y * b.x;
    if (cross != 0) return cross > 0;
    long long da = a.x * a.x + a.y * a.y;
    long long db = b.x * b.x + b.y * b.y;
    if (da != db) return da < db;
    return a.id < b.id;
}

int main() {
    int n;
    std::cin >> n;
    std::vector<Flag> flags(n);
    for (int i = 0; i < n; ++i) {
        std::cin >> flags[i].x >> flags[i].y;
        flags[i].id = i + 1;
    }
    std::sort(flags.begin(), flags.end(), before);
    for (int i = 0; i < n; ++i) {
        if (i > 0) std::cout << ' ';
        std::cout << flags[i].id;
    }
    std::cout << '\n';
}
```

每次比较只做固定次数的整数运算。向量从原点出发，叉积的绝对值和距离平方都至多 $2\times10^{18}$。排序时间 $O(n\log n)$，存点占 $O(n)$ 空间。只比较同一射线上的距离时，比较平方就够了。

把横轴上的点都放进前半圈试试。$(2,0)$ 和 $(-1,0)$ 叉积为 0，按距离会把负向排在正向前面。它们明明隔着半圈，这就是两条半轴要分开归类的原因。

沿极角的先后顺序扫描其他点的应用，可看 [OI Wiki《二维计算几何基础》的极角序一节](https://oi-wiki.org/geometry/2d/#极角序)。
