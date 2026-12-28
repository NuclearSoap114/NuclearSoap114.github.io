---
public: true
title: "CDQ 分治"
series: "算法路线 · 进阶技巧"
subject: "算法与竞赛"
section: "算法"
slug: "course/cdq"
order: 561
---

地图上陆续亮起一些点。有人不时问，横坐标不超过 $X$、纵坐标不超过 $Y$ 的位置，到现在为止一共亮过几次？同一个位置可以亮多次。

| 时刻 | 事件 | 答案 |
| ---: | --- | ---: |
| 1 | 点亮 $(2,3)$ | |
| 2 | 询问 $(2,3)$ | 1 |
| 3 | 点亮 $(1,4)$ | |
| 4 | 询问 $(2,4)$ | 2 |
| 5 | 点亮 $(2,3)$ | |
| 6 | 询问 $(2,4)$ | 3 |

如果把点亮和询问全按横坐标排好，一路往右扫，时刻 5 的点就有可能提前算进时刻 2 的答案。怎样既能重排，又不弄乱先后关系？

## 先沿时间切一刀

每一份贡献都来自一对事件，较早的点亮和较晚的询问。沿时间把六行切成两半，两个事件要么都在前半，要么都在后半，剩下的可能性只有前半点亮、后半询问。反方向的贡献本来就不合法。

前两类各自递归处理。只看跨过切口的第三类，时间先后已经满足，这时就可以放心按横坐标排序了。每一对事件在递归中只有一次会被切到两边，正好在那一层结算一次。这是 CDQ 分治在这题里的用法。

## 一边往右扫，一边数下面的点

左右两半分别按横坐标排好。依次遇到右半的询问 $(X,Y)$ 时，把左半横坐标不超过 $X$、还没加入的点亮事件放进树状数组。数组只管纵坐标，在 $y$ 处加一，查到 $Y$ 的前缀和就是这次要加的贡献。

上表最外层切口的左半会放入 $(1,4)$ 和 $(2,3)$。右半两次询问都能从这棵树状数组得到 2。时刻 6 的询问还在右半内部单独收过时刻 5 的一次贡献，所以合计为 3。

本层处理结束，把实际放过的点逐个减回去。若直接将数组整张清零，哪怕只处理两个相邻事件，也得清掉整张地图的纵坐标，时间就浪费在了这里。

## 归并之后还认得原来的问题

输入首行是事件数 $n$，$1\le n\le 2\times10^5$。随后每行 `type x y`，类型 1 点亮，类型 2 询问，$|x|\le10^9$，$1\le y\le n$。按原顺序为每个询问输出一行。

```text
6
1 2 3
2 2 3
1 1 4
2 2 4
1 2 3
2 2 4
```

输出为

```text
1
2
3
```

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

struct Event { int type, x, y, id; };

int main() {
    int n;
    cin >> n;
    vector<Event> a(n), temp(n);
    vector<int> ans, bit(n + 1);
    for (auto& e : a) {
        cin >> e.type >> e.x >> e.y;
        e.id = int(ans.size());
        if (e.type == 2) ans.push_back(0);
    }
    auto add = [&](int y, int value) {
        for (; y <= n; y += y & -y) bit[y] += value;
    };
    auto prefix = [&](int y) {
        int sum = 0;
        for (; y > 0; y -= y & -y) sum += bit[y];
        return sum;
    };
    auto byX = [](Event a, Event b) { return a.x < b.x; };
    auto solve = [&](auto&& self, int l, int r) -> void {
        if (r - l < 2) return;
        int mid = (l + r) / 2;
        self(self, l, mid);
        self(self, mid, r);

        int i = l;
        for (int j = mid; j < r; ++j) {
            if (a[j].type != 2) continue;
            while (i < mid && a[i].x <= a[j].x) {
                if (a[i].type == 1) add(a[i].y, 1);
                ++i;
            }
            ans[a[j].id] += prefix(a[j].y);
        }
        for (int k = l; k < i; ++k)
            if (a[k].type == 1) add(a[k].y, -1);
        merge(a.begin() + l, a.begin() + mid,
              a.begin() + mid, a.begin() + r, temp.begin() + l, byX);
        copy(temp.begin() + l, temp.begin() + r, a.begin() + l);
    };
    solve(solve, 0, n);
    for (int count : ans) cout << count << '\n';
}
```

每条询问用 `id` 记住它是第几个问题。每次返回前才把当前时间段归并成按横坐标有序的一段，不会提前打乱还没切开的区间。每层归并共处理 $n$ 个事件，另做 $O(n)$ 次树状数组操作，递归有 $O(\log(n+1))$ 层，时间 $O(n\log^2(n+1))$，空间 $O(n)$。

时刻 2 问的恰好是刚亮过的那个位置。横坐标比较若写成严格小于，回答这一问时那个点还没进树状数组，结果就错成了 0。题目若真要求两个坐标都严格小于，纵坐标这边也得跟着改，用 `prefix(y - 1)`。

关于跨区间的贡献如何结算，见 OI Wiki [CDQ 分治](https://oi-wiki.org/misc/cdq-divide/)。
