---
public: true
title: "读完数字再读整行"
series: "算法路线 · 编程起步"
subject: "算法与竞赛"
section: "算法"
slug: "course/io-lines"
order: 586
---

留言单第一行的 3 表示下面有三条留言，每条独占一行。第一条写了两个单词，第二条整行空着，第三条开头有两个空格。给留言加行号时，空行也占一个号，原来的空格都得留着。

```text
3
red fox

  blue
```

输出时把原文放在一对方括号之间，这样空格也看得出来。

```text
1 [red fox]
2 []
3 [  blue]
```

用 `std::cin >> word` 读字符串，会先跳过空格和换行，遇到下一个空白就停。按这个办法连读三次，读出来的是 `red`、`fox` 和 `blue`。第二条留言跑哪儿去了？

## 数字读完，光标还在第一行

用 `std::string line;` 准备一个能存一串文字的变量。`std::getline(std::cin, line)` 从当前位置读到本行末尾，把换行符之前的内容交给 `line`，顺便取走那一个换行符。若一上来就是换行符，它也会成功读出一个空字符串。

先用 `std::cin >> n` 读数字 3。读完这个数字，第一行末尾的换行符还留在输入里。接着调用第一次 `getline`，它拿到的是数字之后、第一行结束之前的内容。样例里这里正好是空的。如果把它当第一条留言，第一条就凭空变成了空行，第三条则留在输入里没有读到。

这里约定数字独占第一行，后面至多有些空格。先额外调用一次 `getline` 把这一行剩下的内容读完。之后每调一次才是真正的一条留言。不能改成“读到非空行为止”，因为空行本身就能占一条。

## 给空行也留一个编号

第一行是 $0\le n\le10^4$，数字后至多有 200 个空格。随后恰好有 $n$ 行，每行至多 200 个可打印的英文字符或空格，也可以为空。依次输出从 1 开始的编号、一个空格以及带方括号的留言。

```cpp
#include <iostream>
#include <string>

int main() {
    int n;
    std::cin >> n;
    std::string line;
    std::getline(std::cin, line);
    for (int i = 1; i <= n; ++i) {
        std::getline(std::cin, line);
        if (!line.empty() && line.back() == '\r') {
            line.pop_back();
        }
        std::cout << i << " [" << line << "]\n";
    }
}
```

有的文本文件在行尾写两个字符 `\r\n`。如果读完 `\n` 后，字符串最后还留着一个回车 `\r`，就用 `pop_back()` 把它删掉。`back()` 是看最后一个字符，前面得用 `!line.empty()` 确认有字符可看。普通空格不受影响。

每个字符只读写常数次。设留言总字符数为 $S$，最长一行有 $L$ 个字符，算上行号和换行，按题目给的行数范围，总时间为 $O(n+S+1)$。一次只留一行，留言占用 $O(L+1)$ 空间。

试着在第一行的 2 后面多敲三个空格。第二行空着，第三行输入一个空格加 `x`。输出应依次是 `1 []` 和 `2 [ x]`。若只多读走一个字符，就会把第一行剩余的两个空格当成第一条留言。

字符串的读入可看 OI Wiki 的 [string](https://oi-wiki.org/lang/csl/string/)。数字后紧接整行读取的做法见 [cppreference 的 std::getline](https://en.cppreference.com/w/cpp/string/basic_string/getline.html)。
