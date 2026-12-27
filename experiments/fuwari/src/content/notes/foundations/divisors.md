---
public: true
title: "约数与质因子"
series: "基础补记"
subject: "算法与竞赛"
section: "算法"
slug: "foundations/divisors"
order: 311
---

把 $12$ 的约数从小到大写一遍。

$$
1,\ 2,\ 3,\ 4,\ 6,\ 12
$$

怎么保证没漏掉一个？把 $12$ 拆成 $2^2\cdot 3$。约数里只能出现这两种质因子，$2$ 的指数有 $0,1,2$ 三个选项，$3$ 的指数有 $0,1$ 两个选项。共 $3\times2=6$ 种，正好对上。

## 试除到哪里停

若 $x=ab$ 且 $1<a\le b$，就有 $a^2\le x$。每除掉一个因子，剩下的 $x$ 也在变小。循环结束时若还剩一个大于 1 的数，它自己就是质数。

```cpp
// x 是正整数，返回不同质因子及各自的指数。
std::vector<std::pair<long long, int>> factor(long long x) {
    std::vector<std::pair<long long, int>> ans;
    for (long long p = 2; p <= x / p; ++p) {
        if (x % p) continue;
        int e = 0;
        do {
            x /= p;
            ++e;
        } while (x % p == 0);
        ans.push_back({p, e});
    }
    if (x > 1) ans.push_back({x, 1});
    return ans;
}
```

`p <= x / p` 避开了 `p * p` 的溢出。输入 1 时返回空表，约数个数按空积算，仍有一个约数 1。试除最坏要试到 $\sqrt x$，适合数值不太大的单次查询。

## 哪些地方可以扔掉指数

找 $1$ 到 $12$ 里跟 $12$ 互质的数，只要划掉 $2$ 或 $3$ 的倍数。已经划过 $2$ 的倍数，就不用再单独划一次 $4$ 的倍数了。

两种倍数重合在 $6$ 的倍数上，最后留下 $12-6-4+2=4$ 个。手数是 $1,5,7,11$。

这里用到了不同的质因子。换成求约数个数，或者判断是否有平方因子，指数就得留着。莫比乌斯函数 $\mu$ 就用到了这个区别。$n$ 含平方质因子时取 0，否则按不同质因子个数 $k$ 取 $(-1)^k$。因此 $\mu(6)=1$，而 $\mu(12)=0$。

参考 [CP-Algorithms 的约数个数推导](https://cp-algorithms.com/algebra/divisors.html)。
