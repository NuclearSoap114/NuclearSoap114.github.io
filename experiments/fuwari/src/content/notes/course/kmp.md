---
public: true
title: "前缀函数与 KMP"
series: "算法路线 · 字符串"
subject: "算法与竞赛"
section: "算法"
slug: "course/kmp"
order: 502
---

在 `abababacababaca` 里找 `ababaca`。前五个字符 `ababa` 都对上了，第六个读到 `b`，模式却要 `c`。把模式往右挪一挪，文本下标 0 到 4 的这段里，哪一截不用再比？

```text
文本  abababacababaca
原来  ababaca
挪动    ababaca
```

只挪一格，新开头是 `b`，肯定不行。挪两格，已经读过的最后三个字符 `aba` 正好又是模式的开头。于是留下 3 个字符，拿刚才没用上的 `b` 去比模式下标 3，能接上。

## 要留下的那段得同时站在两头

设已经匹配了 $j$ 个字符。新的起点如果落在这段里面，能留下来的部分必须是旧匹配的后缀，同时又要等于模式的前缀。因为旧匹配本身就是模式的前 $j$ 个字符，这两个条件只看模式就能判定。

一个串中相等的真前缀和真后缀称为 border。这里“真”指比整串短，允许长度为 0。记 $pi[i]$ 为模式从下标 0 到 $i$ 这一段的最长 border 长度。`ababa` 最长能留下 `aba`，所以 $pi[4]=3$。

| 当前前缀 | a | ab | aba | abab | ababa | ababac | ababaca |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 最长 border 长度 | 0 | 0 | 1 | 2 | 3 | 0 | 1 |

若留下 3 个还接不上，下一次为什么能直接看 $pi[2]$？因为任何更短的候选既是 `ababa` 的开头又是它的结尾，也就一定是 `aba` 的开头和结尾。反过来，`aba` 的 border 也全都能用。这条理由对任意长度都成立，反复令 $j=pi[j-1]$ 就会按从长到短的顺序列出全部备选，不会漏掉合适的起点。

## 表格也能用自己前面的格子

给前缀末尾添一个字符，新的非空 border 去掉最后一字，必然是原来前缀的一个 border。所以算 $pi[i]$ 时，先从 $pi[i-1]$ 出发，尝试接上模式下标 $i$ 处的字符。接不上就沿刚才的办法回退。以 `ababac` 为例，要接 `c` 时依次试长度 3、1、0，对面分别是 `b`、`b`、`a`，全失败，于是填 0。

KMP 查文本时采用同一个步骤。每次读完字符，$j$ 就是能贴在已读文本末尾的最长模式前缀长度。若正好贴完整个模式，记下起点，再回到模式的最长 border，给相互重叠的下一次出现留位置。

输入先给文本，再给模式，均为非空小写英文串，长度各不超过 $10^6$。输出出现次数及所有从 0 开始的起点。下例输出 `2 2 8`。

```text
abababacababaca
ababaca
```

```cpp
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    string s, p;
    cin >> s >> p;
    int n = int(s.size()), m = int(p.size());
    vector<int> pi(m);
    auto extend = [&](int j, char ch) {
        while (j > 0 && p[j] != ch) j = pi[j - 1];
        if (p[j] == ch) ++j;
        return j;
    };
    for (int i = 1; i < m; ++i)
        pi[i] = extend(pi[i - 1], p[i]);

    vector<int> starts;
    int j = 0;
    for (int i = 0; i < n; ++i) {
        j = extend(j, s[i]);
        if (j == m) {
            starts.push_back(i - m + 1);
            j = pi[m - 1];
        }
    }
    cout << starts.size();
    for (int pos : starts) cout << ' ' << pos;
    cout << '\n';
}
```

文本长 $n$，模式长 $m$。每读一个字符，匹配长度最多增加 1，每次回退至少减少 1。匹配长度从 0 开始又不会变成负数，所以建表和查文本各自的回退总次数都不超过读过的字符数。时间 $O(n+m)$，除输入外，表和 $k$ 个起点共占 $O(m+k)$ 空间。

若匹配成功后把 $j$ 清零，在 `aaaaa` 里找 `aaa` 会漏掉谁？只剩起点 0，漏掉 1 和 2。保留 $pi[2]=2$，后面每读一个 `a` 就能再记一次。

失配时回到哪个前缀，可对照 OI Wiki [前缀函数与 KMP 算法](https://oi-wiki.org/string/kmp/)。
