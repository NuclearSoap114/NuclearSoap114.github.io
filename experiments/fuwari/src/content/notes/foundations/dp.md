---
public: true
title: "动态规划的状态与转移"
series: "基础补记"
subject: "算法与竞赛"
section: "算法"
slug: "foundations/dp"
order: 301
---

一排数 `4 5 4`，任选几个求最大和，不能选相邻的数，允许一个也不选。

只看前两个数，选 `5` 最赚。等最后一个 `4` 出来，选过 `5` 的方案只能停在 5 分。倒是刚才落后 1 分的方案，现在能拿到 <span class="short-result">$4+4=8$ 分。</span>

如果每轮只留一个最大值，那个拿了 4 分的方案去哪里找？

## 选了末尾，就往前退两格

第 $i$ 个数记作 $a_i$，从 1 开始编号。把问题缩小到前 $i$ 个数，能拿到的最大和记为 $f[i]$。这就是一个状态。求它时，按最后一个数选没选分两种情况。

- 跳过 $a_i$，在前 $i-1$ 个数里照原规则选，最好能拿到 $f[i-1]$。
- 选上 $a_i$，紧挨着的 $a_{i-1}$ 就不能选了。只需在前 $i-2$ 个数里照原规则选，最好能拿到 $f[i-2]+a_i$。

第二种情况里，无论前 $i-2$ 个数具体选了哪些，中间都空出了一格，接上 $a_i$ 绝不会冲突。每种方案加的分又都一样，所以这批方案里只保留最大值就够了。

于是得到状态转移式。对 $i\ge 2$，$f[i]=\max(f[i-1],f[i-2]+a_i)$。开头那 4 分一直存在 $f[1]$ 里。

| 前缀 | 跳过末尾 | 选上末尾 | 最大和 |
| --- | ---: | ---: | ---: |
| 空 | — | — | 0 |
| 4 | 0 | 4 | 4 |
| 4 5 | 4 | 5 | 5 |
| 4 5 4 | 5 | 4 + 4 | 8 |

## 为什么得先算出 next

空前缀 $f[0]=0$，只有一个数时 $f[1]=\max(0,a_1)$。按前缀长度从小到大算，每轮只读前两项。下面让两个变量都从 0 起步，第一次循环恰好算出 $f[1]$。

```cpp
long long bestSum(const std::vector<long long>& a) {
    long long older = 0, last = 0;
    for (long long x : a) {
        long long next = std::max(last, older + x);
        older = last;
        last = next;
    }
    return last;
}
```

试着把 `older = last` 提到求 `next` 之前。读到第二个数时，两个变量就都是 4 了，程序会把相邻的 `4 5` 一起选进去。拿这两个数就能测出更新顺序写反的错误。

这段代码扫描一遍，时间 $O(n)$，额外空间 $O(1)$，假设求和在 `long long` 范围内。全是负数时返回 0，正好对应题目允许空选的条件。

延伸阅读可看 [CP-Algorithms 的自底向上递推](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html#bottom-up-dynamic-programming)。
