---
public: true
title: "Treap 随机平衡树"
series: "算法路线 · 数据结构"
subject: "算法与竞赛"
section: "算法"
slug: "course/treap"
order: 562
---

陆续报来三个分数 `5 2 5`，从小到大排，第 2 个是 5。又来一个 3，第 2 个就变成了 3。要保留重复分数，还得一边插入一边问第 $k$ 小，用排好序的数组有什么麻烦？

找到 3 的位置只需二分。可它后面两个 5 都得往后挪一格。若分数从大到小报来，每次插入都要搬动整个数组。改成普通二叉搜索树又会碰上另一个问题，每个新数都挂在最左边，找最小值也可能走完整条链。

## 给每张成绩单再发一张签

把每次报来的分数当成独立节点。同分时先来的排前面。每个节点最多各有一个左孩子和一个右孩子。按“左子树、根、右子树”递归读完，就是中序遍历。左边都排在根前，右边都排在根后，中序读出来恰好是排好序的分数。再给每个节点抽一个不同的随机优先级，要求父亲的优先级比孩子高。这样的树叫 Treap。

假设前三个节点依次抽到 4、6、2。最高的 6 属于分数 2，它必须在根。两个 5 都排在它右边，先来的 5 抽到 4，又得排在后一个 5 的上面。

```text
2 (6)
   └─ 5 (4)
        └─ 5 (2)
```

单次抽签未必平衡。为什么平均下来能快？设树中已有 $n$ 个节点，取排好序的两个不同位置 $i,j$。从根往下找，若根落在这段范围之外，两个位置就都在它的同一侧。顺着那侧继续，第一次遇到落在这段范围内的节点，它一定是整段里优先级最高的，因为整段都还在这棵子树里。

若这个节点恰好是 $j$，它就是 $i$ 的祖先。若它落在中间，两边从此分开。若它是 $i$ 自己，$j$ 就在下面。所以 $j$ 是 $i$ 祖先的概率是 $1/(|i-j|+1)$。把 $i$ 两边的概率加起来，各得到一段调和级数，期望深度为 $O(\log(n+1))$。

## 沿一条路拆，再沿一条路并

插入 3，先把树拆成所有不超过 3 的节点和所有大于 3 的节点。根是 2，它和左子树都应该留在前半，只需把右子树递归拆开，把拆出的前半接回 2。若根大于 3，就对左子树做对称的操作。拆的时候只把原来的后代接回来，优先级关系不会坏。

现在按顺序合并前半、新节点、后半。合并两棵树的前提是第一棵的所有节点排在第二棵之前。两边的根谁优先级高，谁做新根。若前一棵赢，就把它的右子树与后一棵递归合并，接回右侧。另一种情况反过来。若 3 抽到 7，它就会成为新根，左边有 2，右边是两个 5。

每次重接孩子后更新子树大小。查第 $k$ 小时，左边有 $a$ 个节点，当前节点就是第 $a+1$ 个。若目标还在右侧，先扣掉前面 $a+1$ 个位置再去找。

## 拆分时把同分的留在前半

首行给操作数 $q$，$1\le q\le 2\times10^5$。`+ x` 插入一个有符号 32 位整数，`? k` 询问第 $k$ 小，$k$ 也在有符号 32 位整数范围内。每次询问输出一行，名次不存在时输出 `NONE`。

```text
7
+ 5
+ 2
+ 5
? 2
+ 3
? 2
? 5
```

插入 3 后只有四个分数，输出为

```text
5
3
NONE
```

实现里用局部函数对象 `split`、`join` 访问同一份节点数组。调用 `split(split, root, x)` 时，第一个实参把它自己交给参数 `self`。这样拆到下一层时，写 `self(self, 子树的根, x)` 就能继续调用同一段代码。前一个 `self` 负责调用，括号里的 `self` 留给下一层。

```cpp
#include <algorithm>
#include <iostream>
#include <numeric>
#include <random>
#include <utility>
#include <vector>
using namespace std;

struct Node {
    int value = 0, priority = 0, size = 0;
    int left = 0, right = 0;
};

int main() {
    int q;
    cin >> q;
    vector<int> tickets(q);
    iota(tickets.begin(), tickets.end(), 1);
    mt19937 engine(random_device{}());
    shuffle(tickets.begin(), tickets.end(), engine);
    vector<Node> t(q + 1);
    auto pull = [&](int u) {
        t[u].size = 1 + t[t[u].left].size + t[t[u].right].size;
    };
    auto split = [&](auto&& self, int u, int x) -> pair<int, int> {
        if (!u) return {0, 0};
        if (t[u].value <= x) {
            auto [a, b] = self(self, t[u].right, x);
            t[u].right = a;
            pull(u);
            return {u, b};
        }
        auto [a, b] = self(self, t[u].left, x);
        t[u].left = b;
        pull(u);
        return {a, u};
    };
    auto join = [&](auto&& self, int a, int b) -> int {
        if (!a || !b) return a ? a : b;
        if (t[a].priority > t[b].priority) {
            t[a].right = self(self, t[a].right, b);
            pull(a);
            return a;
        }
        t[b].left = self(self, a, t[b].left);
        pull(b);
        return b;
    };

    int root = 0, used = 0;
    for (int i = 0; i < q; ++i) {
        char op;
        int x;
        cin >> op >> x;
        if (op == '+') {
            auto [a, b] = split(split, root, x);
            int u = ++used;
            t[u] = {x, tickets[i], 1, 0, 0};
            int left = join(join, a, u);
            root = join(join, left, b);
        } else {
            if (x <= 0 || x > t[root].size) {
                cout << "NONE\n";
                continue;
            }
            int u = root;
            while (true) {
                int pos = t[t[u].left].size + 1;
                if (x == pos) break;
                if (x < pos) u = t[u].left;
                else {
                    x -= pos;
                    u = t[u].right;
                }
            }
            cout << t[u].value << '\n';
        }
    }
}
```

程序把 1 到 $q$ 洗牌后按操作序号取签，查询用掉的签直接跳过。拆分沿插入位置的搜索路径走，合并只走前一棵树的右边界和后一棵的左边界。假设输入与抽签独立，这些路径的期望长度都为对数级，总时间期望 $O(q\log(q+1))$，空间 $O(q)$。若优先级次序恰好很差，树仍能退化成链，单次最坏 $O(q)$，递归也有栈深风险。

若把输入最后一行改为 `? 4`，答案是 5。把重复值直接忽略就会输出 `NONE`，丢掉一张成绩单。

关于随机优先级和无旋写法，见 OI Wiki [Treap](https://oi-wiki.org/ds/treap/)。
