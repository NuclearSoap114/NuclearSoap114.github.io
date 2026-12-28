---
public: true
title: "普通莫队"
series: "算法路线 · 区间查询"
subject: "算法与竞赛"
section: "算法"
slug: "course/mo"
order: 560
---

六张卡片的颜色依次是 `2 1 2 3 1 2`。每次圈出一段，从里面挑两张同色的卡片，有几种挑法？下标从 1 开始，一对卡片交换顺序算同一种。

第一问圈住 $[1,6]$。颜色 2 有三张，能配三对，颜色 1 还能配一对。下一问只看 $[2,4]$，三张卡片颜色都不同，答案一下从 4 掉到 0。第三问看 $[3,6]$，刚从右边删掉的两张又得加回来。

## 留一张频数表

先弄清楚每移动一格要做什么。设当前区间里颜色 $x$ 有 $c$ 张。再添一张颜色 $x$ 的卡片时，它和原来的每张同色卡各组成一对，答案增加 $c$。反过来，拿走一张只会损失包含它的那 $c-1$ 对。

所以加入时先给答案加上频数，再把频数加一。删除时把次序倒过来，先把频数减一，再从答案扣掉新频数。无论移的是左端还是右端，其他颜色组成的对数都不会变。

## 能不能换个提问顺序

所有问题预先给出，答完只要按原顺序交回结果即可。把左端点每两格分一块，同一块里的问题按右端点从小到大处理。上面三问再添一问 $[1,3]$，处理顺序就变成这样。

| 原编号 | 当前区间 | 变动 | 答案 |
| ---: | --- | --- | ---: |
| 4 | $[1,3]$ | 从空区间放入前三张 | 1 |
| 2 | $[2,4]$ | 加第 4 张，去掉第 1 张 | 0 |
| 1 | $[1,6]$ | 补回第 1 张，再加第 5、6 张 | 4 |
| 3 | $[3,6]$ | 去掉第 1、2 张 | 1 |

这就是普通莫队。代码先把区间向外扩到能盖住目标，再收掉多余的位置。哪怕两次询问完全不相交，也不会删掉还没加入的卡片。

输入首行 `n q`，随后给 $n$ 个取值在 1 到 $n$ 之间的颜色编号，再给 $q$ 个闭区间。$1\le n,q\le 10^5$，每问输出一行。

```text
6 4
2 1 2 3 1 2
1 6
2 4
3 6
1 3
```

按原顺序输出

```text
4
0
1
1
```

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>
using namespace std;

struct Query { int l, r, id; };

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n + 1), count(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    vector<Query> ask(q);
    for (int i = 0; i < q; ++i) {
        cin >> ask[i].l >> ask[i].r;
        ask[i].id = i;
    }
    int width = int(sqrt(n));
    sort(ask.begin(), ask.end(), [&](Query a, Query b) {
        int x = (a.l - 1) / width, y = (b.l - 1) / width;
        return x == y ? a.r < b.r : x < y;
    });

    vector<long long> ans(q);
    long long pairs = 0;
    auto add = [&](int i) { pairs += count[a[i]]++; };
    auto remove = [&](int i) { pairs -= --count[a[i]]; };
    int l = 1, r = 0;
    for (auto query : ask) {
        while (l > query.l) add(--l);
        while (r < query.r) add(++r);
        while (l < query.l) remove(l++);
        while (r > query.r) remove(r--);
        ans[query.id] = pairs;
    }
    for (long long value : ans) cout << value << '\n';
}
```

块长取 $\lfloor\sqrt n\rfloor$。同块内左端每次最多移动一个块长，跨块时最多移动 $n$ 格，跨块总共只有 $O(\sqrt n)$ 次。每个块里右端单调向右，算上换块时回退，总共移动 $O(n\sqrt n)$ 格。连同排序，时间为 $O(q\log(q+1)+(n+q)\sqrt n)$，空间 $O(n+q)$。同色卡片最多组成 $n(n-1)/2$ 对，答案用 `long long`。

区间里只剩一张卡时，一对都配不出来。删掉这张卡，配对数应当原样不动。若先扣旧频数，就会多扣 1，空区间的答案成了 $-1$。

离线重排和端点移动的估算见 OI Wiki [普通莫队算法](https://oi-wiki.org/misc/mo-algo/)。
