---
public: true
title: "函数、传值与引用"
series: "算法路线 · 编程起步"
subject: "算法与竞赛"
section: "算法"
slug: "course/functions"
order: 584
---

甲盒有 8 颗珠子，乙盒有 3 颗。依次尝试从甲往乙搬 5、4、2 颗。每次必须搬够指定数量，不够就整次放弃。最后两盒各有多少颗，成功了几次？

第一次搬完还剩 3 颗，第二次要 4 颗，只好放弃。第三次要 2 颗，够了。若把“试着搬一次”单独写成一段代码，每次只把两个盒子的数量和这次要搬的数量交给它，能让外面的两个数跟着变吗？

## 传进去的究竟是哪一份数

先想象写了一个函数，开头是 `bool moveBeads(int from, int to, int need)`。函数就是一段有名字的代码。调用 `moveBeads(a, b, 5)` 时，括号里的三项按顺序交给 `from`、`to`、`need`。`bool` 表示这次调用结束后会给出一个真假结果，成功返回 `true`，失败返回 `false`。

按上面的写法，`from` 和 `to` 各自拿到一份复制的整数。函数里把 8 减到 3、把 3 加到 8，改掉的是这两份副本。函数结束，外面的 `a` 还是 8，`b` 还是 3。第二次调用会误以为还有 8 颗，居然连 4 颗也搬得动了。

把前两个参数改成 `int& from` 和 `int& to`。这里的 `&` 表示引用。调用时，`from` 成了 `a` 在这次函数里的另一个名字，改它就会改到 `a`。`to` 和 `b` 也是同样的关系。要搬多少颗只用来看一眼，`need` 继续按值传递即可。

## 什么时候提前返回

拿到请求，先看甲盒的数量。若不够，`return false;` 当场结束这次调用，两盒都还没有动过。若够了，甲减多少，乙就加多少，最后 `return true;`。回到 `main` 后，`if` 用这个真假结果决定要不要给成功次数加一。

第一行输入 `a b q`，表示两盒的初始数量和请求数。随后读 $q$ 个正整数，表示每次想搬多少颗。两个初值都在 0 到 $10^9$ 之间，$1\le q\le10^5$，每次至多请求 $10^9$ 颗。输出成功次数、甲盒余量和乙盒余量。

```text
8 3 3
5 4 2
```

输出为

```text
2 1 10
```

```cpp
#include <iostream>

bool moveBeads(int& from, int& to, int need) {
    if (from < need) {
        return false;
    }
    from = from - need;
    to = to + need;
    return true;
}

int main() {
    int a, b, q;
    std::cin >> a >> b >> q;
    int success = 0;
    for (int i = 0; i < q; ++i) {
        int x;
        std::cin >> x;
        if (moveBeads(a, b, x)) {
            ++success;
        }
    }
    std::cout << success << ' ' << a << ' ' << b << '\n';
}
```

同一个请求只调用一次。若为打印结果又调用一遍，只要还够搬，就会真的再搬一次。这里每次调用只做一次判断和至多两次加减，处理所有请求用 $O(q)$ 时间，额外空间 $O(1)$。两盒总量始终不超过 20 亿，常用的 32 位 `int` 放得下。

甲有 5 颗，乙有 2 颗，依次申请 5 颗和 1 颗，输出应是 `1 0 7`。若把不够的判断改成 `from <= need`，第一笔恰好够搬的请求反而会被拒绝。

## lambda 怎么知道盒里还剩几颗

按开头的顺序搬，每次动手前都问一句“甲盒里还够搬 4 颗吗？”在 `main` 里读完初值、进入循环前加上这句。

`auto enough = [&](int need) { return a >= need; };`

等号右边是 lambda 表达式，`auto` 让编译器根据它推断 `enough` 的类型。像调用函数那样写 `enough(4)`，4 就传给了 `need`。可 `a` 没传进去，怎么也能用？这里的 `[&]` 表示按引用捕获，读的就是 `main` 里的那个 `a`。

在循环的 `if` 前加一句 `std::cout << enough(4) << ' ';`。三次读到的 `a` 依次是 8、3、3，原来的输出前会多出 `1 0 0`。换成按值捕获 `[=]` 再试，三次看的都是定义时复制的 8，就会多出 `1 1 1`。两种写法见 OI Wiki [Lambda 表达式的捕获子句](https://oi-wiki.org/lang/lambda/#capture-捕获子句)。

参数和返回值可参看 OI Wiki 的[函数](https://oi-wiki.org/lang/func/)，同一对象为什么能有两个名字见[引用](https://oi-wiki.org/lang/reference/)。
