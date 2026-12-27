---
public: true
title: "输入输出系统、中断与 DMA"
series: "大二下期末复习"
subject: "计算机组成原理"
section: "专题整理"
slug: "semester/computer-organization/topics/输入输出系统、中断与-dma"
order: 45
---

读磁盘时，CPU 先把一块 4 KB 缓冲区的起始地址交给 DMA 控制器。传到第 2 KB 时控制器又申请总线，CPU 需要保存一次现场吗？**单纯让出总线无需保存现场。** 等整块传完，CPU 若响应完成中断，才进入中断处理流程。

<div id="section-1" class="note-anchor"></div>

## 一、等设备、搬数据和收尾

读一次磁盘可以拆成三个问题。设备何时就绪？谁把数据写进内存？传完怎样知道？程序查询和中断都能解决第一个问题，DMA 解决的是第二个。于是同一次读盘里，完全可以既用 DMA 又用中断。

例题取自《综合题》、I/O 控制方式课件、《自测题集》输入输出系统章节和历年卷。

<div id="section-2" class="note-anchor"></div>

## 二、I/O系统基本概念

<div id="section-3" class="note-anchor"></div>

### 1. 输入输出系统作用

I/O 系统负责主机与外部设备之间的信息交换。例如，键盘输入按键，磁盘读写成块数据，打印机接收输出，网络设备双向收发。

<div id="section-4" class="note-anchor"></div>

## 三、I/O控制方式

这里比较程序查询、程序中断、DMA 和通道方式。通道有专门的 I/O 处理能力，能按通道程序组织一系列操作。下面比较前三种方式。

<div id="section-5" class="note-anchor"></div>

## 四、程序查询方式

<div id="section-6" class="note-anchor"></div>

### 1. 原理

CPU 循环读取设备状态。尚未就绪就继续查，已经就绪就从接口读数据并写入缓冲区。

<div id="section-7" class="note-anchor"></div>

### 2. 特点

控制逻辑简单，对硬件要求低。若设备要等很久，忙等循环就会占掉大量 CPU 时间。

<div id="section-8" class="note-anchor"></div>

### 3. 适用

硬件简单的系统或预计很快就能就绪的设备可以采用查询。若键盘隔几秒才有一次按键，CPU 仍在不停查询，代价就很高。

<div id="section-9" class="note-anchor"></div>

## 五、中断方式

<div id="section-10" class="note-anchor"></div>

### 1. 原理

设备就绪后发出中断请求。CPU 在允许响应时转入中断服务程序，处理完后返回。这里说的是由服务程序读写设备数据的方式。

<div id="section-11" class="note-anchor"></div>

### 2. 优点

等待期间 CPU 可以执行别的程序。设备长时间没有新数据时，CPU 就能省下大量轮询工作。

<div id="section-12" class="note-anchor"></div>

### 3. 缺点

服务程序还要搬数据。若每来一个字节就进出一次中断，保存和恢复现场的开销也会积累起来。

<div id="section-13" class="note-anchor"></div>

## 六、DMA 方式

<div id="section-14" class="note-anchor"></div>

### 1. DMA是什么？

DMA 是直接存储器访问（Direct Memory Access）。DMA 控制器在外设与主存之间传输数据，CPU 无需逐字节读接口、写内存。

<div id="section-15" class="note-anchor"></div>

## 七、一次 DMA 读盘的五个步骤

以下按 CPU 和 DMA 控制器共享一条系统总线的简化模型讨论。配置、传输和完成通知可对照 [UIC 操作系统课程讲义第 13.2.3 节](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/13_IOSystems.html)的读盘示例。

<div id="section-16" class="note-anchor"></div>

### 第一步，CPU 配置传输

CPU 设置主存起始地址、传输长度、方向等参数并启动设备。开头那次读盘的长度是 4096 B，方向是外设到主存。

<div id="section-17" class="note-anchor"></div>

### 第二步，设备请求传送

设备就绪，向 DMA 控制器发出请求。控制器再向总线仲裁部件申请使用总线。

<div id="section-18" class="note-anchor"></div>

### 第三步，仲裁和授权

仲裁通过后，CPU 在当前总线操作允许交接时让出总线，DMA 控制器取得使用权。交接没有改变 CPU 正在执行的程序，因此无需为这次让出总线保存现场。

<div id="section-19" class="note-anchor"></div>

### 第四步，传数据并更新计数

控制器把外设数据送入主存，按传输量更新地址和剩余计数。若每次只占用一个总线周期，后续传输还要再次申请总线。

<div id="section-20" class="note-anchor"></div>

### 第五步，结束并通知

本次占用结束后释放总线。整块传完时通常用中断通知 CPU，CPU 检查状态并处理结果。若系统采用轮询，也可以通过读取状态确认完成。

`CPU 配置 → 设备就绪并请求 → 仲裁授权 → 传输 → 完成通知`

<div id="section-21" class="note-anchor"></div>

## 八、三种 I/O 方式比较

| 方式 | 等待期间 | 数据由谁搬 | CPU 还要做什么 |
|---|---|---|---|
| 程序查询 | CPU 反复查状态 | CPU | 读写接口和内存 |
| 程序中断 | CPU 可执行其他工作 | CPU | 响应中断，执行服务程序 |
| DMA | CPU 可执行其他工作 | DMA 控制器 | 先配置，完成后检查结果 |

<div id="section-22" class="note-anchor"></div>

## 九、DMA 在什么情况下能省下 CPU 时间？

假设每个字节都要由 CPU 单独读写，4 KB 就有 4096 份搬运工作。DMA 可以把这些工作交给控制器。对大块连续数据，初始化和结束处理的开销能分摊到很多字节上，CPU 用于搬运的时间通常更少。

若只传一个字节，配置 DMA 的时间就可能超过一次直接读写。CPU 参与多少和整次传输耗时是两个指标。

<div id="section-23" class="note-anchor"></div>

## 十、DMA周期窃取

<div id="section-24" class="note-anchor"></div>

### 什么是周期窃取？

控制器借用一个或几个原本可供 CPU 访存的总线周期，搬完这批数据就交还总线。它可以多次申请，逐步搬完整块数据。

<div id="section-25" class="note-anchor"></div>

### 影响

外设可以陆续传输，CPU 也有机会在间隙访存。若二者恰好都需要同一条总线，CPU 可能等待。若 CPU 只做寄存器运算，影响就可能很小。

<div id="section-26" class="note-anchor"></div>

## 十一、中断基础

<div id="section-27" class="note-anchor"></div>

### 1. 什么情况产生中断？

I/O 完成、外设请求、定时器到时都可以引发外部中断。除零等由当前指令触发的程序异常通常单列为内部异常。广义的中断系统可把两类事件放在一起讨论。

<div id="section-28" class="note-anchor"></div>

### 2. 中断处理过程

`请求与判优 → CPU 响应 → 保护现场 → 执行服务程序 → 恢复现场 → 中断返回`

硬件和服务程序合起来保存返回地址、必要的状态和会被改写的寄存器。让出一次总线不会自动走这条流程。

<div id="section-29" class="note-anchor"></div>

## 十二、中断和 DMA 可以同时使用

| 比较 | 程序中断方式 | DMA 方式 |
|---|---|---|
| 传输控制 | CPU 执行服务程序 | 控制器按已设参数传送 |
| 常见场景 | 少量、间歇输入 | 大块连续读写 |
| CPU 开销 | 进出中断并搬数据 | 配置和结束处理，可能因争用总线而等待 |

DMA 完成中断也要由 CPU 响应。此时服务程序可以只检查完成状态，无需再把整块数据搬一遍。

<div id="section-30" class="note-anchor"></div>

## 十三、从题干确定比较条件

<div id="section-31" class="note-anchor"></div>

### 三种方式怎么区分？

先看谁查就绪状态，再看谁读写数据。中断通知只能说明设备怎样联系 CPU，单凭这点无法判断是不是 DMA。

<div id="section-32" class="note-anchor"></div>

### 流程从哪一步开始？

先写 CPU 初始化。随后设备请求、仲裁授权、控制器传输，最后通常中断通知。若题目只问总线交接，写到授权即可。

<div id="section-33" class="note-anchor"></div>

### 为什么可能更快？

大块连续传输时，CPU 省去逐次读写，有机会同时计算。设备自身速率和总线冲突仍会限制实际吞吐量。

<div id="section-34" class="note-anchor"></div>

## 十四、练习题

<div id="section-35" class="note-anchor"></div>

### 例题 1（历年类型）

对一次大块连续传输，以下哪种方式通常最少占用 CPU 来搬数据？

- A. 程序查询
- B. 程序中断
- C. DMA
- D. 手动输入

选 **C**。控制器负责数据传送，CPU 先配置，传完再收尾。

<div id="section-36" class="note-anchor"></div>

### 例题 2（简答）

比较程序查询、中断和 DMA。程序查询由 CPU 主动查状态并搬数据。程序中断方式让设备在就绪时通知 CPU，服务程序再搬数据。DMA 由控制器搬数据，大块连续传输时通常能减少 CPU 占用。

<div id="section-37" class="note-anchor"></div>

### 例题 3（流程题）

写出一次 DMA 输入过程。

`CPU 设置地址、长度和方向 → 外设就绪并请求 → DMA 控制器获准使用总线 → 数据写入主存 → 传完通常以中断通知 CPU`

<div id="section-38" class="note-anchor"></div>

## 十五、易错点

<div id="section-39" class="note-anchor"></div>

### 1. CPU 仍要参与

开始前要配置 DMA，结束后还要检查传输结果。

<div id="section-40" class="note-anchor"></div>

### 2. 区分两次响应

CPU 让出总线时无需保存现场。CPU 响应中断、转去执行服务程序时才要保护必要的现场。

<div id="section-41" class="note-anchor"></div>

### 3. 先说明效率指标

比较大块连续传输的 CPU 占用，DMA 通常有优势。对很短的传输，直接访问接口可能更省时。

<div id="section-42" class="note-anchor"></div>

### 4. 分清数据的两端

本题传送的两端是外设和主存。CPU 写控制寄存器是配置动作，磁盘数据可以直接进入主存缓冲区。

<div id="section-43" class="note-anchor"></div>

## 十六、回到那块 4 KB 缓冲区

`查询看状态，中断来通知，DMA 搬数据。`

配置在前，完成通知在后。传到一半若只交接总线，不用保存现场。整块完成后若响应中断，就要保护现场。
