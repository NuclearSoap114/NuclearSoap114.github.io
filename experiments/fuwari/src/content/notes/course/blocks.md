---
public: true
title: "分块与区间计数"
series: "算法路线 · 区间查询"
subject: "算法与竞赛"
section: "算法"
slug: "course/blocks"
order: 428
---

给一排数 `6 2 5 7 4 7 3 9 1 8`，问第 2 到第 8 项里有几个数至少是 5。把第 6 项改成 $-1$ 再问一次。这两次只差一个位置，还得从头挨个比较吗？

把整排数排好序，二分一下就能数出有几个数够大，可第 2 到第 8 项跑散了。试着把排序范围缩小，每三格一块，另外留一份按原位置排列的数组。

| 位置 | 原来的次序 | 排序的副本 |
| --- | --- | --- |
| 1 到 3 | 6 2 5 | 2 5 6 |
| 4 到 6 | 7 4 7 | 4 7 7 |
| 7 到 9 | 3 9 1 | 1 3 9 |
| 10 | 8 | 8 |

## 哪几格必须看原顺序

左端只查 2、3 两格，按原数组数出一个 5。若用排序后的第 2、3 格，连范围外的 6 也会算进去。右端只查 7、8 两格，数出一个 9。

中间整块都在范围内，随便怎么排列，合格的总数不变。对 `4 7 7` 二分找到第一个不小于 5 的位置，从这里到末尾有两个数。总数就是 $1+2+1=4$。现在把第 6 项改成 $-1$，只重排中间块，得到 `-1 4 7`，答案降到 3。

查询时让左端点往右走。如果正处在块首且接下来的一整块都落在范围内，就二分后跨一块。其余情况只算当前一格。每步跳过的恰好是本步数过的位置，连左右端都落在同一块的情况也能处理。

## 一块留多长

设块长为 $B$。零散部分只会出现在两端，共至多 $2B$ 个数。完整的块至多 $n/B$ 个，每个二分用 $O(\log(B+1))$ 时间。若只留一大块，很多查询又得逐格扫。若每格各占一块，则每次都要访问许多块。这里取 $B=\lfloor\sqrt n\rfloor$，让零散格数和块数都在根号量级。

输入 $n,q$ 均在 $1$ 到 $5\times10^4$ 之间，第二行给出 $n$ 个整数。接着 $q$ 行，`C i x` 把第 $i$ 项改成 $x$，`Q l r x` 输出闭区间 $[l,r]$ 中大于等于 $x$ 的个数。位置从 1 编号，区间合法非空，数值和门槛的绝对值至多 $10^9$。

```text
10 5
6 2 5 7 4 7 3 9 1 8
Q 2 8 5
C 6 -1
Q 2 8 5
Q 4 6 7
Q 10 10 8
```

输出为

```text
4
3
1
1
```

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (int& v : a) cin >> v;
    int B = int(sqrt(n));
    int count = (n + B - 1) / B;
    vector<vector<int>> sorted(count);
    auto rebuild = [&](int b) {
        int first = b * B, last = min(n, first + B);
        auto& s = sorted[b];
        s.assign(a.begin() + first, a.begin() + last);
        sort(s.begin(), s.end());
    };
    for (int b = 0; b < count; ++b) rebuild(b);
    while (q--) {
        char op;
        cin >> op;
        if (op == 'C') {
            int i, x;
            cin >> i >> x;
            a[i-1] = x;
            rebuild((i-1) / B);
        } else {
            int l, r, x;
            cin >> l >> r >> x;
            int ans = 0;
            --l;
            while (l < r) {
                if (l % B == 0 && l + B <= r) {
                    const auto& s = sorted[l / B];
                    ans += int(s.end() - lower_bound(s.begin(), s.end(), x));
                    l += B;
                } else {
                    ans += a[l] >= x;
                    ++l;
                }
            }
            cout << ans << '\n';
        }
    }
}
```

程序把输入的闭区间转成从 0 开始的左闭右开区间，所以只给 $l$ 减一。尾块不足 $B$ 格时逐项处理。建表用 $O(n\log(B+1))$ 时间，改一次重排一块花 $O(B\log(B+1))$ 时间，查一次花 $O(B+(n/B)\log(B+1))$ 时间，空间 $O(n)$。

在样例的修改之前，单查第 4 到第 6 项有几个数至少为 7。如果把 `lower_bound` 写成 `upper_bound`，两个等于 7 的数都会被越过，答案从 2 变成 0。

按操作代价调整块长的例子见 OI Wiki 的[分块思想](https://oi-wiki.org/ds/decompose/)。
