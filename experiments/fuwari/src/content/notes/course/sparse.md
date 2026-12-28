---
public: true
title: "ST 表与区间最值"
series: "算法路线 · 区间查询"
subject: "算法与竞赛"
section: "算法"
slug: "course/sparse"
order: 425
---

七天的记录是 `8 4 7 1 9 3 6`。要查第 2 到第 7 天最高值与最低值的差，手里却只有每连续四天的最高和最低记录。能凑出恰好六天的答案吗？

取 $[2,5]$ 和 $[4,7]$。第一段是 `4 7 1 9`，第二段是 `1 9 3 6`。两段都报最低 1、最高 9，差就是 8。最要紧的 1 和 9 恰巧各算了两遍，答案照样没变。

## 两段往中间靠，差多少才能碰上

如果查的是和，直接加两段会多算 $1+9$。取最大值却满足 $\max(x,x)=x$，最小值也一样。只要覆盖住所有位置、又别伸到区间外面，就可以放心重叠。一个值跟自己合并仍得到自己，这种性质叫幂等性。

多次查询一份不再改动的记录，事先存哪些长度合适？只存四天，查三天就长了，查九天又要拼第三段。改存长度为 $1,2,4,8,\ldots$ 的段，每种长度把所有合法起点都存下。

要查 $[l,r]$，长度 $m=r-l+1$。取不超过 $m$ 的最大二次幂 $w=2^j$，有 $w\le m<2w$。左段 $[l,l+w-1]$ 和右段 $[r-w+1,r]$ 都装得下，长度加起来又超过 $m$，中间就不会漏。恰好 $m=w$ 时，两段完全一样。

## 长度翻倍，起点挪半段

`st[j][i]` 记从 $i$ 开始、长 $2^j$ 的最低和最高值。第一层直接填原数，往上每段拆成相邻两半，右半段从 $i+2^{j-1}$ 开始。较短的两段都有了记录，各取一次较小和较大值，就得到上一层。这张按长度翻倍填的表叫 ST 表。

第一行读 $n,q$，都在 $1$ 到 $10^5$ 之间。第二行给 $n$ 个绝对值不超过 $10^9$ 的整数。后面 $q$ 行各给 $1\le l\le r\le n$，每行输出一个差值。

```text
7 3
8 4 7 1 9 3 6
2 7
1 3
4 4
```

对应的输出为

```text
8
4
0
```

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

struct Range {
    int low, high;
};

Range combine(Range a, Range b) {
    return {min(a.low, b.low), max(a.high, b.high)};
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> lg(n + 1);
    for (int i = 2; i <= n; ++i) lg[i] = lg[i / 2] + 1;
    vector<vector<Range>> st(lg[n] + 1, vector<Range>(n + 1));
    for (int i = 1; i <= n; ++i) {
        int x;
        cin >> x;
        st[0][i] = {x, x};
    }
    for (int j = 1; j <= lg[n]; ++j) {
        int half = 1 << (j - 1);
        for (int i = 1; i + 2 * half - 1 <= n; ++i)
            st[j][i] = combine(st[j-1][i], st[j-1][i+half]);
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        int j = lg[r - l + 1], w = 1 << j;
        Range t = combine(st[j][l], st[j][r - w + 1]);
        cout << t.high - t.low << '\n';
    }
}
```

`lg[m]` 提前存好 $\lfloor\log_2 m\rfloor$。正整数除以 2 取整会去掉二进制的最后一位，因此从 `lg[1]=0` 往后推即可。共 $1+\lfloor\log_2 n\rfloor$ 层，每层至多 $n$ 个起点，建表时间和空间均为 $O(n\log(n+1))$，每次查询只看两格，花 $O(1)$ 时间。

这张表适合原数组固定的情况。改动中间一个数，光是包含它的某一种长度的段，就可能有线性多个要重算。

还能顺便统计最高值出现几次吗？开头的两段各有一个 9，若把次数相加，就会把第 5 天算成两天。换成统计次数时，要重新检查重叠的那一截。

关于哪些运算能这样合并，可看 OI Wiki 的 [ST 表](https://oi-wiki.org/ds/sparse-table/)。
