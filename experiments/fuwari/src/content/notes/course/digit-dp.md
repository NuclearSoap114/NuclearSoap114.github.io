---
public: true
title: "数位 DP"
series: "算法路线 · 动态规划"
subject: "算法与竞赛"
section: "算法"
slug: "course/digit-dp"
order: 483
---

从 98 到 112，写成十进制后，相邻两位数字都不同的数有几个？98 可以，99 不行。100 里有两个 0 挨着，101 却没问题。把合格的数列出来，只有 98 和 101 到 109，一共 10 个。

若上界有十八九位，逐个检查就太慢了。试着只写前两位。上界是 112，已经写了 10，最后一格能选 1 到 9。换成前缀 09，最后一格能选 0 到 8。两边都还剩一格，恰好不能填的那个数字却变了。

## 前缀里哪些东西得留下

先记 $F(x)$ 为从 0 到 $x$ 的合格数个数，负上界的答案是 0。所求为 $F(r)-F(l-1)$。算 $F(x)$ 时，把所有数都补到和 $x$ 一样长，从高位往低位填。

相邻两位能不能一样，只要记上一位真实数字 `prev`。已经填完多少位由 `pos` 给出。还得知道前缀是不是一直贴着上界，这件事用 `tight` 记录。比如上界换成 312，前缀 31 和 21 都以 1 结尾，但 31 后面至多填到 2，21 后面却能填到 9。前缀一旦比上界小，余下无论怎么填都追不上它。

还有一种 0 容易认错。把 7 补成 `007`，开头两个 0 不能让它出局。没写过真实数字时让 `prev=10`，继续填 0 也保持 10。开始写数之后，0 就跟其他数字一样要比较和保存。于是 `100` 走到最后一格会被挡住。若整串都填了 0，恰好对应数字 0，它也合法。

## 相同的后缀问题只算一次

每次枚举本位允许的数字，按这一位分组，各组不会交叉。最后一位填完时，这串数恰好贡献 1。位置、上一位和上界限制相同，后面能填的集合就相同。代码把已经放宽上界的状态存起来，贴着上界的前缀每层只有一条，直接算即可。

输入两个整数 $0\le l\le r\le 10^{18}$，输出闭区间内的合格数个数。

```text
98 112
```

输出为

```text
10
```

```cpp
#include <iostream>
#include <string>
using namespace std;

struct Counter {
    string limit;
    long long memo[20][11]{};
    bool done[20][11]{};

    long long solve(int pos, int prev, bool tight) {
        if (pos == int(limit.size())) return 1;
        if (!tight && done[pos][prev]) return memo[pos][prev];
        int cap = tight ? limit[pos] - '0' : 9;
        long long ans = 0;
        for (int d = 0; d <= cap; ++d) {
            if (prev == d) continue;
            int next = (prev == 10 && d == 0) ? 10 : d;
            ans += solve(pos+1, next, tight && d == cap);
        }
        if (!tight) {
            done[pos][prev] = true;
            memo[pos][prev] = ans;
        }
        return ans;
    }
};

long long countTo(long long x) {
    if (x < 0) return 0;
    Counter counter;
    counter.limit = to_string(x);
    return counter.solve(0, 10, true);
}

int main() {
    long long l, r;
    cin >> l >> r;
    cout << countTo(r) - countTo(l-1) << '\n';
}
```

设上界有 $D$ 位，每层至多 11 个放宽的状态和一个贴着上界的状态，各试至多 10 个数字。时间 $O(D\times 12\times 10)$，存表和递归用 $O(D\times 11)$ 空间。每次调用 `countTo` 都新开一张表，因为相同的 `pos` 在两种总长度下，剩余位数可能不同。

试算 $[0,10]$ 和 $[100,100]$。前一个区间连同 0 在内全都合格，答案 11。后一个答案是 0。如果让开头用来补位的 0 和中间真正写下的 0 共享同一种含义，就很难同时答对。

按上界逐位分类的其他用法见 OI Wiki 的[数位 DP](https://oi-wiki.org/dp/number/)。
