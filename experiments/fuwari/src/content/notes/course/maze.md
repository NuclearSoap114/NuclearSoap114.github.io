---
public: true
title: "迷宫 BFS 与最短路还原"
series: "算法路线 · 搜索与分治"
subject: "算法与竞赛"
section: "算法"
slug: "course/maze"
order: 660
---

从 `S` 走到 `T`，每步只能向上、右、下、左走一格，分别写作 `U R D L`。`.` 是空地，`#` 是墙。下面的迷宫最少走几步？把走法按顺序写出来。

```text
3 6
##...#
S..#.T
##...#
```

往右走两步，再往右就会撞墙。绕上去和绕下去都行，横着至少走 5 步，还得离开中间一行再回来，至少再走 2 步。两条路都能用 7 步走完。要是 BFS 只给终点写了个 7，怎么知道刚才走了哪一条？

## 每格只记走进来的一步

可以让队列里的每个格子带着走到这里的整串方向。可在一条长廊里，走到下一格就得把前面的路再抄一遍。改成在每格记一个方向就够了。譬如某格记着 `D`，说明是从上面往下走进来的，上一格就在它正上方。

把每个能走的格子当成一个点。取出队首时，按 `U R D L` 检查四个邻居，先排除越界和墙，只有从没入过队的格子才记方向并入队。样例中行和列都从 0 编号。

| 步数 | 首次发现的坐标 | 走进来的方向 |
| ---: | --- | --- |
| 0 | (1,0) | 起点 |
| 1 | (1,1) | R |
| 2 | (1,2) | R |
| 3 | (0,2)，(2,2) | U，D |
| 4 | (0,3)，(2,3) | R，R |
| 5 | (0,4)，(2,4) | R，R |
| 6 | (1,4) | D |
| 7 | (1,5) | R |

第 5 层上面那格先出队，给 (1,4) 记下 `D`。下面那格再往上走也能到，这次就跳过。每步代价相同，BFS 按步数从少到多出队。假如有更短的路，那条路的倒数第二格就该更早出队，先给这里写上方向了。

## 退回去时，照抄字母还是写它的反方向？

在终点读到 `R`，手上记 `R`，脚下却要往左退。接着读到 `D`，记 `D`，往上退。每退一步，第一次到达该格的步数就少 1，最后一定退到起点。一路读出 `RDRRURR`，最后一步先读到了，所以只要把这一串倒过来。直接拿原串从起点走，第二步就会撞墙。

首行输入行数和列数 $1\le n,m\le1000$，接着输入 $n$ 行，每行 $m$ 个字符，保证 `S` 和 `T` 各一个。无路只输出 `-1`，有路输出最少步数，下一行写任意一条最短路线。上面的输入会得到

```text
7
RRURRDR
```

```cpp
#include <algorithm>
#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<string> grid(n);
    pair<int, int> start, target;
    for (int r = 0; r < n; ++r) {
        cin >> grid[r];
        for (int c = 0; c < m; ++c) {
            if (grid[r][c] == 'S') start = {r, c};
            if (grid[r][c] == 'T') target = {r, c};
        }
    }

    const string step = "URDL";
    const int dr[] = {-1, 0, 1, 0};
    const int dc[] = {0, 1, 0, -1};
    vector<vector<int>> enter(n, vector<int>(m, -1));
    queue<pair<int, int>> q;
    enter[start.first][start.second] = 4;
    q.push(start);
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop();
        for (int d = 0; d < 4; ++d) {
            int x = r + dr[d], y = c + dc[d];
            if (x < 0 || x >= n || y < 0 || y >= m) continue;
            if (grid[x][y] == '#' || enter[x][y] != -1) continue;
            enter[x][y] = d;
            q.push({x, y});
        }
    }

    auto [r, c] = target;
    if (enter[r][c] == -1) {
        cout << -1 << '\n';
        return 0;
    }
    string path;
    while (enter[r][c] != 4) {
        int d = enter[r][c];
        path += step[d];
        r -= dr[d];
        c -= dc[d];
    }
    reverse(path.begin(), path.end());
    cout << path.size() << '\n' << path << '\n';
}
```

`enter` 中的 0 到 3 对应四个方向，4 单独标起点，免得从邻居又走回来。行号向下增大，列号向右增大，所以向下走的行号变化量是 1，回溯时再减去这个 1。每格最多入队一次，检查四个方向。回溯也不会重复经过同一格，时间和空间都是 $O(nm)$。

把第一行的中间通道封住，改成 `######`，还能怎么走？只剩 `RRDRRUR`。第三行也封住，队列清空时终点还留着 `-1`，此时不能拿它当方向下标。

四邻格怎样入队可看 OI Wiki 的 [BFS（搜索）](https://oi-wiki.org/search/bfs/)。想再练一次还原路径，可以做 [CSES · Labyrinth](https://cses.fi/problemset/task/1193/)，留意题面改用 `A`、`B`，并要求先输出 `YES` 或 `NO`。
