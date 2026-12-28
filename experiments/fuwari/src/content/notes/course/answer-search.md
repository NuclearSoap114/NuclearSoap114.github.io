---
public: true
title: "二分答案"
series: "算法路线 · 基础算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/answer-search"
order: 406
---

三台打印机同时开工，各自印一张海报要 2、3、5 分钟。每台印完一张就接着印，至少要 5 张，最快几分钟能取走？

第 5 分钟，三台分别印完 2、1、1 张，还差一张。第 6 分钟，前两台同时出纸，总数从 4 跳到了 6。要是一直等到总数恰好等于 5，永远等不到。

## 先定取件时间，再数成品

把每张海报印好的时刻列出来，按时间从早到晚数，第五张对应的时刻就是答案。可题目要是改成十亿张，连第五亿张什么时候印好也得跟着算。试着只问一件事，到第 $t$ 分钟，够不够交货？

第 $i$ 台印一张花 $a_i$ 分钟，$t$ 分钟里至多做完 $\lfloor t/a_i\rfloor$ 张。各台独立工作，纸张充足，不用互相等，开机后一直印就能让每台都达到这个数。要交 $m$ 张，检查下面的式子就够了。

$$
\sum_{i=1}^n \left\lfloor\frac{t}{a_i}\right\rfloor \ge m
$$

时间越长，每台印完的张数都不会减少。把每个整数时刻的检查结果排成一排，就是前面全不够，后面全够。现在要找第一个够的时刻。没有必要真的存下这排判断结果，二分问到哪一分钟，就临时算哪一分钟。

## 最迟等到什么时候

最快那台单独印完 $m$ 张需要 $H=m\min_i a_i$ 分钟。第 $H$ 分钟一定够，答案就在 $[0,H]$ 内。样例里 $H=10$。

| 这次查第几分钟 | 三台合计 | 答案还可能在哪 |
| ---: | ---: | --- |
| 5 | 4 | $[6,10]$ |
| 8 | 7 | $[6,8]$ |
| 7 | 6 | $[6,7]$ |
| 6 | 6 | $[6,6]$ |

不够就连同更早的时间一起排除，够了就保留当前时间，继续向前找。两个端点重合时，剩下的就是最早可行时间。

第一行输入打印机数 $1\le n\le 2\times10^5$ 和需求 $1\le m\le10^9$，第二行是 $n$ 个整数，每台用时在 1 到 $10^9$ 分钟之间。输出最少的整分钟数。输入 `3 5` 和下一行 `2 3 5`，输出 `6`。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

bool enough(const std::vector<long long>& cost, long long m, long long t) {
    long long done = 0;
    for (long long minutes : cost) {
        done += t / minutes;
        if (done >= m) return true;
    }
    return false;
}

int main() {
    int n;
    long long m;
    std::cin >> n >> m;
    std::vector<long long> cost(n);
    for (long long& x : cost) std::cin >> x;

    long long fastest = *std::min_element(cost.begin(), cost.end());
    long long l = 0, r = m * fastest;
    while (l < r) {
        long long mid = l + (r - l) / 2;
        if (enough(cost, m, mid)) r = mid;
        else l = mid + 1;
    }
    std::cout << l << '\n';
}
```

`min_element` 找到最小值的位置，前面的 `*` 取出这个位置的数。上界可能达到 $10^{18}$，乘法两边都用了 `long long`。查的时间不超过 $H$，每台贡献最多 $m$ 张，合计不超过 $nm\le2\times10^{14}$。每次检查至多扫 $n$ 台，总时间 $O(n\log(H+1))$，存用时的空间是 $O(n)$。

把交货条件换成“这一分钟恰好有海报印完”，第 6 分钟有，第 7 分钟没有，第 8 分钟又有。要是查到第 7 分钟没出纸就把左边整段划掉，连第 6 分钟也给划掉了。

两种边界写法可以对照 [OI Wiki《二分》里的二分答案一节](https://oi-wiki.org/basic/binary/#二分答案)。
