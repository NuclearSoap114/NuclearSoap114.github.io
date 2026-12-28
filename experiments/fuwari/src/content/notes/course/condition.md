---
public: true
title: "条件分支与短路"
series: "算法路线 · 编程起步"
subject: "算法与竞赛"
section: "算法"
slug: "course/condition"
order: 580
---

12 颗糖分给 3 个人，每人 4 颗，刚好分完。换成 5 个人，剩 2 颗。人数填成 0 时，连余数都没法算。

这次要求程序回答三种结果。有人且能平均分完，输出 `YES`。有人却会剩糖，输出 `NO`。没人来领，单独输出 `EMPTY`。每人可以分到零颗，但人数为零时，连“每人几颗”都没法算。

## 把两道判断放在一起

把糖果数和人数分别存进 `candy` 和 `people`。C++ 用 `%` 求整数相除的余数。`12 % 5` 得 2，`12 % 3` 得 0。判断能否分完，要看 `candy % people == 0` 是否成立。这里的 `==` 是询问两边相不相等，单个 `=` 用来赋值。把这里写成 `candy % people = 0`，余数表达式又不能接收赋值，编译就过不了。

若人数为 0，整数取余没有定义，程序可能当场退出。算余数之前先问人数是否大于 0，用 `&&` 把两项要求连起来。

`people > 0 && candy % people == 0`

读作“有人，并且余数为零”。程序先算左边。左边不成立，不管右边结果是什么，两项都成立这件事已经不可能了，右边就不再执行。这个行为叫短路。把两项调换位置，数学上看似要求一样，运行时却会先拿 0 当除数。

## 一组输入只走一个分支

`if` 后面写条件，成立就执行紧跟着的大括号。没走进去才轮到 `else if`，若它也没走进去，就执行最后的 `else`。一旦选中一段，后面的分支都跳过。

第一行输入测试次数 $1\le t\le10^5$，接着每行两个整数，分别是糖果数和人数，都在 0 到 $10^9$ 之间。每组输出一行。

```text
4
12 3
12 5
12 0
0 4
```

输出为

```text
YES
NO
EMPTY
YES
```

```cpp
#include <iostream>

int main() {
    int t;
    std::cin >> t;
    for (int i = 0; i < t; ++i) {
        int candy, people;
        std::cin >> candy >> people;
        if (people > 0 && candy % people == 0) {
            std::cout << "YES\n";
        } else if (people == 0) {
            std::cout << "EMPTY\n";
        } else {
            std::cout << "NO\n";
        }
    }
}
```

走到最后的 `else` 时，第二个判断已排除了 0 人。人数又不会是负数，第一项判断失败就只能是余数非零。因此三个分支恰好回答了全部情况。每组最多判断几次，处理 $t$ 组用 $O(t)$ 时间，只用几个整数，额外空间 $O(1)$。

试把 `else if` 改成另一个单独的 `if`，拿 `12 3` 走一遍。第一个 `if` 会输出 `YES`，第二个 `if` 不成立，又走了跟在它后面的 `else`，多输出一行 `NO`。再想想 `0 0` 在原程序里落到哪一支。先算 `people > 0`，结果为假，右边的取余就跳过了。接着走进 `else if`，输出 `EMPTY`。

分支的执行次序可看 OI Wiki 的[分支](https://oi-wiki.org/lang/branch/)。逻辑运算中的短路规则见 [cppreference 的 Logical operators](https://en.cppreference.com/w/cpp/language/operator_logical.html)。
