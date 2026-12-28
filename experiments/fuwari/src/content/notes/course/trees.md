---
public: true
title: "树与二叉树的遍历"
series: "算法路线 · 数据结构"
subject: "算法与竞赛"
section: "算法"
slug: "course/trees"
order: 626
---

从 4 号出发，先走左边，一路走到底，再回来走右边。每个点的编号只抄一次。走到 1 号的时候，它左边没有路，右边有个 3 号。该先抄 1 还是先抄 3？

```text
       4
     /   \
   1       5
    \     /
     3   2
```

图里 3 挂在 1 的右边，2 挂在 5 的左边，两者之间没有连线。

## 先说清楚从哪儿出发

用线把一些点连起来，任意两点之间恰好有一条不重复经过点的路，这样的无向图叫树。选 4 当根以后，每个别的点沿路往根走，踏出的第一步就到了它的父亲。反过来，1 和 5 都是 4 的孩子。每个非根点恰好贡献一条连向父亲的边，所以 $n$ 个点的树有 $n-1$ 条边。

没有孩子的点叫叶子，这里是 3 和 2。从根到 3 要走两条边，3 的深度就是 2。根的深度算 0，最大的深度叫树高。从 3 一直往上走，路过的 1 和 4 都是它的祖先。反过来，3 是 1 的后代。把 1 和它下面的所有后代一起取出来，就得到以 1 为根的子树。

二叉树给每个点各留一个左孩子和右孩子的位置，允许空着。1 只有右孩子，若把这个孩子挪到左边，父子关系没变，接下来抄出的顺序却可能不同。

## 走同一趟，选三个时刻落笔

走进一棵子树，先跑完左子树，再跑完右子树，最后回到调用它的地方。碰到空位置就直接返回。每次都照这个顺序走，区别只在抄根的时机。

| 遍历 | 什么时候抄根 | 1 的子树 | 整棵树 |
| --- | --- | --- | --- |
| 前序，也叫先序 | 刚进来 | 1 3 | 4 1 3 5 2 |
| 中序 | 左边回来 | 1 3 | 1 3 4 2 5 |
| 后序 | 两边都回来 | 3 1 | 3 1 2 5 4 |

1 的左边是空的，所以中序会马上抄下 1，再去右边抄 3。若只记“唯一的孩子是 3”，丢掉左右之分，就可能误写成 3、1。每棵非空子树都能分成互不相交的根、左子树、右子树。递归时两边各走一次，根在每种次序里只抄一次，每一行就都不重不漏。

还可以按深度从小到大、同一层从左到右抄，叫层序遍历。先把根放进队列。每次拿走队首，依次把它的左、右孩子放到队尾。队里原有的同层结点还排在孩子之前，所以下一层会等到这一层抄完才轮上。

## 把四行顺序都打出来

第一行给结点数 $1\le n\le1000$ 和根的编号。之后 $n$ 行，第 $i$ 行给 $i$ 号的左右孩子，0 表示空，保证是编号为 1 到 $n$ 的一棵二叉树。依次输出前序、中序、后序和层序，每种一行。

```text
5 4
0 3
0 0
0 0
1 5
2 0
```

输出为

```text
4 1 3 5 2
1 3 4 2 5
3 1 2 5 4
4 1 5 3 2
```

```cpp
#include <iostream>
#include <queue>
#include <vector>

std::vector<int> leftChild, rightChild;
std::vector<int> pre, mid, post;

void visit(int u) {
    if (u == 0) return;
    pre.push_back(u);
    visit(leftChild[u]);
    mid.push_back(u);
    visit(rightChild[u]);
    post.push_back(u);
}

void print(const std::vector<int>& order) {
    for (std::size_t i = 0; i < order.size(); ++i) {
        if (i != 0) std::cout << ' ';
        std::cout << order[i];
    }
    std::cout << '\n';
}

int main() {
    int n, root;
    std::cin >> n >> root;
    leftChild.resize(n + 1);
    rightChild.resize(n + 1);
    for (int i = 1; i <= n; ++i) {
        std::cin >> leftChild[i] >> rightChild[i];
    }
    visit(root);
    print(pre);
    print(mid);
    print(post);

    std::queue<int> q;
    std::vector<int> level;
    q.push(root);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        level.push_back(u);
        if (leftChild[u]) q.push(leftChild[u]);
        if (rightChild[u]) q.push(rightChild[u]);
    }
    print(level);
}
```

每个点递归处理一次，进出队各一次，总时间 $O(n)$。数组和队列共占 $O(n)$ 空间，树高为 $h$ 时递归还需 $O(h+1)$ 层调用。若树长成一条很长的链，递归层数会跟点数一起增长，大数据时要留意调用栈的容量。

试把 3 挪到 1 的左边，有几行输出会变？只有中序变成 `3 1 4 2 5`。前序仍先抄 1，后序仍先抄 3，层序也没动。

树的术语和几种遍历约定见 OI Wiki 的[树基础](https://oi-wiki.org/graph/tree-basic/)。
