---
public: true
title: "二进制快速幂"
series: "基础补记"
subject: "算法与竞赛"
section: "算法"
slug: "foundations/power"
order: 302
---

把 $2^{13}$ 对 $17$ 取模，算到 $2^4$ 的时候就很轻松了。因为 $2^4=16\equiv -1\pmod{17}$，再平方一次就是 $1$。

指数 $13$ 写成二进制是 $1101$，对应 $8+4+1$。所以只用乘三项。

$$
2^{13}=2^8\cdot 2^4\cdot 2^1\equiv 1\cdot(-1)\cdot 2\equiv 15\pmod {17}.
$$

中间的 $2^2$ 虽然没乘进答案，还是得算。不经过它，下一轮就拿不到 $2^4$。

## 这几行代码里谁在变

`a` 装的是当前位对应的幂。`n` 每次右移一位，`a` 跟着平方。最低位是 1，才把这一份乘进 `ans`。

```cpp
// n >= 0，1 <= mod <= 2^31 - 1
long long power(long long a, unsigned long long n, int mod) {
    a = (a % mod + mod) % mod;
    long long ans = 1 % mod;
    while (n) {
        if (n & 1) ans = ans * a % mod;
        a = a * a % mod;
        n >>= 1;
    }
    return ans;
}
```

用上面的数走一遍，表里是每轮刚开始时的值。

|剩余指数|当前的幂|累乘结果|
|---:|---:|---:|
|13|2|1|
|6|4|2|
|3|16|2|
|1|1|15|
|0|1|15|

每一行都满足 $\text{ans}\cdot a^n\equiv 2^{13}\pmod{17}$。这一轮剩余的指数 $n$ 是奇数时，先分出一个 $a$，剩下的偶数次幂就能两两合并。到 $n=0$，答案只剩 `ans`。

初值写 `1 % mod` 有个很小的好处，指数是 0、模数是 1 时也会返回 0。模数如果能大到 $10^{18}$，上面的乘法就可能先溢出，得换更宽的中间类型。

每轮把指数右移一位。正整数 $n$ 有几位二进制，就循环几轮，一共 $\lfloor\log_2 n\rfloor+1$ 轮。

## 从第一列走到第 n 列，要乘几次矩阵

指数的拆法完全不变。平方和累乘换成矩阵乘法，初值换成单位矩阵。只要同一个底反复相乘，就能利用结合律把相邻的两段拼起来。不同的矩阵仍要照原来的顺序乘。

把答案写成 $T^{n-1}$ 还是 $T^n$，要数清楚做了几次转移。第一列已知，走到第 $n$ 列，只走了 $n-1$ 步。

参考 [CP-Algorithms 的 Binary Exponentiation](https://cp-algorithms.com/algebra/binary-exp.html)。
