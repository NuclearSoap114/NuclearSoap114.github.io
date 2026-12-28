---
public: true
title: "高精度比较与加减法"
series: "算法路线 · 进制与运算"
subject: "算法与竞赛"
section: "算法"
slug: "course/long-add"
order: 621
---

`00007` 和 `1000`，哪一个大？照字符串长度比，前一个多写了一位。可拿 7 元去付 1000 元，还差 993 元。要是题目把两个数都换成一百位的整数，连 `long long` 也装不下，得读成字符串，照着竖式逐位算。

## 比大小从左看，列竖式从右算

先去掉左边多余的零。整串都是零时留下一个 `0`。现在位数多的数一定大。比如最大的三位数只有 999，而最小的四位数已经是 1000。一般地，$k$ 位数最大是 $10^k-1$，多一位至少得有 $10^k$。

位数相同就从左往右比，第一处不同的数码决定大小。它大 1 带来的差，后面所有位加起来也补不上。等长的数字串可以直接用 C++ 的字符串比较。

把较大的数放上面，较小的放下面，右边对齐。为了让位置好数，把两串都倒过来存，下标 0 管个位，下标 1 管十位。短的那串已经读完时，往上算就当它是 0。算 $1000-7$ 时，十位上的两个 0 相减，还得扣掉刚才借给个位的那个 1。

| 列 | 扣掉上次的借位 | 写下 | 再借 |
| --- | ---: | ---: | ---: |
| 个 | $0-7=-7$ | 3 | 1 |
| 十 | $0-0-1=-1$ | 9 | 1 |
| 百 | $0-0-1=-1$ | 9 | 1 |
| 千 | $1-0-1=0$ | 0 | 0 |

负了就加 10，下一列再扣 1。下一列的 1 恰好值本列的 10，这一借一还不改变差。每列最小也只有 $0-9-1=-10$，借一次肯定够。大数减小数，最后不会欠下一位。倒过来存的结果是 `3990`，要删的是末尾那个 0。

加法正好反过来。连进位一起加，每列最多 $9+9+1=19$，写下个位，把十位交给下一列。算完最高位还可能多出一个 1，算 `999+1` 时就不能停在第三列。

## 一份输入算三行

一行读两个十进制非负整数 $A,B$，各有 1 到 $10^5$ 位，允许前导零。第一行在 `<`、`=`、`>` 中输出一个，表示原来 $A$ 和 $B$ 的关系。接着分别输出和与差的绝对值。

```text
00007 1000
```

输出为

```text
<
1007
993
```

```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <utility>

std::string trim(const std::string& s) {
    auto start = s.find_first_not_of('0');
    if (start == std::string::npos) return "0";
    return s.substr(start);
}

int main() {
    std::string a, b;
    std::cin >> a >> b;
    a = trim(a);
    b = trim(b);
    if (a == b) {
        std::cout << "=\n";
    } else if (a.size() < b.size() || (a.size() == b.size() && a < b)) {
        std::cout << "<\n";
        std::swap(a, b);
    } else {
        std::cout << ">\n";
    }
    std::reverse(a.begin(), a.end());
    std::reverse(b.begin(), b.end());
    std::string sum, diff;
    int carry = 0, borrow = 0;
    for (std::size_t i = 0; i < a.size(); ++i) {
        int x = a[i] - '0';
        int y = i < b.size() ? b[i] - '0' : 0;
        int total = x + y + carry;
        sum.push_back(char('0' + total % 10));
        carry = total / 10;

        int gap = x - y - borrow;
        borrow = (gap < 0);
        if (borrow) gap += 10;
        diff.push_back(char('0' + gap));
    }
    if (carry) sum.push_back('1');
    while (diff.size() > 1 && diff.back() == '0') diff.pop_back();
    std::reverse(sum.begin(), sum.end());
    std::reverse(diff.begin(), diff.end());
    std::cout << sum << '\n' << diff << '\n';
}
```

`find_first_not_of` 找第一个非零字符，找不到时会返回 `npos`。`'7' - '0'` 得到整数 7，加回 `'0'` 就能再写成字符。进位和借位各用一个变量，互不干扰。设输入总位数为 $n$，比较、翻转、逐位计算和输出都只需线性扫描，总时间和空间均为 $O(n)$。

试算 `0099 99`。先输出 `=`，再输出 `198` 和 `0`。若删零时把 `diff.size() > 1` 改成 `!diff.empty()`，最后一行会变成空行。若连长度都不检查，删光后再访问 `back()` 就越界了。

竖式的存储方向和逐位加减可以对照 OI Wiki 的[高精度计算](https://oi-wiki.org/math/bignum/)。
