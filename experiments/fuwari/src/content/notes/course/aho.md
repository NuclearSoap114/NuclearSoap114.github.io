---
public: true
title: "AC 自动机"
series: "算法路线 · 字符串"
subject: "算法与竞赛"
section: "算法"
slug: "course/aho"
order: 505
---

五个搜索框分别填了 `a`、`ba`、`aba`、`ba`、`baba`，现在都去查同一段文字 `ababa`。最后一个 `a` 刚读进来，哪几个框应该多记一次？

最长的 `baba` 刚好在这里结束。剪掉开头的 `b`，剩下 `aba`，也在这里结束。继续从开头剪，还能得到 `ba` 和 `a`。所以五个框都得记，连两个相同的 `ba` 也各有一个答案。

## 读到哪儿，记住哪段尾巴

给每个模式单独跑 KMP，文本就要从头读五遍。先把所有模式插进一棵字典树。读完一段文本后，保留它末尾最长的、能在字典树上从根走出的串。把这个串所在的节点叫当前状态。

在例子里，读完 `aba` 后，下一字是 `b`，字典树上却没有 `abab`。往短了试，`aba` 最长的、还在树上的真后缀是 `ba`。从那里接 `b`，就能到 `bab`。沿文本逐个读，状态依次是

```text
a   ab   aba   bab   baba
```

每个节点都存一条 `fail` 指针，指向它在树上的最长真后缀，找不到非空的就指根。沿着它跳能把所有候选从长到短列全，因为比当前候选更短的尾巴也一定是它的后缀。

为什么上一个状态就够用？读完新字后，任何能留下的非空尾巴，去掉末字都是上一步可用的尾巴。逐一试着接上新字，第一次成功就是最长的。

## 把失配后的去向预先填好

按树的深度从浅到深处理。根的每个孩子只有一个字符，失配指针都指向根。对于非根节点 $u$ 和字母 $c$，设 $f$ 是 $u$ 的失配节点。

- 若有原来的树边通向孩子 $v$，就令 $v$ 的失配指针指向从 $f$ 读 $c$ 后到达的状态。去掉末字时，要找的是真后缀，必须从比 $u$ 短的地方尝试。
- 若原来没有这条边，就把 $u$ 读 $c$ 的去向直接填成从 $f$ 读 $c$ 的结果。

$f$ 更浅，轮到 $u$ 时整行都已填好。根缺少的边留作 0，表示回到根。把字典树、失配指针和补好的转移表合起来，就得到了 AC 自动机。每读一个字符只需查一次表。

## 倒着加次数

如果每个位置都顺着整条失配链报答案，在一长串 `a` 中找 `a`、`aa`、`aaa` 等词，会重复经过许多相同节点。题目只问次数，可以把同一个状态的访问合起来。

先只给落脚点加一。再倒着走建表的顺序，每个节点把自己收到的次数加给失配节点。每次访问会沿唯一的失配链传给每个较短候选一次，恰好包含所有在那个位置结束的模式。例子中，`aba` 自己被直接访问一次，还会收到 `baba` 传来的一次。两个 `ba` 记录同一个节点编号，各自读出 2 即可。

首行输入模式数 $k$，接着给 $k$ 个模式，最后给文本。都是非空小写英文串，模式总长 $L\le 2\times10^5$，文本长度 $n\le10^6$。按输入顺序每行输出一个出现次数，允许重叠。

```text
5
a
ba
aba
ba
baba
ababa
```

输出为

```text
3
2
2
2
1
```

```cpp
#include <array>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Node {
    array<int, 26> go{};
    int fail = 0, hits = 0;
};

int main() {
    int k;
    cin >> k;
    vector<Node> tree(1);
    vector<int> terminal(k);
    string word;
    for (int& end : terminal) {
        cin >> word;
        int u = 0;
        for (char ch : word) {
            int c = ch - 'a';
            if (!tree[u].go[c]) {
                int v = int(tree.size());
                tree.emplace_back();
                tree[u].go[c] = v;
            }
            u = tree[u].go[c];
        }
        end = u;
    }

    vector<int> order;
    for (int v : tree[0].go)
        if (v) order.push_back(v);
    for (size_t i = 0; i < order.size(); ++i) {
        int u = order[i], f = tree[u].fail;
        for (int c = 0; c < 26; ++c) {
            int v = tree[u].go[c];
            if (v) {
                tree[v].fail = tree[f].go[c];
                order.push_back(v);
            } else {
                tree[u].go[c] = tree[f].go[c];
            }
        }
    }
    string text;
    cin >> text;
    int u = 0;
    for (char ch : text) {
        u = tree[u].go[ch - 'a'];
        ++tree[u].hits;
    }
    for (auto it = order.rbegin(); it != order.rend(); ++it) {
        int v = *it;
        tree[tree[v].fail].hits += tree[v].hits;
    }
    for (int v : terminal) cout << tree[v].hits << '\n';
}
```

若树有 $V$ 个节点，建表扫 $26V$ 个格子。时间 $O(L+26V+n)$，总空间 $O(26V+k+n)$。表补齐以后，缺边和原来的树边已经混在一起，所以务必先插完全部模式。

试试只查 `a` 和 `aa`，文本是 `aaa`。直接落在两个节点的次数各为 1 和 2，倒着传完，答案才是 3 和 2。

字典图和失配指针的关系见 OI Wiki [AC 自动机](https://oi-wiki.org/string/ac-automaton/)。
