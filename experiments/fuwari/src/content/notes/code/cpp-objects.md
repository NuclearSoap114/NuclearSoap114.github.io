---
public: true
title: "三个名字，几个圆？"
series: "C++"
subject: "C++"
section: "对象与多态"
slug: "code/cpp-objects"
order: 324
---

## 只改了一个半径，怎么打印出两个 10？

`Circle` 是一个类，规定每个圆都有一个半径 `radius`。`a` 和 `b` 是两个独立的对象，各存一份半径，初值分别是 2 和 5。

```cpp
#include <iostream>

class Circle {
public:
    double radius;
};

int main() {
    Circle a{2}, b{5};
    Circle& alias = a;
    alias.radius = 10;
    std::cout << a.radius << ' ' << alias.radius << ' ' << b.radius << '\n';
}
```

```text
10 10 5
```

`Circle& alias = a;` 里的 `&` 表示 `alias` 是 `a` 的**引用**。这行给 `a` 起了另一个名字，眼下仍然只有两个圆。

所以 `alias.radius = 10;` 改的就是 `a.radius`。前两项用两个名字读了同一个半径，第三项读的是 `b.radius`，还是 5。

## 什么时候才有第三个圆？

只去掉声明里的 `&`，把那一行改成 `Circle alias = a;`，再跑一次。

```text
2 10 5
```

这次 `alias` 是第三个圆。它从 `a` 那里得到初始半径 2，随后改的是自己那一份，所以第一项还是 2。

如果把打印那行挪到 `alias.radius = 10;` 前面，两种写法的输出就一样了。只看半径相等，还分不清是两个圆，还是一个圆有两个名字。
