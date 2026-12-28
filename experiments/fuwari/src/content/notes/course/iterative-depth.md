---
public: true
title: "迭代加深搜索"
series: "算法路线 · 搜索与分治"
subject: "算法与竞赛"
section: "算法"
slug: "course/iterative-depth"
order: 467
---

从房间 1 去房间 4，门只能沿箭头方向穿过，每过一扇门算一步。房间 1 有两扇门，先试通向 2 的那扇。

```text
1 → 2 → 3 → 4
1 → 3
```

顺着第一条路走到底，花了 3 步，可从 1 直接进 3，只要 2 步就到。想保留深度优先搜索一次只走一条路的写法，怎么让它先找出步数最少的答案？

## 这次最多走两步

给每次搜索一个步数上限。从 0 开始，没有找到就把上限加一，重新从 1 出发。这叫迭代加深。

上限为 0 时，只能看看自己是否已经在终点。放宽到 1 步，可以到 2 或 3。放宽到 2 步，先走 `1 → 2 → 3`，到 3 时步数已经用光，只能退回去。再试 `1 → 3`，同样在 3，这次却还剩一步，正好进 4。

如果在这一轮把 3 永久标成“来过”，第二条路就会被挡掉。到达同一个房间，手里还剩的步数不同，能做的事也不同。

## 只标记当前这条路

这次先记住从起点到当前位置经过了哪些房间。若下一步又绕回这条路上的旧房间，中间这一圈可以直接删掉，所得路线终点相同、步数更少。最短路不会需要这样的圈。退回上一层时要把标记撤掉，让别的路线还能用这间房。

输入第一行是房间数 $n$、单向门数 $m$、起点 $s$、终点 $t$ 和步数上限 $D$。房间编号从 1 到 $n$，$1\le n\le10^5$，每间最多有 3 扇向外开的门，$0\le D\le11$。接下来 $m$ 行每行 `u v` 表示能从 $u$ 到 $v$。若 $D$ 步内可到，输出最少步数，否则输出 `-1`。下例输出 `2`。

```text
4 4 1 4 3
1 2
2 3
3 4
1 3
```

```cpp
#include <iostream>
#include <vector>

std::vector<std::vector<int>> exits;
std::vector<int> onPath;

bool reach(int u, int target, int left) {
    if (u == target) return true;
    if (left == 0) return false;
    onPath[u] = 1;
    for (int v : exits[u]) {
        if (onPath[v]) continue;
        if (reach(v, target, left - 1)) {
            onPath[u] = 0;
            return true;
        }
    }
    onPath[u] = 0;
    return false;
}

int main() {
    int n, m, s, t, cap;
    std::cin >> n >> m >> s >> t >> cap;
    exits.resize(n + 1);
    onPath.resize(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        std::cin >> u >> v;
        exits[u].push_back(v);
    }
    for (int limit = 0; limit <= cap; ++limit) {
        if (reach(s, t, limit)) {
            std::cout << limit << '\n';
            return 0;
        }
    }
    std::cout << -1 << '\n';
}
```

固定上限时，搜索会尝试每一条步数没超限的无环路线，除非已经提前成功。假设第一次成功时上限为 $d$，那就有一条至多 $d$ 步的路。若能更短，前面某轮就该找到。所以输出 $d$，即使当前这一轮只找到了第一条路，也能保证最短。

每个房间至多有 3 个选择，上限为 $d$ 的一轮最多调用 $1+3+\cdots+3^d$ 次。把各轮再加起来仍是 $O(3^D)$。连建图在内时间上界 $O(n+m+3^D)$，图和标记占 $O(n+m)$，递归栈只要 $O(D+1)$。迭代加深会反复走浅层，不用把整层待搜索的状态都排进队列。对本题这种能把图完整存下来的情形，普通 BFS 也能做，而且每个房间只用出队一次。

把上限改为 2，样例还能到吗？仍然能。若先判 `left == 0` 就失败，再判是不是终点，恰好用完步数的 `1 → 3 → 4` 会被错过。

限制搜索深度与反复重启的做法可看 [OI Wiki 的《迭代加深搜索》](https://oi-wiki.org/search/iterative/)。
