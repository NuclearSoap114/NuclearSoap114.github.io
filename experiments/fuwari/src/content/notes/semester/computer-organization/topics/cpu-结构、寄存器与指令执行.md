---
public: true
title: "CPU 结构、寄存器与指令执行"
series: "大二下期末复习"
subject: "计算机组成原理"
section: "专题整理"
slug: "semester/computer-organization/topics/cpu-结构、寄存器与指令执行"
order: 42
---

一条 16 位的 `ADD X` 从地址 1000H 开始。按字节编址时，它占 1000H 和 1001H 两个位置，顺序下一条在 **1002H**。换成每个地址对应一个 16 位字，下一条才在 1001H。

<div id="section-1" class="note-anchor"></div>

## 一、取指和取数用到两个地址

取指时，PC 给出指令的地址 1000H。执行直接寻址的 `ADD X` 时，地址字段 X 又送入 MAR，用来读操作数。两次读内存的用途不同，第一次读出的内容进 IR，第二次读出的内容参与加法。

例题整理自单总线 CPU 综合题、CPU 结构和功能复习课件及历年卷。

<div id="section-2" class="note-anchor"></div>

## 二、CPU基本组成

CPU 的主要组成可以分成运算器、控制器和寄存器组。

<div id="section-3" class="note-anchor"></div>

### 1. 运算器

运算器执行算术和逻辑运算，核心是 ALU（Arithmetic Logic Unit，算术逻辑单元）。例如 `ADD` 需要加法，按位与需要逻辑运算。

<div id="section-4" class="note-anchor"></div>

### 2. 控制器

控制器安排取指、分析指令和执行指令，按时发出控制信号，使寄存器、ALU 和存储器协调工作。

<div id="section-5" class="note-anchor"></div>

## 三、CPU重要寄存器

以下采用简化的非流水模型。`M[A]` 表示地址 A 中的内容，箭头指向接收数据的部件。

<div id="section-6" class="note-anchor"></div>

### 1. PC（程序计数器）

PC 给出下一次取指的地址。取指开始时它指向本次要读的指令，顺序更新后指向后继指令。发生转移时，目标地址可以改写 PC。

<div id="section-7" class="note-anchor"></div>

### 2. IR（指令寄存器）

IR 保存当前指令本身。译码器从中取得操作码，执行部件还可以使用它的地址字段。

<div id="section-8" class="note-anchor"></div>

### 3. MAR（地址寄存器）

MAR 保存这次访问主存所用的地址。取指时来自 PC，直接寻址取数据时可以来自指令的地址字段。

<div id="section-9" class="note-anchor"></div>

### 4. MDR（数据寄存器）

MDR 暂存主存读出的内容或准备写入主存的数据。取指时，指令本身也要经过 MDR。

<div id="section-10" class="note-anchor"></div>

### 5. ACC（累加器）

在累加器结构里，ACC 可同时充当一个操作数和结果寄存器。加减法执行后，结果可以写回 ACC。

<div id="section-11" class="note-anchor"></div>

### 6. MQ（乘商寄存器）

在这类教学模型中，MQ 和 ACC 配合做乘除法。它可存放乘数、乘积的低位部分或商，具体取决于运算阶段。

<div id="section-12" class="note-anchor"></div>

### 7. PSW（程序状态字）

PSW 保存状态信息，例如进位、溢出、符号和零标志。进位与有符号溢出要分开判断。

<div id="section-13" class="note-anchor"></div>

## 四、寄存器快速记忆

| 寄存器 | 一次取指或运算中存什么 |
|---|---|
| PC | 下一次取指地址 |
| IR | 当前指令 |
| MAR | 本次访存地址 |
| MDR | 读出或待写的数据 |
| ACC | 累加器的原值或结果 |
| MQ | 乘除法中的数值 |
| PSW | 状态标志 |

PC 管地址，IR 管指令，MAR 找地方，MDR 搬数据，ACC 存结果，PSW 看状态。

<div id="section-14" class="note-anchor"></div>

## 五、指令执行过程

取指令 → 分析指令 → 执行指令。取到 `ADD X` 后，先译出加法和寻址方式，再读 X 单元，最后把结果送回 ACC。

<div id="section-15" class="note-anchor"></div>

## 六、取指周期

下列四步表达数据依赖关系。题目给了具体电路和节拍时，还要按存储器延迟、专用通路等条件安排时序。

<div id="section-16" class="note-anchor"></div>

### 第一步，送取指地址

`PC → MAR`。开头的例子中，MAR 先得到 1000H。

<div id="section-17" class="note-anchor"></div>

### 第二步，读主存

发读命令，数据有效后完成 `M[MAR] → MDR`。这里假设一次读操作能取回整条指令。

<div id="section-18" class="note-anchor"></div>

### 第三步，装入指令

`MDR → IR`。此时 IR 里是 `ADD X` 的编码。

<div id="section-19" class="note-anchor"></div>

### 第四步，更新 PC

顺序执行时，令 L 为本条指令占用的编址单元数，写成 `PC + L → PC`。具体硬件也可能在读主存时并行算好下一个地址。

<div id="section-20" class="note-anchor"></div>

## 七、PC 每次加多少？

若指令长度恰为编址单位长度的整数倍，`L = 指令位数 / 每个编址单元的位数`。按字节编址的 16 位指令，L 为 2。按 16 位字编址的同一条指令，L 为 1。只有一条指令正好占一个编址单元时，顺序取指才能简写成 `PC + 1 → PC`。

<div id="section-21" class="note-anchor"></div>

## 八、单总线CPU

<div id="section-22" class="note-anchor"></div>

### 什么是单总线？

CPU 内多个寄存器共用一条总线，结构简单，但同一时刻只能由一个来源向这条总线送值。多个目的寄存器可同时接收同一个值。若一次计算需要两个不同的值，常要分拍暂存。

<div id="section-23" class="note-anchor"></div>

## 九、数据通路分析方法

分析时沿着“数据来源 → 经过的部件 → 目的寄存器”追踪。若图里有暂存器 Y、Z，ALU 一个输入接 Y，另一个输入接总线，结果进 Z，就要把这两次输入和一次写回拆开。

<div id="section-24" class="note-anchor"></div>

## 十、ADD指令执行

以直接寻址的 `ADD X` 为例，含义是 `ACC ← ACC + M[X]`。以下只列执行阶段。

<div id="section-25" class="note-anchor"></div>

### 1. 地址送MAR

`X → MAR`。地址 X 来自当前指令。

<div id="section-26" class="note-anchor"></div>

### 2. 取操作数

发读命令，等数据有效后执行 `M[MAR] → MDR`。

<div id="section-27" class="note-anchor"></div>

### 3. ALU计算

功能上是 `ACC + MDR → ACC`。若使用前面所说的 Y、Z 单总线结构，可以依次执行 `ACC → Y`、`Y + MDR → Z`、`Z → ACC`，第二步由 MDR 驱动总线。若 ACC 有专用通路，按题图安排。

例如 ACC 原值为 7，X 单元是 3，结果为 10。

<div id="section-28" class="note-anchor"></div>

## 十一、MOV指令执行

按目的寄存器写在前面的约定，`MOV R1, R2` 表示 `R2 → R1`。单总线中的数据流是 `R2 → 总线 → R1`，R2 的内容不变。

<div id="section-29" class="note-anchor"></div>

## 十二、SUB指令执行

`SUB X` 的含义是 `ACC ← ACC - M[X]`。先 `X → MAR`，再 `M[MAR] → MDR`，最后执行 `ACC - MDR → ACC`。若 ACC 原值仍为 7，X 单元为 3，结果应为 4。

<div id="section-30" class="note-anchor"></div>

## 十三、从寄存器的值反查执行过程

<div id="section-31" class="note-anchor"></div>

### 在谁那里找地址？

PC 存放取指地址，MAR 指明本次主存访问位置。它们在取指刚送地址时可以相等，到取操作数时就未必相等。

<div id="section-32" class="note-anchor"></div>

### 如何写取指过程？

`PC → MAR`，读存储器后 `M[MAR] → MDR`，再 `MDR → IR`。顺序更新为 `PC + L → PC`，L 按本条指令占用的编址单元数计算。

<div id="section-33" class="note-anchor"></div>

### 如何展开微操作？

先写指令含义，再标明源和目的。ADD、SUB 要检查 ALU 输入次序，MOV 要检查目标寄存器的位置。单总线题还要看每一拍是谁驱动总线。

<div id="section-34" class="note-anchor"></div>

## 十四、练习题

<div id="section-35" class="note-anchor"></div>

### 例题1（历年类型）

PC 的作用是什么？在这个模型中，它提供下一次取指的地址。当前取到的指令保存在 IR。

<div id="section-36" class="note-anchor"></div>

### 例题2（历年类型）

取指时，地址和指令怎样流动？先 `PC → MAR`，再读主存送 MDR，最后由 MDR 送 IR。若从 1000H 取一条按字节编址的 16 位指令，顺序更新 PC 到 1002H。

<div id="section-37" class="note-anchor"></div>

### 例题3（综合题）

写出 `ADD X` 的主要微操作。先把 X 送入 MAR，读出 `M[MAR]` 送 MDR，再把 ACC 与 MDR 的和送回 ACC。若要求逐拍列控制信号，还需结合图中的暂存器和总线连接。

<div id="section-38" class="note-anchor"></div>

## 十五、易错点

<div id="section-39" class="note-anchor"></div>

### 1. MAR 与地址

读 X 单元时，MAR 中是 X，单元里的值记作 `M[X]`。

<div id="section-40" class="note-anchor"></div>

### 2. IR 与指令

取指完成后，IR 保存刚取到的指令，供当前译码和执行使用。

<div id="section-41" class="note-anchor"></div>

### 3. PC 与时点

必须说清观察的是取指前还是顺序更新后。还要看有没有转移，以及指令到底占几个编址单元。

<div id="section-42" class="note-anchor"></div>

### 4. MDR 与内容

MDR 经手的是访存内容。即使本次读出的内容恰好是另一个地址，它仍是这一次读操作的数据。

<div id="section-43" class="note-anchor"></div>

## 十六、沿着 ADD X 复查一遍

顺序取指时，PC 给出地址，MAR 接地址，MDR 接读出的指令，IR 留下指令，PC 增加本条指令占用的编址单元数。执行时 X 送 MAR，主存数据送 MDR，ACC 与 MDR 相加后写回 ACC。
