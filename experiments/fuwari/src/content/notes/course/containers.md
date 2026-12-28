---
public: true
title: "栈与队列"
series: "算法路线 · 搜索与分治"
subject: "算法与竞赛"
section: "算法"
slug: "course/containers"
order: 420
---

打印机里排着三份文件，编号依次是 7、4、9。先印两份，把刚印完的那份取回来，排到队尾重印。此刻下一份要印的文件和纸堆最上面那份各是几号？

9 还没印过，排在重新入队的 4 前面。刚印好的两张纸叠在一起，拿走上面的 4，下面就露出了 7。这两处都在存文件编号，取的方向却刚好相反。

## 给两列数字标上方向

约定 `A x` 把文件 $x$ 加到队尾，`P` 印一份放到纸堆顶，`R` 把堆顶的文件取回来，排到队尾。后两种操作各输出这次移动的编号，没东西可拿就输出 `EMPTY`，原地不动。

| 操作后 | 待印，从队首到队尾 | 已印，从栈底到栈顶 |
| --- | --- | --- |
| 加入三份 | 7 4 9 | 空 |
| P | 4 9 | 7 |
| P | 9 | 7 4 |
| R | 9 4 | 7 |
| P | 4 | 7 9 |

待印文件先进先出，用队列 `queue`。已印文件后进先出，用栈 `stack`。把表的第一行当作起点，印一份只会动左列的开头和右列的末尾。取回来时动的是两列的末尾。每步都保留了其余文件的相对顺序，所以下次仍能从对应的一端拿到题目指定的文件。编号即使重复也没关系，每次只挪一份。

## 先把编号抄下来

第一行读操作数 $q$，随后每行一条指令。取 $1\le q\le 2\times 10^5$，编号为不超过 $10^9$ 的正整数。照表做完，再把队尾剩下的 4 也印出来，可以这样输入。

```text
8
A 7
A 4
A 9
P
P
R
P
P
```

输出依次为

```text
7
4
4
9
4
```

```cpp
#include <iostream>
#include <queue>
#include <stack>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    queue<int> waiting;
    stack<int> printed;
    while (q--) {
        char op;
        cin >> op;
        if (op == 'A') {
            int x;
            cin >> x;
            waiting.push(x);
        } else if (op == 'P') {
            if (waiting.empty()) {
                cout << "EMPTY\n";
                continue;
            }
            int x = waiting.front();
            waiting.pop();
            printed.push(x);
            cout << x << '\n';
        } else {
            if (printed.empty()) {
                cout << "EMPTY\n";
                continue;
            }
            int x = printed.top();
            printed.pop();
            waiting.push(x);
            cout << x << '\n';
        }
    }
}
```

`pop()` 只负责移除，得在它之前用 `front()` 或 `top()` 读出编号。若把 `int x` 写成 `int& x`，文件移走后再读这个引用就失效了。空的时候也不能读，所以两处 `empty()` 都放在取值之前。

用数组模拟待印队伍时，若每印一份都把后面的数往前挪一格，排满再印完会挪出平方级的工作量。这里两个容器都用默认的双端队列存数据，端点操作各花 $O(1)$ 时间。总时间 $O(q)$，两处加起来最多存 $q$ 份，占 $O(q)$ 空间。

把样例最后两次 `P` 换成 `R` 和 `R` 试试。第一次取回 7，第二次输出 `EMPTY`。这时纸堆空了，待印队列里仍排着 9、4、7。

想自己用数组模拟这两个方向，可以看 OI Wiki 的[栈](https://oi-wiki.org/ds/stack/)和[队列](https://oi-wiki.org/ds/queue/)。
