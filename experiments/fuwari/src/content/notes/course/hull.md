---
public: true
title: "单调链求凸包"
series: "算法路线 · 计算几何"
subject: "算法与竞赛"
section: "算法"
slug: "course/hull"
order: 545
---

在方格纸上钉七枚图钉，坐标依次为 $(0,0)$、$(1,1)$、$(2,0)$、$(2,2)$、$(0,2)$、$(1,0)$、$(0,0)$。最后一枚和第一枚重合。拿橡皮筋从外面绕一圈，松手后在哪些位置会拐弯？

中间的 $(1,1)$ 碰不到橡皮筋。底边的 $(1,0)$ 能碰到，却不会让它改变方向。题目只要凸包的顶点，这两处都不用输出。

## 从左到右，先走下边

先按横坐标从小到大排，横坐标相同时按纵坐标从小到大排，去掉完全重复的点。沿下边从左往右走时，其他点应该在行进方向左侧或恰好落在边上。

先把 $(0,0),(0,2)$ 暂时连起来。新点 $(1,0)$ 来了，沿刚才那条竖边往上走，再转到新点，拐了个右弯。于是从下边删掉 $(0,2)$，直接连到 $(1,0)$。它还可以在后来走上边时重新入选。

| 新来的点 | 下边暂时留下的点 |
| --- | --- |
| $(1,0)$ | $(0,0),(1,0)$ |
| $(1,1)$ | $(0,0),(1,0),(1,1)$ |
| $(2,0)$ | $(0,0),(2,0)$ |
| $(2,2)$ | $(0,0),(2,0),(2,2)$ |

$(2,0)$ 来的时候，一次删了两个点。先删右拐的 $(1,1)$，再看新的末两点，发现 $(1,0)$ 恰好夹在一条直线上，也删掉。这就是为什么每次都得重新检查末尾。

## 删掉的点为什么不必再找回来

设当前下边的末两点是 $A,B$，新点为 $C$，三点按刚才的顺序排列。若从 $A$ 经 $B$ 到 $C$ 右转，$B$ 就在有向线段 $AC$ 上方。因为 $A,C$ 都得包进来，连接它们的整条线段也得包进来。在 $B$ 的横坐标处，下边不可能比 $AC$ 还高。若共线，$B$ 也只是中间点。横坐标全相同时，按纵坐标排过的 $B$ 仍在另外两点之间。

每次用 $AC$ 替掉 $AB$ 和 $BC$，都只会把下边往下压，先前删掉的点仍在新折线之上或线上。等到所有点扫完，留下的下边每次都严格左转。倒过来扫描同一批点，就会得到上边。这两条链合起来围住所有输入点，顶点又全取自原输入。任何包含这些点的凸集都必须包含它们围成的形状，所以这正是最小的那一个。

第一行输入点数 $1\le n\le2\times10^5$，随后每行两个绝对值不超过 $10^9$ 的整数坐标。先输出顶点数，再从字典序最小的点起，按逆时针顺序每行输出一对坐标，不重复首点。把开头七枚图钉的位置按原顺序输入。

```text
7
0 0
1 1
2 0
2 2
0 2
1 0
0 0
```

程序应当输出四个拐点。

```text
4
0 0
2 0
2 2
0 2
```

```cpp
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using Point = std::pair<long long, long long>;

long long turn(Point a, Point b, Point c) {
    return (b.first - a.first) * (c.second - a.second)
         - (b.second - a.second) * (c.first - a.first);
}

std::vector<Point> chain(const std::vector<Point>& points) {
    std::vector<Point> path;
    for (Point p : points) {
        while (path.size() >= 2 && turn(path[path.size() - 2], path.back(), p) <= 0) {
            path.pop_back();
        }
        path.push_back(p);
    }
    return path;
}

int main() {
    int n;
    std::cin >> n;
    std::vector<Point> p(n);
    for (auto& v : p) std::cin >> v.first >> v.second;
    std::sort(p.begin(), p.end());
    p.erase(std::unique(p.begin(), p.end()), p.end());
    auto hull = chain(p);
    if (p.size() > 1) {
        std::reverse(p.begin(), p.end());
        auto upper = chain(p);
        hull.pop_back();
        upper.pop_back();
        hull.insert(hull.end(), upper.begin(), upper.end());
    }
    std::cout << hull.size() << '\n';
    for (auto [x, y] : hull) std::cout << x << ' ' << y << '\n';
}
```

两条链会共用首尾两点，拼接时各去掉最后一个。若去重后只有一个点，保留它即可。叉积绝对值不超过 $8\times10^{18}$。每趟每个点最多进栈、出栈各一次，两趟扫描只花 $O(n)$，算上排序总时间 $O(n\log n)$，空间 $O(n)$。

试试所有点都在直线 $x=2$ 上，纵坐标为 `4 1 3 1`。答案只有 $(2,1),(2,4)$。若把弹出条件改成只删右转，$(2,3)$ 就会在上下两条链里都留下来。

单调链的另一种实现见 [OI Wiki《凸包》的 Andrew 算法](https://oi-wiki.org/geometry/convex-hull/#andrew-算法求凸包)。
