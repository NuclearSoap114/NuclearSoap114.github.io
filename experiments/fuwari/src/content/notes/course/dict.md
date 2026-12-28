---
public: true
title: "有序集合与映射"
series: "算法路线 · 数据结构"
subject: "算法与竞赛"
section: "算法"
slug: "course/dict"
order: 422
---

仓库有三根木条，长度是 5、5、8。每张订单写一个最低长度，拿走一根够长的，够长的有好几根就选最短的。订单依次要 4、5、6，仓库能全接下来吗？

如果用 `set<int>` 记库存，插完三次，里面只有 5 和 8 两个键。第一单拿走 5，第二单只好拿 8，第三单落空。第二根 5 在录入时就丢了。

## 找到一个长度，再扣一根

有序集合 `set` 适合回答“有哪些长度”。每种长度再配一个数量，就成了有序映射 `map`。这里让键只保留有货的长度。开始时用 `{5: 2, 8: 1}` 表示，第一单过后还剩 `{5: 1, 8: 1}`，第二单过后只剩 `{8: 1}`。

订单要求至少 $x$。顺着长度从小到大找，第一个不小于 $x$ 的键就合适。它前面的全部太短，后面的都更长。容器的成员函数 `lower_bound(x)` 能直接定位到这里，返回一个指向键值对的迭代器。`it->first` 读长度，`it->second` 读写数量。找不到时会得到 `end()`，它指向最后一项之后，不能取值。

货到了就给对应的数量加一，出货时减一，减到零就删掉这个键。这样每轮查找前都能保证查到的长度确实有货。若忘记删零，只有一根 5 时连续来两张要 5 的单，程序会卖出同一根两次。

## 到货和下单穿插进行

第一行读事件数 $q$，随后每行 `+ x` 表示到货一根，`? x` 表示下一单。库存开始为空，$1\le q\le 2\times10^5$，$1\le x\le10^9$。每张订单输出拿到的长度，无货输出 $-1$，订单随即作废。

```text
7
+ 5
+ 5
+ 8
? 4
? 5
? 6
? 1
```

输出为

```text
5
5
8
-1
```

```cpp
#include <iostream>
#include <map>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    map<int, int> stock;
    while (q--) {
        char op;
        int x;
        cin >> op >> x;
        if (op == '+') {
            ++stock[x];
            continue;
        }
        auto it = stock.lower_bound(x);
        if (it == stock.end()) {
            cout << -1 << '\n';
            continue;
        }
        cout << it->first << '\n';
        if (--it->second == 0) stock.erase(it);
    }
}
```

到货用了 `stock[x]`。当键不存在时，它会先插入一个数量为零的新键，正合用。只想查库存时这么写，就会凭空添一条零库存，应用 `find`。还要注意 `erase(it)` 后不能再读这个迭代器。

设同时在库的长度种数最多是 $d$。查找和插入都能在 $O(\log(d+2))$ 时间内完成，按迭代器删除均摊 $O(1)$。总时间 $O(q\log(d+2))$，存键值对用 $O(d)$ 空间。

若订单改成要一根严格长于 5 的木条，初始库存里该选 8。把哪一行改掉？用 `stock.upper_bound(x)` 就能越过等于 5 的键。

不同容器处理重键的区别见 OI Wiki 的[关联式容器](https://oi-wiki.org/lang/csl/associative-container/)。
