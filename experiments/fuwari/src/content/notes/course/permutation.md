---
public: true
title: "重复元素的排列"
series: "算法路线 · 组合与博弈"
subject: "算法与竞赛"
section: "算法"
slug: "course/permutation"
order: 524
---

把 `LEVEL` 的五张字母牌排成一行，能拼出多少种不同的字符串？把两张 L 对调，桌面上看不出变化。要是每张牌背后都贴了编号，翻过来就能看出它们换过位置。

先算带编号的情况。第一格有 5 张可挑，第二格剩 4 张，直到末尾只剩 1 张。每种选择都能跟后面任一种排法合起来，总共 $5\times4\times3\times2\times1=120$ 种。这个连乘积通常记为 $5!$。

## 固定一种结果，能贴回几套编号

先盯住 `LEVEL` 这串字。两张 L 占据第一格和最后一格，贴编号有两种办法。两张 E 在第二格和第四格，也有两种办法。选定 L 的编号并不会限制 E 怎么贴，所以一共是 $2\times2=4$ 种。

换成 `ELVLE`，两个 L 的位置变了，但仍然有两种编号顺序。其他字母同理。每一种看得见的字符串都恰好对应 4 种带编号排列，用 120 除以 4 就得到 30。

设有 $n$ 张牌，各种字母的张数分别为 $c_1,c_2,\ldots,c_t$。先按编号全排列，再去掉同一种字母内部交换造成的重复，得到

$$
\frac{n!}{c_1!\,c_2!\cdots c_t!}.
$$

也可以给第一种字母挑 $c_1$ 个位置，再从剩下的位置挑 $c_2$ 个，依次挑下去。对这五张牌，先挑两个位置放 L 有 10 种，再挑两个放 E 有 3 种，最后一个位置给 V。乘起来还是 30。

## 为什么只读到二十个字母

即使所有字母都不同，$20!$ 约为 $2.43\times10^{18}$，仍在 64 位有符号整数范围内。多一个字母，直接求 $21!$ 就会溢出，即便最后要除掉很多重复排列也来不及。这里限制输入长度，让分子能够完整地算出来。

输入一行只含大写英文字母的非空字符串，长度至多 20。所有牌都要用，输出不同字符串的个数。

```text
LEVEL
```

输出为

```text
30
```

```cpp
#include <array>
#include <iostream>
#include <string>
using namespace std;

long long factorial(int n) {
    long long ans = 1;
    for (int i = 2; i <= n; ++i) ans *= i;
    return ans;
}

int main() {
    string s;
    cin >> s;
    array<int, 26> count{};
    for (char ch : s) ++count[ch-'A'];
    long long ans = factorial(int(s.size()));
    for (int c : count) ans /= factorial(c);
    cout << ans << '\n';
}
```

所有分母的乘积都能整除 $n!$，所以逐个除也不会截断。没出现的字母按 $0!=1$ 处理。所有字母的出现次数加起来为 $n$，连同读字符串，总时间 $O(n+26)$，除输入字符串外只用固定的 26 个计数格。

换成 `BOOK`，共有 $4!/2!=12$ 种。换成 `AAAA` 呢？四张一样的牌能互换 $4!$ 种编号，最后只剩一种字符串。每有一种重复字母就除以 2 的算法会在这里算出 12。

可对照 OI Wiki [排列组合](https://oi-wiki.org/math/combinatorics/combination/)里多重集的排列数，注意它和只取部分字母的问题有何不同。
