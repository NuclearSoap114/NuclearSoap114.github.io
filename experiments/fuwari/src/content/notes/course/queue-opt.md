---
public: true
title: "单调队列优化 DP"
series: "算法路线 · 进阶技巧"
subject: "算法与竞赛"
section: "算法"
slug: "course/queue-opt"
order: 487
---

从第 0 格起跳，每次只能往前跳两格或三格，必须落在第 7 格结束。第 1 到第 7 格的分数依次是 `100 -4 2 5 4 -1 3`，踩到哪格就拿哪格的分。看起来最值钱的第 1 格，能不能跳过去拿到？

第一跳至少两格，之后又不能往回走，那 100 分始终拿不到。若给到不了的第 1 格也记一个 0 分，第 3 格仍能从起点直接跳来，看不出错误。第 4 格就露馅了，明明只能从第 2 格跳来，应该拿 $-4+5=1$ 分，程序却能从第 1 格凭空起跳，拿到 5 分。

## 把能起跳的位置框出来

设步长最小为 $L$、最大为 $R$。令 $f[i]$ 为到达第 $i$ 格的最高分。到达同一格，往后能走的路都一样，只须留下最好的前缀。要正好跳到 $i$，上一次落脚处 $j$ 必须满足 $i-R\le j\le i-L$。因此只对其中非负且能到达的下标取最大值。

$$
f[i]=a_i+\max_{i-R\le j\le i-L} f[j].
$$

起点 $f[0]=0$，找不到合法前驱就把 $i$ 标成不可达。逐格扫描窗口要 $O(n(R-L+1))$ 时间。把两次相邻查询写在一起，$[i-R,i-L]$ 变成 $[i-R+1,i-L+1]$，每次只换掉两头各一项。

## 刚算出的分数还得等几格

处理 $i$ 时，新进窗口的是 $i-L$。若把刚算出的 $i-1$ 立刻拿来用，$L>1$ 时就偷偷允许了跳一格。另一个端点也要留心，$i-R$ 还能恰好跳 $R$ 格，只有更小的下标才过期。

把可用下标按进入顺序排队。若新下标的分数不低于队尾，它又过期得更晚，那么今后每次能选旧队尾时也能选它，旧的就可以删掉。不断从尾部删，剩下的分数从头到尾严格递减，队首恰好给出最大值。

样例里 $f[2]=-4$，$f[3]=2$。处理第 5 格时，刚进队的 3 号赶走 2 号，得到 $f[5]=2+4=6$。到第 7 格时，5 号终于能当起点，沿 $0\to3\to5\to7$ 拿到 9 分。

第一行输入 $1\le L\le R\le n\le2\times10^5$，顺序为 `n L R`。第二行是 $n$ 个绝对值不超过 $10^9$ 的整数。输出到达第 $n$ 格的最高分，走不到就输出 `IMPOSSIBLE`。

```text
7 2 3
100 -4 2 5 4 -1 3
```

输出为

```text
9
```

```cpp
#include <deque>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, L, R;
    cin >> n >> L >> R;
    const long long none = -(1LL << 60);
    vector<long long> f(n+1, none);
    f[0] = 0;
    deque<int> d;
    for (int i = 1; i <= n; ++i) {
        int x;
        cin >> x;
        while (!d.empty() && d.front() < i-R)
            d.pop_front();
        int j = i-L;
        if (j >= 0 && f[j] != none) {
            while (!d.empty() && f[d.back()] <= f[j])
                d.pop_back();
            d.push_back(j);
        }
        if (!d.empty()) f[i] = f[d.front()] + x;
    }
    if (f[n] == none) cout << "IMPOSSIBLE\n";
    else cout << f[n] << '\n';
}
```

每个下标至多进出一次，总时间 $O(n)$。队列里至多 $R-L+1$ 项，还保留了整张 $f$ 表，所以空间是 $O(n)$。

只许跳两格时，五格全 0 也到不了终点。改成四格 `0 -5 0 -2`，答案是 $-7$。遇到负分就清空队列会把唯一能走通的路径删掉。

更多转移窗口的拆法见 OI Wiki 的[单调队列/单调栈优化](https://oi-wiki.org/dp/opt/monotonic-queue-stack/)。
