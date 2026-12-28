---
public: true
title: "区间加法与懒标记"
series: "算法路线 · 区间查询"
subject: "算法与竞赛"
section: "算法"
slug: "course/lazy"
order: 427
---

四个账户的余额是 `2 0 4 1`。给每个账户都加 3，合计从 7 变成 19。现在只问前两个账户一共有多少，线段树的左孩子却还写着 2。刚才只改了根，还欠孩子什么信息？

左孩子管两格，应该补 $2\times3$，所以答案是 8。根上只记总额 19，已经看不出每格该补多少。再开一个位置记下“每格加 3”，等真要看孩子时再补，就不必为了整段加法遍历所有账户。

## 哪些钱已经算进去了

对结点 $p$，用 `sum[p]` 存这段的和，`tag[p]` 存已经计入这个和、还没传给孩子的每格增量。一路从根往下时，先处理好祖先的标记，走到的这一段才有最新的总额。整个区间都要加 $d$ 时，直接在这里做两件事。

$$
\mathrm{sum}[p]\gets\mathrm{sum}[p]+(r-l+1)d,\qquad
\mathrm{tag}[p]\gets\mathrm{tag}[p]+d.
$$

比如先全加 3，再全减 1，根上的和是 15，标记是 2。若把标记直接覆盖成 $-1$，根上的 15 暂时没错，查一格才会露馅。加法能这样积攒，因为连续两次给每格加数，效果和一次加上两者的和完全相同。

回到只加过 3 的例子。查询前两格时，把根的标记分别交给左右孩子，左边从 2 变成 8，右边从 5 变成 11，它们也各自记下 3。此时根的和仍是 19，标记清成 0。两个孩子增加的总额恰好等于根已经计入的那一份。若根不清零，下次再往下走就会发两遍。

## 查一半也要把另一半补齐

下传时即使只打算去左边，也要先更新右边，因为清零后根不再记得欠右边多少。部分修改结束再用两边的新和重算父亲。单纯查询只改变标记留在哪一层，父亲的和仍然正确。

第一行给 $n,q$，均为 $1$ 到 $10^5$ 的整数。第二行给初值，接下来 $q$ 行用 `A l r d` 给闭区间每格加 $d$，用 `Q l r` 输出这段的和。$1\le l\le r\le n$，初值和增量绝对值至多 $10^6$。

```text
4 5
2 0 4 1
A 1 4 3
Q 1 2
A 2 3 -2
Q 1 4
Q 3 3
```

减完之后是 `5 1 5 4`。三次输出为

```text
8
15
5
```

```cpp
#include <iostream>
#include <vector>
using namespace std;

using i64 = long long;
vector<i64> sum, tag;

void build(int p, int l, int r) {
    if (l == r) {
        cin >> sum[p];
        return;
    }
    int m = (l + r) / 2;
    build(2*p, l, m);
    build(2*p+1, m+1, r);
    sum[p] = sum[2*p] + sum[2*p+1];
}

void addHere(int p, int len, i64 d) {
    sum[p] += len * d;
    tag[p] += d;
}

void push(int p, int l, int m, int r) {
    if (tag[p] == 0) return;
    addHere(2*p, m-l+1, tag[p]);
    addHere(2*p+1, r-m, tag[p]);
    tag[p] = 0;
}

void add(int p, int l, int r, int a, int b, i64 d) {
    if (a <= l && r <= b) {
        addHere(p, r-l+1, d);
        return;
    }
    int m = (l + r) / 2;
    push(p, l, m, r);
    if (a <= m) add(2*p, l, m, a, b, d);
    if (b > m) add(2*p+1, m+1, r, a, b, d);
    sum[p] = sum[2*p] + sum[2*p+1];
}

i64 query(int p, int l, int r, int a, int b) {
    if (a <= l && r <= b) return sum[p];
    int m = (l + r) / 2;
    push(p, l, m, r);
    i64 ans = 0;
    if (a <= m) ans += query(2*p, l, m, a, b);
    if (b > m) ans += query(2*p+1, m+1, r, a, b);
    return ans;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    sum.resize(4*n);
    tag.resize(4*n);
    build(1, 1, n);
    while (q--) {
        char op;
        int a, b;
        cin >> op >> a >> b;
        if (op == 'A') {
            i64 d;
            cin >> d;
            add(1, 1, n, a, b, d);
        } else {
            cout << query(1, 1, n, a, b) << '\n';
        }
    }
}
```

每层只有跨着边界的至多两个结点需要下传，每个只改两个孩子。整段覆盖就停，因此每次操作花 $O(1+\log n)$ 时间。建树时间和空间均为 $O(n)$。区间和绝对值至多为 $n(q+1)10^6$，连同乘法用 `long long` 存得下。

把初值换成三个 0，全加 4，再查前两格和最后一格，答案应是 8 和 4。两边长度分别是 $m-l+1$ 和 $r-m$，这个小例子能测出把左右长度都写成一半的错误。

若操作改为区间赋值，连续两次赋值只该保留后一次。不同操作下怎样合并标记，可以接着看 OI Wiki [线段树基础](https://oi-wiki.org/ds/seg/)里的区间修改部分。
