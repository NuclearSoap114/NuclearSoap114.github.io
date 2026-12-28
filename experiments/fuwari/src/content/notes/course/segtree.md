---
public: true
title: "线段树"
series: "算法路线 · 区间查询"
subject: "算法与竞赛"
section: "算法"
slug: "course/segtree"
order: 426
---

在 `8 4 7 1 9 3 6 9` 中查第 2 到第 7 项。最大的数是几，出现了几次？再把第 3 项改成 9，照原样问一遍。

拿 $[2,5]$ 和 $[4,7]$ 两段来拼，第一次查就出了问题。两段的最大值都是 9，各出现一次，可两次看到的都是第 5 项。要是还允许修改，事先存好所有长度为 4 的段，单是改第 5 项就得重算四段。

## 把同一层的区间错开

干脆先把 $[1,8]$ 从中间分开，得到 $[1,4]$ 和 $[5,8]$。每段各自再分，一直分到单个位置。这些区间按父子关系连起来，就是一棵线段树。长度为奇数时，多出来的一格留给左边。

查询时先看整段。若这一段都在所求范围内，就收下它，下面的孩子不再访问。否则只沿有交集的方向走。第一次查询最终拿到这四段。

| 区间 | 最大值 | 次数 |
| --- | ---: | ---: |
| $[2,2]$ | 4 | 1 |
| $[3,4]$ | 7 | 1 |
| $[5,6]$ | 9 | 1 |
| $[7,7]$ | 6 | 1 |

每次拆开，两段都不相交且合起来覆盖原段。只跳过查询范围外的部分，最后所求的每个位置恰好收下一次。合并两个结果时，较小的最大值在整段里排不上，直接丢掉。两边最大值相同，才把次数相加。

把第 3 项改成 9，只需要重算 $[3,3]$、$[3,4]$、$[1,4]$、$[1,8]$。其余结点都不含第 3 项。原来的四段里有两段报 9，现在答案是 9 出现两次。

## 沿原路带回新的统计

输入第一行是 $n,q$，均在 $1$ 到 $2\times10^5$ 之间。第二行给 $n$ 个整数。接着 $q$ 行，`C i x` 把第 $i$ 个值改成 $x$，`Q l r` 查询闭区间 $[l,r]$，输出最大值和次数。下标从 1 到 $n$，区间非空且合法，所有值的绝对值不超过 $10^9$。

```text
8 4
8 4 7 1 9 3 6 9
Q 2 7
C 3 9
Q 2 7
Q 1 8
```

最后一次查到了第 8 项，输出为

```text
9 1
9 2
9 3
```

```cpp
#include <iostream>
#include <vector>
using namespace std;

struct Peak {
    int value, count;
};

Peak combine(Peak a, Peak b) {
    if (a.value == b.value) return {a.value, a.count + b.count};
    return a.value > b.value ? a : b;
}

vector<Peak> t;

void build(int p, int l, int r) {
    if (l == r) {
        cin >> t[p].value;
        t[p].count = 1;
        return;
    }
    int m = (l + r) / 2;
    build(2*p, l, m);
    build(2*p+1, m+1, r);
    t[p] = combine(t[2*p], t[2*p+1]);
}

void change(int p, int l, int r, int i, int x) {
    if (l == r) {
        t[p] = {x, 1};
        return;
    }
    int m = (l + r) / 2;
    if (i <= m) change(2*p, l, m, i, x);
    else change(2*p+1, m+1, r, i, x);
    t[p] = combine(t[2*p], t[2*p+1]);
}

Peak query(int p, int l, int r, int a, int b) {
    if (a <= l && r <= b) return t[p];
    int m = (l + r) / 2;
    if (b <= m) return query(2*p, l, m, a, b);
    if (a > m) return query(2*p+1, m+1, r, a, b);
    return combine(query(2*p, l, m, a, b),
                   query(2*p+1, m+1, r, a, b));
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    t.resize(4*n);
    build(1, 1, n);
    while (q--) {
        char op;
        int a, b;
        cin >> op >> a >> b;
        if (op == 'C') change(1, 1, n, a, b);
        else {
            Peak ans = query(1, 1, n, a, b);
            cout << ans.value << ' ' << ans.count << '\n';
        }
    }
}
```

根编号为 1，两个孩子编号为 $2p$ 和 $2p+1$。建树时先左后右走到叶子，读入顺序正好从 1 到 $n$。$n$ 个叶子对应 $n-1$ 个分叉，建树时间和空间都是 $O(n)$。编号中间可能有空位，即使把树补到最后一层全满，也只有 $2^{\lceil\log_2 n\rceil}$ 片叶子，总编号仍小于 $4n$。

每层至多有两段只被查询区间盖住一部分，分别跨着左、右边界。其余访问到的段可以立刻返回，下一层至多再看四段。树高为 $O(\log n)$，一次查询或修改都只花 $O(1+\log n)$ 时间。

给查询范围外的部分返回 `{0, 0}`，碰上负数就麻烦了。在 `-5 -3` 里只查第一格，左右两边一合并，右边凭空冒出的 0 居然比 $-5$ 还大。上面的代码只往有交集的孩子走，右边根本不参与这次比较。

区间拆法和结点编号还可参看 OI Wiki 的[线段树基础](https://oi-wiki.org/ds/seg/)。
