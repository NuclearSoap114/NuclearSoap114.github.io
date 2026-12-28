---
public: true
title: "对拍与缩小反例"
series: "算法路线 · 基础算法"
subject: "算法与竞赛"
section: "算法"
slug: "course/stress"
order: 588
---

在 `2 0 0 1` 里找最长的一段连续上升的数，要求后一项**严格大于**前一项。答案是 2，最后那个 0 和 1 可以接起来。有人写的程序却报 3。要查出是哪一步错了，能不能把这四个数再删掉几个？

先去掉开头的 2，留下 `0 0 1`，正确答案仍是 2。若程序仍报 3，就继续删掉末尾的 1。剩下 `0 0`，正确答案是 1。程序若报 2，就该去找允许相等的那行判断了。每删一次都要重跑两种算法，看错误还能不能重现。

## 让两个函数各算一遍

先写一个看着慢、容易手查的 `slow`。枚举左端和右端，挨个看中间每对相邻的数。遇到一次前面大于或等于后面，这段就不合格。每个非空连续段都有唯一的一对端点，枚举完后，最长的合格段肯定被看过。

再写 `fast`。扫描到位置 $i$ 时，`run` 表示必须以这里结尾的最长上升段长度。若当前数比前一个大，原来的整段都能延长一格。若不大，任何包含上一项的段都会在这里断掉，只能从长度 1 重来。用 `best` 记所有结尾里最大的长度。这里约定数组至少有一个数，第一个数自己就能成段，所以两个长度都从 1 开始。

对同一份输入，比较两个函数的结果，这种检查叫对拍。两个函数都用 `const std::vector<int>&` 接收数组。`&` 让它们直接看原数组，`const` 表示不许通过这个参数改内容，防止第一个函数改完数据再交给第二个。

## 先试短数组，发现不同就停

让每个数只能选 0、1、2。长度 1 有 3 种，长度 2 有 9 种。给后者从 0 到 8 编号，每次把编号除以 3，余数填进一格，商留给下一格。例如编号 5 先余 2，商为 1，再余 1，得到 `2 1`。反过来从这两格能算回 $2+3\times1=5$。同理，每个长度为 $n$ 的数组都能用 $0$ 到 $3^n-1$ 中唯一的编号生成。

输入一个上限 $1\le N\le8$，依次检查长度 1 到 $N$。若不一致，第一行输出 `DIFF` 和长度，第二行列出反例，第三行依次输出慢解和快解。全部一致就输出 `OK` 和检查过的数组数。

```text
4
```

四种长度总共 $3+9+27+81=120$ 组，输出为

```text
OK 120
```

```cpp
#include <iostream>
#include <vector>

int slow(const std::vector<int>& a) {
    int n = int(a.size());
    int best = 0;
    for (int l = 0; l < n; ++l) {
        for (int r = l; r < n; ++r) {
            bool ok = true;
            for (int i = l; i < r; ++i) {
                if (a[i] >= a[i+1]) {
                    ok = false;
                    break;
                }
            }
            if (ok && r-l+1 > best) best = r-l+1;
        }
    }
    return best;
}

int fast(const std::vector<int>& a) {
    int n = int(a.size());
    int run = 1, best = 1;
    for (int i = 1; i < n; ++i) {
        if (a[i] > a[i-1]) ++run;
        else run = 1;
        if (run > best) best = run;
    }
    return best;
}

int main() {
    int limit;
    std::cin >> limit;
    int count = 0, total = 1;
    for (int n = 1; n <= limit; ++n) {
        total = total * 3;
        std::vector<int> a(n);
        for (int code = 0; code < total; ++code) {
            int x = code;
            for (int i = 0; i < n; ++i) {
                a[i] = x % 3;
                x = x / 3;
            }
            int p = slow(a);
            int q = fast(a);
            if (p != q) {
                std::cout << "DIFF " << n << '\n';
                for (int i = 0; i < n; ++i) {
                    if (i > 0) std::cout << ' ';
                    std::cout << a[i];
                }
                std::cout << '\n' << p << ' ' << q << '\n';
                return 0;
            }
            ++count;
        }
    }
    std::cout << "OK " << count << '\n';
}
```

## 故意改错一处试试

把 `fast` 中的 `>` 改成 `>=`，输入 4。第一行会变成 `DIFF 2`，接下来两行分别是 `0 0` 和 `1 2`。所有单元素数组都试过了，所以这确实是测试范围内长度最短的反例。修好后输入 1 和 2 分别会得到 `OK 3` 和 `OK 12`。

若数组里的整数随意取，长为 $n$ 的一组数据，慢解在整段严格上升时要花 $O(n^3)$ 时间，快解只花 $O(n)$。这里测试只用三种数，连续严格上升最多维持三项，慢解检查每段至多比较三次就会停。每组枚举 $O(n^2)$ 段，生成数组另花 $O(n)$ 时间。总组数是 $3+9+\cdots+3^N$，整个检查程序用 $O(3^N N^2)$ 时间和 $O(N)$ 空间。即使输入 8 全通过，也只说明这 9840 组答案一致。两个函数若都把题意看错，仍可能一起答错。

关于自动比较两份答案的做法见 OI Wiki [常见技巧](https://oi-wiki.org/contest/common-tricks/)中的对拍一节，测试范围的选取可对照[枚举](https://oi-wiki.org/basic/enumerate/)。
