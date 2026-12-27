---
public: true
title: "虚函数还在，怎么成了「父父父」？"
series: "C++"
subject: "C++"
section: "对象与多态"
slug: "code/cpp-virtual"
order: 327
---

父类的 `plain()` 和 `name()` 都返回「父」。子类把两个函数都写了一遍，都返回「子」。用 `Base&` 来调三次，哪一回能喊出「子」？

```cpp
#include <iostream>

struct Base {
    const char* plain() const { return "父"; }
    virtual const char* name() const { return "父"; }
};

struct Child : Base {
    const char* plain() const { return "子"; }
    const char* name() const override { return "子"; }
};

int main() {
    Child c;
    Base& r = c;
    std::cout << r.plain() << r.name() << r.Base::name() << '\n';
}
```

```text
父子父
```

- `r.plain()` 得「父」。`plain` 是普通成员函数，通过 `Base&` 调它，找到的就是 `Base::plain`。
- `r.name()` 得「子」。`name` 是虚函数。`r` 引用的那部分属于一个完整的 `Child`，调用的是 `Child::name`。
- `r.Base::name()` 又得「父」。这回写明了 `Base::`，点名调父类。

## 只删一个 `&`

把 `Base& r = c;` 改成 `Base r = c;`，输出就成了 `父父父`。

`virtual` 还在，变的是中间那一声。跟 `Animal copy = dog;` 一样，这里发生了对象切片。`r` 自己就是个新建的 `Base`。按实际对象去找 `name`，找到的也只能是父类那一份。

## 把 `&` 放回来，删掉 `virtual` 呢？

这次先过不了编译。`Child::name` 后面还写着 `override`，编译器会检查它有没有覆盖基类的虚函数。

再删掉 `override`，就能跑出另一组 `父父父`。这回 `r` 还引用着原来那个对象，只是 `name` 跟 `plain` 一样，成了普通成员函数。
