---
public: true
title: "字典树"
series: "算法路线 · 字符串"
subject: "算法与竞赛"
section: "算法"
slug: "course/trie"
order: 501
---

五张标签上分别写着 `pea`、`pear`、`pen`、`pea`、`pie`。输入 `pea` 时，想知道有几张标签以它开头，又有几张恰好就是这个词。两个问题的答案一样吗？

先筛出以 `p` 开头的，有 5 张。再看第二个字母，`pie` 掉队了，剩下 4 张。第三个字母要是 `a`，就只剩两张 `pea` 和一张 `pear`。所以第一个答案是 3，第二个是 2。

## 把每次筛完的数量留下

下一次若查 `pe`，前两轮完全可以复用。把空前缀当作根，每条向下的边写一个字母，同一个点发出的边不许重名。这样从根沿着 `p`、`e`、`a` 往下走，最多只会到一个地方。这棵按前缀分叉的树叫字典树，也叫 Trie。

把每张标签沿树走一遍，缺边时才新建节点。每走到一个非根节点就给 `pass` 加一，最后停下的节点再给 `end` 加一。把两个计数写在括号里，先写经过次数。

```text
根
└ p (5,0)
  ├ e (4,0)
  │ ├ a (3,2)
  │ │ └ r (1,1)
  │ └ n (1,1)
  └ i (1,0)
    └ e (1,1)
```

一张标签经过某个节点，恰好说明从根到这里拼出的串是它的前缀。每张符合的标签都经过一次，重复标签也会分别计入。只有整张标签读完才增加 `end`，所以能区分 `pea` 和 `pear`。若只看有没有孩子，会漏掉所有恰好是别的词前缀的单词。

## 走不到就停，查询时别添边

输入首行 `n q`，随后依次给 $n$ 个标签、$q$ 个查询词。都是非空小写英文串，标签总长与查询总长各不超过 $2\times10^5$。每次查询输出前缀计数和整词计数。

```text
5 4
pea
pear
pen
pea
pie
pe
pea
pearl
pie
```

输出为

```text
4 0
3 2
0 0
1 1
```

```cpp
#include <array>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Node {
    array<int, 26> child{};
    int pass = 0, end = 0;
};

int main() {
    int n, q;
    cin >> n >> q;
    vector<Node> tree(1);
    string word;
    while (n--) {
        cin >> word;
        int u = 0;
        for (char ch : word) {
            int c = ch - 'a';
            if (!tree[u].child[c]) {
                int v = int(tree.size());
                tree.emplace_back();
                tree[u].child[c] = v;
            }
            u = tree[u].child[c];
            ++tree[u].pass;
        }
        ++tree[u].end;
    }
    while (q--) {
        cin >> word;
        int u = 0;
        for (char ch : word) {
            u = tree[u].child[ch - 'a'];
            if (!u) break;
        }
        if (!u) cout << "0 0\n";
        else cout << tree[u].pass << ' ' << tree[u].end << '\n';
    }
}
```

根编号为 0，新节点从 1 开始编号。没有向下的边能回到根，孩子编号 0 就可以表示缺边。比如查 `pearl`，走到 `pear` 才发现没有 `l` 这条边。连这个前缀都不存在，整词也就无从谈起，两个数都填 0。新建节点可能让 `vector` 搬家，代码保存节点编号，扩容后再按编号取节点。

设标签总长为 $L$，查询总长为 $Q$，节点数 $V\le L+1$。每个节点要清零 26 个位置，时间共 $O(L+26V+Q)$。树占 $O(26V)$ 空间，另存一个正在处理的词。

若再贴上一张 `pe`，查询 `pe` 和 `pea` 分别会输出什么？新增的标签在 `e` 停下，`pe` 变成 `5 1`，`pea` 仍是 `3 2`。

关于用边表示字母的存法，可参阅 OI Wiki [字典树 (Trie)](https://oi-wiki.org/string/trie/)。
