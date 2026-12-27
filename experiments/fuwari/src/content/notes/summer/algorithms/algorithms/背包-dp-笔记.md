---
public: true
title: "背包 DP 笔记"
series: "2026 暑假集训"
subject: "算法与竞赛"
section: "算法"
slug: "summer/algorithms/algorithms/背包-dp-笔记"
order: 12
---

<div id="section-1" class="note-anchor"></div>

### 一、背包 DP 在解决什么问题

只有一件物品，重 $2$，价值 $3$，背包容量是 $4$。这道题可以有三个答案。

- 最多拿一次，允许剩空间，答案是 $3$。
- 最多拿一次，必须装满，无解。
- 可以反复拿，装满两件，答案是 $6$。

写代码前先定两件事。`dp[j]` 表示“不超过”还是“恰好”？内层容量正序还是倒序？

下面都假设重量 `v[i]` 是正整数，容量是非负整数。完全背包如果允许重量为 $0$、价值为正的物品，答案就可能没有上界。

---

<div id="section-2" class="note-anchor"></div>

## 二、常见状态定义

<div id="section-3" class="note-anchor"></div>

### 1. 容量不超过 j 的最大价值

定义：

`dp[j] = 背包容量不超过 j 时能够获得的最大价值`

初始化：

```cpp
vector<long long> dp(cap + 1, 0);
```

还没处理任何物品时，空集就能满足“不超过 `j`”，价值为 $0$。

适合：

- 普通 01 背包；
- 不要求恰好装满；
- 求最大价值；
- 允许选择空集。

转移：

```cpp
dp[j] = max(dp[j], dp[j-v[i]] + val[i]);
```

---

<div id="section-4" class="note-anchor"></div>

### 2. 总重量恰好为 j 的最大价值

定义：

`dp[j] = 总重量恰好为 j 时能够获得的最大价值`

初始化：

```cpp
const long long INF = 1LL << 62;

vector<long long> dp(cap + 1, -INF);
dp[0] = 0;
```

为什么初始化为 `-INF`？

因为除了总重量 `0`，其他重量一开始都无法组成。

如果全部初始化为 `0`，拿开头的例子来说，`dp[4]` 会从 `dp[2]+3` 得到 $3$。可这时还没拿这件物品，哪里来的那 $2$ 单位重量？

适合：

- 必须恰好装满；
- 恰好凑出某个总和；
- 求恰好总和下的最大价值。

这里假设所有合法状态的绝对值都小于 $2^{62}$，转移相加也不会超过 `long long` 的范围。常用的 32 位 `int` 存不下 `1e18`，所以哨兵和 `dp` 都用 `long long`。如果数据可能碰到哨兵值，单独用一个布尔数组记录能否到达。

转移前先检查来源是否可达：

```cpp
if(dp[j-v[i]] != -INF){
    dp[j] = max(dp[j], dp[j-v[i]] + val[i]);
}
```

---

<div id="section-5" class="note-anchor"></div>

### 3. 总重量恰好为 j 的最小代价

定义：

`dp[j] = 总重量恰好为 j 时需要的最小代价`

初始化：

```cpp
const long long INF = 1LL << 62;

vector<long long> dp(cap + 1, INF);
dp[0] = 0;
```

为什么初始化为 `INF`？

因为要求最小值，无法到达的状态不能初始化为 `0`，否则会错误地成为最优答案。

转移：

```cpp
if(dp[j-v[i]] != INF){
    dp[j] = min(dp[j], dp[j-v[i]] + cost[i]);
}
```

适合：

- 凑出目标总和的最小物品数；
- 最小花费；
- 最少操作次数；
- 最小代价恰好达到目标。

---

<div id="section-6" class="note-anchor"></div>

### 4. 总重量恰好为 j 的方案数

定义：

`dp[j] = 总重量恰好为 j 的选择方案数`

初始化：

```cpp
vector<long long> dp(cap + 1, 0);
dp[0] = 1;
```

这里 `dp[0]=1` 表示：

`什么都不选，总和为 0，有一种方案`

转移：

```cpp
dp[j] += dp[j-v[i]];
```

这里的 `long long` 只适用于方案数能存下的情况。题目若要求取模，每次相加后就取模。

适合：

- 统计子集和方案数；
- 统计凑出某个金额的方法数；
- 组合计数问题。

---

<div id="section-7" class="note-anchor"></div>

### 5. 能否组成总重量 j

定义：

`dp[j] = 是否能够组成总重量 j`

初始化：

```cpp
vector<bool> dp(cap + 1, false);
dp[0] = true;
```

转移：

```cpp
dp[j] = dp[j] || dp[j-v[i]];
```

适合：

- 判断子集和是否存在；
- 判断能否恰好装满；
- 判断目标总和是否可达。

---

<div id="section-8" class="note-anchor"></div>

## 三、为什么有时初始化为 0，有时是 -INF 或 INF

<div id="section-9" class="note-anchor"></div>

### 初始化为 0

一般用于：

`dp[j] = 容量不超过 j 时的最大价值`

因为不选择任何物品也是合法方案，价值为 `0`。

```cpp
vector<long long> dp(cap + 1, 0);
```

---

<div id="section-10" class="note-anchor"></div>

### 初始化为 -INF

一般用于：

`dp[j] = 恰好组成 j 时的最大价值`

因为无法组成的状态不能参与 `max`。

```cpp
vector<long long> dp(cap + 1, -INF);
dp[0] = 0;
```

---

<div id="section-11" class="note-anchor"></div>

### 初始化为 INF

一般用于：

`dp[j] = 恰好组成 j 时的最小代价`

因为无法组成的状态不能参与 `min`。

```cpp
vector<long long> dp(cap + 1, INF);
dp[0] = 0;
```

---

<div id="section-12" class="note-anchor"></div>

### 初始化为 dp[0]=1

一般用于方案数：

```cpp
vector<long long> dp(cap + 1, 0);
dp[0] = 1;
```

空集是后面所有方案转移的起点。

---

<div id="section-13" class="note-anchor"></div>

## 四、01 背包

每个物品最多选择一次。第四到七节默认求“不超过容量”的最大价值，`dp` 全部初始化为 $0$。

二维状态：

`dp[i][j] = 使用前 i 个物品，总重量不超过 j 时的最大价值`

转移：

`dp[i][j] = max(dp[i-1][j], dp[i-1][j-v[i]] + val[i])`

当 `j < v[i]`，只能继承 `dp[i-1][j]`。压缩为一维：

```cpp
for(int i=1;i<=n;i++){
    for(int j=cap;j>=v[i];j--){
        dp[j] = max(dp[j], dp[j-v[i]] + val[i]);
    }
}
```

<div id="section-14" class="note-anchor"></div>

### 为什么倒序枚举

倒序保证计算 `dp[j]` 时，`dp[j-v[i]]` 仍然是第 `i-1` 层状态。

如果正序枚举，`dp[j-v[i]]` 可能已经在当前第 `i` 层被更新，导致当前物品被重复选择。

拿开头的物品试一次。倒序先算 `dp[4]`，读到的 `dp[2]` 还是 $0$。再算 `dp[2]` 时才把它改成 $3$。这一轮结束，数组是 `[0,0,3,3,3]`。

---

<div id="section-15" class="note-anchor"></div>

## 五、完全背包

每个物品可以选择无限次。

```cpp
for(int i=1;i<=n;i++){
    for(int j=v[i];j<=cap;j++){
        dp[j] = max(dp[j], dp[j-v[i]] + val[i]);
    }
}
```

<div id="section-16" class="note-anchor"></div>

### 为什么正序枚举

计算 `dp[j]` 时，允许使用当前层已经更新过的 `dp[j-v[i]]`。

这意味着可以在已经选择当前物品的基础上，再选择一次当前物品。

同一件物品正序扫，`dp[2]` 先变成 $3$，`dp[4]` 随后读到的就是这个 $3$。这一轮结束，数组是 `[0,0,3,3,6]`。

---

<div id="section-17" class="note-anchor"></div>

## 六、多重背包

第 `i` 个物品最多选择 `cnt[i]` 次。

最直接写法：

```cpp
for(int i=1;i<=n;i++){
    for(int k=1;k<=cnt[i];k++){
        for(int j=cap;j>=v[i];j--){
            dp[j] = max(dp[j], dp[j-v[i]] + val[i]);
        }
    }
}
```

把每件物品的每一份都单独扫一遍，时间为 $O(\mathrm{cap}\sum_i\mathrm{cnt}[i])$。

常见优化：

- 二进制拆分；
- 单调队列优化。

比如同一种物品最多拿 $13$ 件，可以拆成 $1,2,4,6$ 四包。前三包能凑 $0$ 到 $7$，加上最后一包能凑 $6$ 到 $13$。每包的重量和价值都乘上对应件数，再按 01 背包处理。

这个拆法求最优值很方便。若同种物品只按拿了几件来计数，$6$ 件既能选 $2+4$，也能单选最后一包，直接套用会重复计数。

---

<div id="section-18" class="note-anchor"></div>

## 七、分组背包

物品被分成若干组，每组最多选择一个物品。`group[i]` 存第 `i` 组的物品编号。

```cpp
for(int i=1;i<=groups;i++){
    for(int j=cap;j>=0;j--){
        for(int k : group[i]){
            if(j>=v[k]){
                dp[j] = max(dp[j], dp[j-v[k]] + val[k]);
            }
        }
    }
}
```

容量要放在组内物品外面。假设同组有两件重量都为 $1$ 的物品，价值分别是 $3$、$5$，容量为 $2$。先枚举物品再倒序扫容量，会把 $3$ 和 $5$ 都拿走。按上面的顺序，算 `dp[2]` 时两次读到的 `dp[1]` 都来自上一组，答案是 $5$。

这段代码允许跳过整组。如果每组必须选一个，就用新数组 `ndp` 接收本组的转移，初值设为 `-INF`，只从上一组可达的状态转移，不能原样继承上一组的答案。

---

<div id="section-19" class="note-anchor"></div>

## 八、Pull DP 和 Push DP

<div id="section-20" class="note-anchor"></div>

### Pull DP

当前状态主动从前驱状态获取答案。

```cpp
dp[j] = max(dp[j], dp[j-v[i]] + val[i]);
```

它在思考：

`要得到 dp[j]，可以从哪些状态转移过来？`

标准二维形式：

```cpp
ndp[j] = dp[j];

if(j>=v[i]){
    ndp[j] = max(ndp[j], dp[j-v[i]] + val[i]);
}
```

使用一个数组时，01 背包需要倒序，防止使用当前层状态。

---

<div id="section-21" class="note-anchor"></div>

### Push DP

从当前已有状态向后更新其他状态。

```cpp
for(int j=cap-v[i];j>=0;j--){
    dp[j+v[i]] = max(dp[j+v[i]], dp[j] + val[i]);
}
```

它在思考：

`当前 dp[j] 可以更新哪些状态？`

01 背包同样需要保证每个物品只用一次，通常倒序枚举 `j`。

这里从 `cap-v[i]` 开始，保证写入的下标最大为 `cap`。Pull 固定终点找来源，Push 固定来源找终点。

---

<div id="section-22" class="note-anchor"></div>

## 九、不同枚举顺序的区别

<div id="section-23" class="note-anchor"></div>

### 1. 01 背包

```cpp
for(int i=1;i<=n;i++){
    for(int j=cap;j>=v[i];j--){
        // 转移
    }
}
```

容量倒序，因为每个物品最多选择一次。

---

<div id="section-24" class="note-anchor"></div>

### 2. 完全背包

```cpp
for(int i=1;i<=n;i++){
    for(int j=v[i];j<=cap;j++){
        // 转移
    }
}
```

容量正序，因为当前物品可以重复选择。

---

<div id="section-25" class="note-anchor"></div>

### 3. 方案数：组合和排列

假设每种正整数可以无限使用，面值相同算同一种。若输入有重复面值要先去重。两段代码各自从 `dp[0]=1`、其余为 $0$ 开始。

<div id="section-26" class="note-anchor"></div>

#### 先枚举物品，再枚举总和

```cpp
for(int i=1;i<=n;i++){
    for(int j=v[i];j<=cap;j++){
        dp[j] += dp[j-v[i]];
    }
}
```

统计的是组合数，选择顺序不同不算新方案。

用 $1,2$ 凑 $3$，只有 `1+1+1` 和 `1+2` 两种。处理完 $2$ 后不再回去处理 $1$，所以不会再数一次 `2+1`。

<div id="section-27" class="note-anchor"></div>

#### 先枚举总和，再枚举物品

```cpp
for(int j=1;j<=cap;j++){
    for(int i=1;i<=n;i++){
        if(j>=v[i]){
            dp[j] += dp[j-v[i]];
        }
    }
}
```

统计的是排列数，选择顺序不同算不同方案。

还是用 $1,2$ 凑 $3$。最后放 $1$ 可以得到 `1+1+1`、`2+1`，最后放 $2$ 可以得到 `1+2`，一共三种。

---

<div id="section-28" class="note-anchor"></div>

## 十、常见状态定义对比

| 状态定义 | 初始化 | 适合问题 |
|---|---|---|
| `dp[j] = 容量不超过 j 的最大价值` | 全部为 `0` | 普通最大价值背包 |
| `dp[j] = 恰好总和为 j 的最大价值` | `dp[0]=0`，其他为 `-INF` | 恰好装满且求最大值 |
| `dp[j] = 恰好总和为 j 的最小代价` | `dp[0]=0`，其他为 `INF` | 最少物品、最小花费 |
| `dp[j] = 总和为 j 的方案数` | `dp[0]=1`，其他为 `0` | 子集计数、组合计数 |
| `dp[j] = 总和 j 是否可达` | `dp[0]=true`，其他为 `false` | 可行性、子集和判断 |

---

<div id="section-29" class="note-anchor"></div>

## 十一、写背包前先问自己

1. 每个物品可以选择几次？
   - 一次：01 背包；
   - 无限次：完全背包；
   - 有限次：多重背包；
   - 每组最多选一个：分组背包。

2. `dp[j]` 表示容量不超过 `j`，还是恰好等于 `j`？

3. 求的是最大值、最小值、方案数，还是可行性？

4. 无法到达的状态应该初始化为什么？
   - 求最大值：`-INF`；
   - 求最小值：`INF`；
   - 求方案数：`0`；
   - 求可行性：`false`。

5. 压成一维后，要读上一层还是这一层的状态？
   - 01 背包读上一层，容量倒序。
   - 完全背包读这一层，容量正序。

---

<div id="section-30" class="note-anchor"></div>

## 十二、核心记忆

把开头那件物品再算一遍。只改循环方向，`dp[4]` 应该从 $3$ 变成 $6$。保持倒序，把初始化换成“恰好装满”，并跳过不可达的来源，`dp[4]` 就应该一直是 `-INF`。如果它仍然是 $3$，先查 `dp[2]` 的初值。
