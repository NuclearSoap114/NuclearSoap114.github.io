---
public: true
title: "同一个等号，复制构造还是赋值？"
series: "C++"
subject: "C++"
section: "对象与多态"
slug: "code/cpp-copy"
order: 325
---

同一个等号，先看左边有没有对象。

`Mark b = a;` 这一行才有了 `b`，用的是复制构造。`c = a;` 执行前，`c` 已经有个分数了，哪怕是 0。这次用的是赋值运算符。

把两个等号放进同一个 `main`。给赋值也加一句输出，免得它悄悄把 0 改成了 80。

```cpp
#include <iostream>

struct Mark {
    int score;

    Mark(int s) : score(s) { std::cout << "建 "; }
    Mark(const Mark& other) : score(other.score) {
        std::cout << "复制 ";
    }
    Mark& operator=(const Mark& other) {
        score = other.score;
        std::cout << "赋值 ";
        return *this;
    }
    ~Mark() { std::cout << "销" << score << ' '; }
};

int main() {
    Mark a(80);
    {
        Mark b = a;
        b.score = 95;
    }
    Mark c(0);
    c = a;
}
```

```text
建 复制 销95 建 赋值 销80 销80
```

`b` 只活到里面那对花括号结束。看到 `销95` 的时候，`c` 还没建。改掉的是 `b` 自己那份分数，`a` 还留着 80，随后又把它赋给了 `c`。

## 两个 `销80`，哪个是 `a`？

在 `c = a;` 下面补一行 `c.score = 60;`，末尾就成了 `销60 销80`。同一层里，后建的 `c` 先析构。最后一个才是 `a`。

这里特意把复制构造和赋值写出来看输出。平常这个类只有一个 `int` 成员，用编译器生成的复制操作就够了。
