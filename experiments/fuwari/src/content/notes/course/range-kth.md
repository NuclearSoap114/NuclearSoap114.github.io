---
public: true
title: "整体二分求区间第 k 小"
series: "算法路线 · 进阶技巧"
subject: "算法与竞赛"
section: "算法"
slug: "course/range-kth"
order: 603
---

在 `6 1 4 4 9 2` 里找前五项的第 4 小，再找第 2 到第 4 项的第 2 小。两段各抄一份排好序，就能读出 6 和 4。

两问重叠的那一截，刚排过一遍又得重排。要是有十万段，每段都占大半个数组，数组也有十万项时，光抄写就要抄几十亿个数。干脆把整个数组只排一次，让这两问一起排除一半候选。

## 两个 4 从中间分开

给每个数贴上原位置，按值从小到大排，同值按位置排。

| 排序后的名次 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 数值 | 1 | 2 | 4 | 4 | 6 | 9 |
| 原位置 | 2 | 6 | 3 | 4 | 1 | 5 |

左半张表里有三个数。在树状数组里给原位置 2、6、3 各加 1。现在两问都能用同一排标记来数。

- 第一问的区间 $[1,5]$ 里亮了 2 和 3。前两名已被它们占去，第 4 小应该在右边找第 $4-2=2$ 小。
- 第二问的区间 $[2,4]$ 也亮了两处。它要找的恰好是第 2 小，留在左边，名次不动。

重复值可以拆开，因为每次出现都单占一个名次。无论哪段，取出原位置落在其中的那些列，仍然从小到大排列。两边即使相等，左边那次出现也排在前面。

## 递归前先把灯关掉

每次调用都拿到一段已排序的列和一批询问。对每一问，$k$ 表示只在这段列里、只看原位置合格的数时要找的名次。左半段有 $c$ 个合格数，它们正好是前 $c$ 名，按上面的规则把询问分给两边，就维持了这层含义。只剩一列时，合法的名次保证那一列就是答案。

再看第一问。右半张表是 `4 6 9`，下一次只标记它最左边的 4。若之前的灯没有熄灭，区间里会数出 3 个，误以为右边的第 2 小也落在这个 4 上。所以每层标过的位置都要减回去，交给下一层一棵空树。

## 两段下标分开写

首行给 $n,q$，均在 1 到 $10^5$ 之间。随后给 $n$ 个绝对值至多 $10^9$ 的整数。接着 $q$ 行 `l r k`，保证 $1\le l\le r\le n$ 且 $1\le k\le r-l+1$。按原顺序输出各段第 $k$ 小的值。

```text
6 4
6 1 4 4 9 2
1 5 4
2 4 2
1 6 4
5 6 1
```

输出为

```text
6
4
4
2
```

程序把排序后的列存在 `a[lo..hi)`，这批询问存在 `ask[b..e)`。暂存数组从两头向中间写，右组的顺序会倒过来。这里没有穿插修改，询问之间互不依赖，保留原编号就够了。

```cpp
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

struct Query {
    int l, r, k, id;
};
int n;
vector<pair<int, int>> a;
vector<Query> ask, buf;
vector<int> bit, ans;

void add(int i, int delta) {
    for (; i <= n; i += i & -i) bit[i] += delta;
}

int prefix(int i) {
    int s = 0;
    for (; i > 0; i -= i & -i) s += bit[i];
    return s;
}

void solve(int lo, int hi, int b, int e) {
    if (b == e) return;
    if (hi == lo + 1) {
        for (int i = b; i < e; ++i) ans[ask[i].id] = a[lo].first;
        return;
    }
    int mid = lo + (hi - lo) / 2;
    for (int i = lo; i < mid; ++i) add(a[i].second, 1);
    int left = b, right = e;
    for (int i = b; i < e; ++i) {
        Query x = ask[i];
        int count = prefix(x.r) - prefix(x.l - 1);
        if (x.k <= count) {
            buf[left++] = x;
        } else {
            x.k -= count;
            buf[--right] = x;
        }
    }
    for (int i = lo; i < mid; ++i) add(a[i].second, -1);
    for (int i = b; i < e; ++i) ask[i] = buf[i];
    solve(lo, mid, b, left);
    solve(mid, hi, left, e);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> n >> q;
    a.resize(n);
    bit.resize(n + 1);
    ask.resize(q);
    buf.resize(q);
    ans.resize(q);
    for (int i = 0; i < n; ++i) {
        cin >> a[i].first;
        a[i].second = i + 1;
    }
    sort(a.begin(), a.end());
    for (int i = 0; i < q; ++i) {
        cin >> ask[i].l >> ask[i].r >> ask[i].k;
        ask[i].id = i;
    }
    solve(0, n, 0, q);
    for (int x : ans) cout << x << '\n';
}
```

同一深度的列段互不重叠，询问也各走一边。每层合计做 $O(n+q)$ 次树状数组操作，共 $O(\log(n+1))$ 层，时间 $O((n+q)\log^2(n+1))$，共用一份暂存数组，空间 $O(n+q)$。

这就是静态区间第 $k$ 小的一种整体二分写法。可持久化线段树会留下各个前缀的版本，建好后能随到随答。这里靠一起分派询问省下存版本的空间，得提前拿到询问。

试跟踪第三问。全段第 4 小第一次会往哪走？左边恰有 3 个，去右边找第 1 小，返回原位置 4 上的那个 4。

带修改时还得保留操作的先后关系，见 OI Wiki [整体二分](https://oi-wiki.org/misc/parallel-binsearch/#查询区间第-k-小)。
