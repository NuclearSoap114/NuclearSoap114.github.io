---
public: true
title: "存储器基础与 Cache"
series: "大二下期末复习"
subject: "计算机组成原理"
section: "专题整理"
slug: "semester/computer-organization/topics/存储器基础与-cache"
order: 39
---

8K × 16 位的存储器有多大？8K 指 8192 个单元，每个单元放 16 bit，也就是 2 B。总容量是 **16384 B，即 16 KB**。若一个地址选一个完整单元，只需要 13 位地址。换成每个字节都有独立地址，就要 14 位。

<div id="section-1" class="note-anchor"></div>

## 一、容量相同，接线也可能不同

| 芯片组织 | 单元数 | 每单元 | 总容量 | 片内地址位数 |
|---|---|---|---|---|
| 8K × 16 | 8192 | 2 B | 16 KB | 13 |
| 16K × 8 | 16384 | 1 B | 16 KB | 14 |

本篇沿用存储容量题里的 1 K = 1024、1 MB = 2²⁰ B。例题据《自测题集》存储器章节、《综合题》存储系统设计和历年卷整理。

<div id="section-2" class="note-anchor"></div>

## 二、存储系统基础

<div id="section-3" class="note-anchor"></div>

### 1. 存储器层次结构

从 CPU 寄存器到 Cache、主存、辅存，典型访问延迟逐渐增加，容量逐渐增大。越靠近 CPU，通常每位存储成本越高。比较成本时要看每位的价格。

<div id="section-4" class="note-anchor"></div>

## 三、RAM、ROM、Cache

<div id="section-5" class="note-anchor"></div>

### 1. RAM

RAM 指随机存取存储器。常见的 SRAM 和 DRAM 可读可写，断电后内容丢失。主存通常用 DRAM。

<div id="section-6" class="note-anchor"></div>

### 2. ROM

ROM 是只读存储器，断电后内容仍保留，常用于存放固定程序，例如系统固件。

<div id="section-7" class="note-anchor"></div>

### 3. Cache

Cache 是高速缓冲存储器。CPU 比主存快，如果反复使用的指令或数据能留在靠近 CPU 的高速缓存里，就能减少等待主存的时间。

<div id="section-8" class="note-anchor"></div>

## 四、程序局部性原理

为什么容量远小于主存的 Cache 也有用？一段程序近期访问的数据往往集中在少数位置及其附近。

<div id="section-9" class="note-anchor"></div>

### 1. 时间局部性

刚访问过的数据可能很快再次使用。例如循环每轮都要读取和修改同一个计数变量。

<div id="section-10" class="note-anchor"></div>

### 2. 空间局部性

读过一个地址后，很可能接着访问附近地址。例如依次扫描数组时，同一块里的后几个元素可能也会被用到。

<div id="section-11" class="note-anchor"></div>

## 五、存储容量计算

<div id="section-12" class="note-anchor"></div>

### 公式

`容量（bit）= 存储单元数量 × 每个单元存储位数`。若求字节容量，结果再除以 8。

<div id="section-13" class="note-anchor"></div>

### 例题1

8K × 16 位指 8K 个单元，每单元 16 bit = 2 B。因此 `8K × 2 B = 16 KB`。这里 8K 是个数，不能先写成 8 KB。

<div id="section-14" class="note-anchor"></div>

## 六、地址线数量计算

<div id="section-15" class="note-anchor"></div>

### 公式

一次给出完整地址且地址线不复用时，2ⁿ 个可独立寻址的单元需要 n 根地址线。一般情形下，N 个单元最少需要 `ceil(log2(N))` 位地址。若行列地址分时复用，地址引脚数要另算。

<div id="section-16" class="note-anchor"></div>

### 例题2

8K 个单元，`8 × 1024 = 8192 = 2¹³`，因此需要 13 根非复用地址线。

<div id="section-17" class="note-anchor"></div>

## 七、数据线数量计算

若每次并行读写一个完整单元，数据线根数等于每个单元的数据位数。

<div id="section-18" class="note-anchor"></div>

### 例题3

16K × 8 芯片有 `16K = 2¹⁴` 个单元。地址一次给全，需 14 根地址线。每次并行传 8 位，需 8 根数据线。

<div id="section-19" class="note-anchor"></div>

## 八、Cache命中率

<div id="section-20" class="note-anchor"></div>

### 1. 什么是命中率？

CPU 查 Cache 时，如果所需数据所在的块有效且标记匹配，就是命中，否则为未命中。`H = Cache 命中次数 / 总访问次数`。

<div id="section-21" class="note-anchor"></div>

### 例题 4：3800 和 200 要不要相加？

若 Cache 命中 3800 次，未命中 200 次，总数为 4000，命中率 `3800 / 4000 = 95%`。

若题目改成“共访问 Cache 3800 次，其中 200 次未命中”，总数已经给出，命中率就是 `3600 / 3800 ≈ 94.74%`。两种说法的分母不同。

<div id="section-22" class="note-anchor"></div>

## 九、平均访问时间

计算平均时间前，先把一次命中和一次未命中各自花了多久写出来。这样能避免漏掉一次查 Cache 的时间，或把它算两遍。

<div id="section-23" class="note-anchor"></div>

### 方法 1：给的是未命中总耗时

若命中耗时 Tc，未命中总耗时 Tm，命中率为 H，则按两类访问加权。

`T平均 = H × Tc + (1-H) × Tm`

<div id="section-24" class="note-anchor"></div>

### 方法 2：给的是未命中后追加的时间

每次都先查 Cache，耗时 Tc。只有未命中才再花 P，因此 `T平均 = Tc + (1-H) × P`。

两式可以互相核对。在这个串行模型中 `Tm = Tc + P`，代进第一式就得到第二式。

<div id="section-25" class="note-anchor"></div>

## 十、平均访问时间例题

<div id="section-26" class="note-anchor"></div>

### 例题5

命中时间 50 ns，命中率 95%，一次未命中总共 250 ns，求平均访问时间。

`0.95 × 50 + 0.05 × 250 = 47.5 + 12.5 = 60 ns`。

若 250 ns 指查完 Cache 后另花的时间，未命中共花 300 ns，改为 `50 + 0.05 × 250 = 62.5 ns`。

<div id="section-27" class="note-anchor"></div>

## 十一、Cache效率

这组题定义 `效率 = Cache 命中时间 / 平均访问时间`。按例题 5 第一种条件，效率为 `50 / 60 ≈ 83.3%`。命中率为 95%，两个百分数描述的量不同。

<div id="section-28" class="note-anchor"></div>

## 十二、Cache地址划分

以按字节编址、块大小与组数为 2 的幂为例，主存地址从高位到低位常写为 `标记 Tag | 组号或行号 | 块内偏移`。全相联只有一组，无需组号位。

<div id="section-29" class="note-anchor"></div>

## 十三、地址划分步骤

以 1 MB 主存、每块 16 B 为例。为了把组号也算出来，另设 Cache 数据区为 4 KB，采用 2 路组相联，不把标记和状态位算入数据区。

<div id="section-30" class="note-anchor"></div>

### 第一步，主存地址有几位？

按字节编址，1 MB = 2²⁰ B，需要 20 位地址。

<div id="section-31" class="note-anchor"></div>

### 第二步，块内偏移有几位？

每块 16 B = 2⁴ B，低 4 位指出块内哪个字节。

<div id="section-32" class="note-anchor"></div>

### 第三步，Cache 有多少行、多少组？

行数 = 数据区容量 / 块大小，即 `4096 / 16 = 256` 行。每组 2 行，所以有 128 组，需要 7 位组号。

<div id="section-33" class="note-anchor"></div>

### 第四步，标记有几位？

`标记位数 = 主存地址位数 − 组号位数 − 块内偏移位数`。这里为 `20 − 7 − 4 = 9` 位。分段相加 `9 + 7 + 4 = 20`，恰好还原地址长度。

<div id="section-34" class="note-anchor"></div>

## 十四、直接映射、全相联、组相联

<div id="section-35" class="note-anchor"></div>

### 1. 直接映射

一个主存块只能放到指定的 Cache 行，结构简单。若两个常用块恰好映到同一行，就会反复替换。沿用上面的 256 行，直接映射用 8 位行号，格式为 `标记 8 | 行号 8 | 块内 4`。

<div id="section-36" class="note-anchor"></div>

### 2. 全相联映射

一个主存块可以放在任一行，减少固定位置造成的冲突，查找时要在更多位置比较标记。格式为 `标记 16 | 块内 4`。

<div id="section-37" class="note-anchor"></div>

### 3. 组相联映射

一个块先定位到一组，再放进该组任一行。2 路组相联时每组有两个位置，上例格式为 `标记 9 | 组号 7 | 块内 4`。

<div id="section-38" class="note-anchor"></div>

## 十五、DRAM 刷新

DRAM 用电容保存信息，电荷会逐渐泄漏，即使一直通电也要周期性刷新。常见安排有集中刷新、分散刷新和异步刷新。

<div id="section-39" class="note-anchor"></div>

## 十六、同一组数字的四种问法

<div id="section-40" class="note-anchor"></div>

### 容量题

8K 个单元每个 16 位，总共 16 KB。先把位和字节统一。

<div id="section-41" class="note-anchor"></div>

### 地址线题

按 8K 个完整单元编址，需 13 位。若按同容量的 16K 个字节编址，需 14 位。

<div id="section-42" class="note-anchor"></div>

### 命中率题

命中 3800 次，另有 200 次未命中，总访问数为 4000。

<div id="section-43" class="note-anchor"></div>

### 平均访问时间题

把 250 ns 标成“总耗时”或“额外耗时”，两种口径分别得到 60 ns 和 62.5 ns。若还求效率，再用命中时间除以平均时间。

<div id="section-44" class="note-anchor"></div>

## 十七、综合练习题

<div id="section-45" class="note-anchor"></div>

### 题1（历年题类型）

存储器为 8K × 16 位，求容量。8K 个单元，每个 2 B，共 **16 KB**。

<div id="section-46" class="note-anchor"></div>

### 题2（历年题类型）

Cache 命中 900 次，未命中 100 次，命中率为 `900 / (900 + 100) = 90%`。

<div id="section-47" class="note-anchor"></div>

### 题3（模拟题）

Cache 命中时间 50 ns，未命中总耗时 250 ns，命中率 0.8。平均时间为 `0.8 × 50 + 0.2 × 250 = 90 ns`。若改为额外等待 250 ns，平均时间是 100 ns。

<div id="section-48" class="note-anchor"></div>

## 十八、易错点

<div id="section-49" class="note-anchor"></div>

### 1. 8K 和 8 KB

8K × 16 位若只算成 8 KB，就漏掉了每单元有 2 B 的条件。16 KB 才包含全部 8192 个单元。

<div id="section-50" class="note-anchor"></div>

### 2. 地址线与容量

地址位数由能独立选择的单元数量决定。两块容量相同的芯片，字长不同，地址位数就可能不同。

<div id="section-51" class="note-anchor"></div>

### 3. 命中率分母

命中次数除以总访问次数。若误除以未命中次数，900 次命中、100 次未命中就会算出 900%，超过了上限。

<div id="section-52" class="note-anchor"></div>

### 4. Cache 在哪一层？

在本题的层次结构里，Cache 位于 CPU 核心与主存之间。统计主存地址空间时不把 Cache 数据区再加进去。

<div id="section-53" class="note-anchor"></div>

## 十九、公式复核

Cache 利用时间和空间局部性。命中率 H 看命中次数占总访问次数的比例。未命中总耗时为 Tm 时，`T平均 = H × Tc + (1-H) × Tm`。拆地址时，标记位数等于总位数减去组号位和块内偏移位。
