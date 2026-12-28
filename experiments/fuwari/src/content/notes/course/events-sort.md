---
public: true
title: "排序扫描与离线询问"
series: "算法路线 · 区间查询"
subject: "算法与竞赛"
section: "算法"
slug: "course/events-sort"
order: 602
---

沿路有五根标杆，高度依次是 `3 1 3 5 2`。水位到 3 时，第 1 到 4 根里有几根被完全淹没？约定水面刚好碰到杆顶也算。接着有人问，水位到 1 时，第 2 到 5 根里又有几根？

第一问数出第 1、2、3 根，共 3 根。第二问只剩第 2 根。按这个顺序在图上标记，要先淹掉一批再把几根捞出来。既然问的都是同一排标杆，能不能让水位一直升？

## 只把问题重新排队

把所有询问读完，记住原编号，按水位从低到高处理。允许把后来的问题提前计算，最后照原顺序交答案，这叫离线处理。下面把另外两问也一起排进去。

| 水位 | 新淹没的位置 | 现在的标记 | 要数的区间 | 原题号与答案 |
| ---: | --- | --- | --- | --- |
| 1 | 2 | `0 1 0 0 0` | $[2,5]$ | 第 2 问得 1 |
| 2 | 5 | `0 1 0 0 1` | $[3,5]$ | 第 3 问得 1 |
| 3 | 1、3 | `1 1 1 0 1` | $[1,4]$ 和 $[2,5]$ | 第 1、4 问各得 3 |

标杆也按高度排序，保留原位置。用指针指向第一根还没淹没的杆。回答水位 $h$ 前，依次标记高度不超过 $h$ 的杆，直到指针走完或碰到更高的杆。

之前的水位都不高于 $h$，旧标记仍然有效。新标记全都符合条件，剩下的杆又都比水位高。于是每个位置上的 1 恰好表示这根杆被淹没。用树状数组维护这排标记的前缀和，做一次减法就能数出区间内的 1。

要当心表里的两个 3。假如按表里的顺序先处理第 1 问，又只用一个 `if` 补进一根就回答，会少算一根，只得到 2。代码里两个水位为 3 的询问谁先谁后都可能。不想让答案碰运气，就用 `while` 把所有够矮的杆标完再回答。

## 排序按高度，求和按位置

输入首行 $n,q$，都在 1 到 $2\times10^5$ 之间。第二行给 $n$ 根杆的高度。再给 $q$ 行 `l r h`，$1\le l\le r\le n$，杆高和水位都是 0 到 $10^9$ 的整数。按输入顺序每行输出一个计数。

```text
5 4
3 1 3 5 2
1 4 3
2 5 1
3 5 2
2 5 3
```

输出为

```text
3
1
1
3
```

```cpp
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

struct Query {
    int l, r, h, id;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<pair<int, int>> poles(n);
    for (int i = 0; i < n; ++i) {
        cin >> poles[i].first;
        poles[i].second = i + 1;
    }
    vector<Query> ask(q);
    for (int i = 0; i < q; ++i) {
        cin >> ask[i].l >> ask[i].r >> ask[i].h;
        ask[i].id = i;
    }
    sort(poles.begin(), poles.end());
    sort(ask.begin(), ask.end(), [](const Query& a, const Query& b) {
        return a.h < b.h;
    });
    vector<int> bit(n + 1), ans(q);
    auto prefix = [&](int i) {
        int s = 0;
        for (; i > 0; i -= i & -i) s += bit[i];
        return s;
    };
    int p = 0;
    for (auto a : ask) {
        while (p < n && poles[p].first <= a.h) {
            for (int i = poles[p].second; i <= n; i += i & -i)
                ++bit[i];
            ++p;
        }
        ans[a.id] = prefix(a.r) - prefix(a.l - 1);
    }
    for (int x : ans) cout << x << '\n';
}
```

逐问数一遍最多要看 $nq$ 根杆。排序后每根入树一次，每问查两次前缀，加上排序共用 $O((n+q)\log(n+q))$ 时间、$O(n+q)$ 空间。若下一问的端点要靠上一问的答案解出来，就不能预先排好这张表。

换成水面必须没过杆顶才算，四行输出该是什么？把 `<=` 改成 `<` 后，答案依次为 1、0、0、2。

可对照 OI Wiki 的[离线算法简介](https://oi-wiki.org/misc/offline/)判断能否调换处理顺序，再看[树状数组](https://oi-wiki.org/ds/fenwick/)如何维护位置上的计数。
