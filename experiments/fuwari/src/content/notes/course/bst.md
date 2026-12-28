---
public: true
title: "二叉搜索树与中序遍历"
series: "算法路线 · 数据结构"
subject: "算法与竞赛"
section: "算法"
slug: "course/bst"
order: 627
---

依次收到 `8 3 11 6 3 4 6` 这七个数。想随时查 4 来过几次，最后还要从小到大把所有数报一遍。把 8 写在根上，小的往左，大的往右。等 4 来时，左边已经写了 3，3 的右边又写了 6。4 该放在哪儿？

从 8 往左走，到 3 又往右走，走到 6，发现 4 比它小，左边刚好是空位。这样放下去，4 同时满足了沿途的三个要求。

```text
        8
       / \
      3   11
       \
        6
       /
      4
```

图里每个数只画了一次。第二次遇到 3 和 6 时，分别把原结点里的次数加到 2。

## 每拐一次弯，就多一个限制

这里约定每个结点的左子树里所有数都严格小于它，右子树里所有数都严格大于它。相等的数存在同一个结点。满足这条规则的二叉树就叫二叉搜索树。

只检查父亲和孩子够吗？把图里的 4 换成 1，1 确实小于 6，可它又在 3 的右子树里。照大小找 1 时，走到 3 就会拐去左边，明明树里有 1，偏偏查不到。

查找时每次都能排除一整边，因为那一边的数全在目标值的另一侧。走到空位就说明没找到。插入也沿同一路线走，新数放进空位时，已经和路上的每个祖先比过，不会违反任何一层的大小限制。遇到相同的数只改次数，树形不用改。

## 中序为什么能排好

在 6 那里，先写左边的 4，再按次数写两个 6。回到 3 看，这整段都比 3 大，接在两个 3 后面正合适。一般地，只要左右两段内部各自有序，先写左段，再写当前值的所有副本，最后写右段，拼起来就仍然有序。空树和单个结点都符合要求，逐层拼上去就得到了全树的有序结果。这正是中序遍历。

第一行输入 $1\le n\le2000$ 和要查的数 $x$，第二行给按顺序插入的 $n$ 个整数。$x$ 和这些数的绝对值都不超过 $10^9$。第一行输出 $x$ 的出现次数，第二行输出从小到大排好的所有数。

```text
7 4
8 3 11 6 3 4 6
```

输出为

```text
1
3 3 4 6 6 8 11
```

```cpp
#include <iostream>
#include <vector>

struct Node {
    int key = 0, count = 0;
    int left = 0, right = 0;
};

std::vector<Node> tree;
int used = 0;

int insert(int u, int x) {
    if (u == 0) {
        int v = ++used;
        tree[v].key = x;
        tree[v].count = 1;
        return v;
    }
    if (x < tree[u].key) {
        tree[u].left = insert(tree[u].left, x);
    } else if (x > tree[u].key) {
        tree[u].right = insert(tree[u].right, x);
    } else {
        ++tree[u].count;
    }
    return u;
}

int frequency(int u, int x) {
    while (u != 0) {
        if (x == tree[u].key) return tree[u].count;
        if (x < tree[u].key) u = tree[u].left;
        else u = tree[u].right;
    }
    return 0;
}

std::vector<int> result;

void inorder(int u) {
    if (u == 0) return;
    inorder(tree[u].left);
    for (int i = 0; i < tree[u].count; ++i) {
        result.push_back(tree[u].key);
    }
    inorder(tree[u].right);
}

int main() {
    int n, x;
    std::cin >> n >> x;
    tree.resize(n + 1);
    int root = 0;
    for (int i = 0; i < n; ++i) {
        int key;
        std::cin >> key;
        root = insert(root, key);
    }
    std::cout << frequency(root, x) << '\n';
    inorder(root);
    for (int i = 0; i < n; ++i) {
        if (i != 0) std::cout << ' ';
        std::cout << result[i];
    }
    std::cout << '\n';
}
```

下标 0 表示空位，数值 0 仍能正常插入。`insert` 交回插完后这棵子树的根编号。要是漏接返回值，新结点虽然已经写进数组，从根出发却找不到它。

树高记作 $h$。一次查找或插入最多走 $O(h+1)$ 步，建树用时上界为 $O(n(h+1))$，中序连同输出花 $O(n)$。结点和输出数组占 $O(n)$ 空间，递归深度为 $O(h+1)$。

顺次插入 `1 2 3 4 5`，每个新数都挂在最右边，整棵树就成了一条链。查 5 得从头走到尾，五个结点一个都省不掉。建树时要访问已有结点 $0+1+2+3+4=10$ 次。换成 $n$ 个严格递增的数，建树要走 $n(n-1)/2$ 步。

更多按大小查找和维护树高的办法见 OI Wiki 的[二叉搜索树与平衡树](https://oi-wiki.org/ds/bst/)。
