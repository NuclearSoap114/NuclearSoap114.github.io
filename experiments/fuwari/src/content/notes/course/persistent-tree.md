---
public: true
title: "可持久化线段树与区间第 k 小"
series: "算法路线 · 区间查询"
subject: "算法与竞赛"
section: "算法"
slug: "course/persistent-tree"
order: 429
---

数组 `5 2 8 2 9 5 7` 的第 2 到第 6 项里，第 4 小是多少？相同的数各占一个名次。

把这五项排好，得到 `2 2 5 8 9`，答案是 8。如果下一问只把左端点往前挪一格，又要抄一段重新排序。其实第一问可以先问得粗一点，这五个数里有几个不超过 7？

## 让树上的区间表示数值

全数组去重排序得 `2 5 7 8 9`，依次编成第 1 到第 5 号。按这些编号建线段树。根的左半边管 1 到 3 号，也就是所有不超过 7 的数。每个结点只记落入这段值域的元素个数，两个 2 就在同一片叶子上记两次。

前 6 项里有 4 个数不超过 7，前 1 项里有 1 个。相减得 3，小于要找的名次 4。所以目标在右边的 8 和 9 里，名次变成 $4-3=1$。再问这段里有几个 8，得到 1 个，答案就定了。

一般地，若左半边有 $c$ 个数，它们必然占去当前排序的前 $c$ 位。$k\le c$ 就去左边继续找第 $k$ 小，否则去右边找第 $k-c$ 小。只要能取出任意前缀的树，两棵树在同一个值域上的计数相减，就得到查询区间内的计数。这个过程一路保持要找的元素不变，走到叶子便能还原它的原值。

## 每多读一个数，只复制一条路

保留前缀 0 到 $n$ 的所有版本，若每次把整棵树都抄一遍，空间可能涨到平方级。插入一个 2，从根一直走到代表 2 的叶子，只有这条路上的结点需要把计数加一。把这条路径上的结点复制出来，指向另一半的编号照旧，老树还能继续查。保留旧版本的这种做法叫可持久化。

`root[i]` 指向前 $i$ 项的版本。编号 0 表示全零子树，左右孩子仍是 0，这样空前缀不用预先建满。结点放在 `vector` 里，递归中可能扩容，跨过递归调用时只留整数编号，回来再按编号写孩子。

## 让两个版本一起往下走

输入第一行 $n,q$，均在 $1$ 到 $10^5$ 之间。第二行给 $n$ 个绝对值至多 $10^9$ 的整数。后面每行有 $l,r,k$，保证 $1\le l\le r\le n$ 且 $1\le k\le r-l+1$。数组固定不改，每问输出第 $k$ 小的原值。

```text
7 4
5 2 8 2 9 5 7
2 6 4
2 6 3
2 4 2
1 7 7
```

输出为

```text
8
5
2
9
```

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

struct Node {
    int left = 0, right = 0, count = 0;
};
vector<Node> tree(1);

int insertValue(int old, int l, int r, int x) {
    Node copy = tree[old];
    ++copy.count;
    int cur = int(tree.size());
    tree.push_back(copy);
    if (l == r) return cur;
    int m = (l + r) / 2;
    if (x <= m) {
        int child = insertValue(copy.left, l, m, x);
        tree[cur].left = child;
    } else {
        int child = insertValue(copy.right, m+1, r, x);
        tree[cur].right = child;
    }
    return cur;
}

int kth(int before, int after, int l, int r, int k) {
    while (l < r) {
        int m = (l + r) / 2;
        int u = tree[before].left, v = tree[after].left;
        int c = tree[v].count - tree[u].count;
        if (k <= c) {
            before = u;
            after = v;
            r = m;
        } else {
            before = tree[before].right;
            after = tree[after].right;
            k -= c;
            l = m + 1;
        }
    }
    return l;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> a(n), root(n + 1);
    for (int& v : a) cin >> v;
    vector<int> value = a;
    sort(value.begin(), value.end());
    value.erase(unique(value.begin(), value.end()), value.end());
    int m = int(value.size());
    for (int i = 1; i <= n; ++i) {
        auto it = lower_bound(value.begin(), value.end(), a[i-1]);
        int x = int(it - value.begin()) + 1;
        root[i] = insertValue(root[i-1], 1, m, x);
    }
    while (q--) {
        int l, r, k;
        cin >> l >> r >> k;
        int rank = kth(root[l-1], root[r], 1, m, k);
        cout << value[rank-1] << '\n';
    }
}
```

设有 $m$ 种不同取值。排序、离散化和建各版本共用 $O(n\log(n+1))$ 时间。每次插入最多复制 $1+\lceil\log_2 m\rceil$ 个结点，总空间 $O(n(1+\log m))$。查询只走一条路，用 $O(1+\log m)$ 时间。若所有值都相同，根本身就是叶子。

拿 `9 1 4` 问 $[2,3]$ 的第 1 小。正确答案是 1。若写成 `root[r]` 减 `root[l]`，第 2 项也会被扣走，剩下的只有 4。这比查整个数组更容易看出左边界的差一错误。

路径复制和历史版本的更多用法见 OI Wiki 的[可持久化线段树](https://oi-wiki.org/ds/persistent-seg/)。
