---
public: true
title: "对象切片后，小黑几岁？"
series: "C++"
subject: "C++"
section: "对象与多态"
slug: "code/cpp-slice"
order: 326
---

小黑两岁。把它交给 `Animal&`、`Animal*` 和 `Animal`，再让小黑过一次生日，谁还说它两岁？

```cpp
#include <iostream>

class Animal {
    int age;
public:
    explicit Animal(int n) : age(n) {}
    int years() const { return age; }
    void birthday() { ++age; }
};

class Dog : public Animal {
public:
    explicit Dog(int n) : Animal(n) {}
};

int main() {
    Dog dog(2);
    Animal& ref = dog;
    Animal* ptr = &dog;
    Animal copy = dog;

    dog.birthday();
    std::cout << ref.years() << ' ' << ptr->years() << ' '
              << copy.years() << '\n';

    ref = copy;
    std::cout << dog.years() << ' ' << ptr->years() << '\n';

    // ref.birthday();
    // std::cout << dog.years() << ' ' << copy.years() << '\n';
}
```

```text
3 3 2
2 2
```

年龄存在 `Animal` 里。`ref` 是小黑身上这部分的别名，`ptr` 指着同一处，所以两个地方读出来都是 3。

只有 `Animal copy = dog;` 另外建了一个 `Animal`。它只复制了基类那一部分，这叫**对象切片**。复制那会儿小黑两岁，`copy` 就一直记着 2。

把这一行换成 `Dog copy = dog;`，打印出来的年龄也一样。年龄只告诉我们副本是独立的。要看到副本的类型有什么影响，可以再试试[让它调一个虚函数](/notes/code/cpp-virtual/)。

## 小黑怎么又两岁了？

- `Animal& ref = dog;` 给引用找到了它要绑定的对象。
- `ref = copy;` 左边已经有对象了。这一笔赋值把 `copy` 里的 2 写回了小黑的 `age`，连 `ptr` 读到的也变成了 2。

如果还拿不准 `ref` 现在跟着谁，去掉 `main` 末尾两行的 `//` 再跑一次。多出来的一行是 `3 2`。过生日的还是小黑。
