---
public: true
title: "TCP 拥塞控制"
series: "大二下期末复习"
subject: "计算机网络"
section: "传输层协议"
slug: "semester/networks/notes/tcp-拥塞控制"
order: 152
---

> 来源：谢希仁《计算机网络》第6章

---

<div id="section-1" class="note-anchor"></div>

## 一、两个核心变量

| 变量 | 含义 |
|------|------|
| **cwnd**（拥塞窗口） | 发送方根据拥塞程度动态调整 |
| **ssthresh**（慢开始门限） | `cwnd < ssthresh` 用慢开始，`cwnd > ssthresh` 用拥塞避免。相等时两种都行，本题转拥塞避免 |

> 发送窗口 = min(cwnd, rwnd)。下文按经典 Reno 算，窗口大小用满长报文段（1 SMSS）作单位。

---

<div id="section-2" class="note-anchor"></div>

## 二、四种算法

<div id="section-3" class="note-anchor"></div>

### 1. 慢开始 (Slow Start)

**收到一个 ACK，窗口从 4 变成几？** 如果这个 ACK 新确认了一个满长段，按每段单独确认的算法，4 变 5。

慢开始时，每个确认了新数据的 ACK 最多让 cwnd 增加 1。假设发满窗口、每个满长段都单独确认、还没碰到门限，发出去的 4 段各回一个 ACK，窗口就从 4 → 5 → 6 → 7 → 8。这样算，**约一个 RTT 翻一倍**。遇到延迟确认，一轮里收到的 ACK 可能更少。

<div id="section-4" class="note-anchor"></div>

### 2. 拥塞避免 (Congestion Avoidance)

窗口用满时，每经过一个 RTT，cwnd 约增加 1。仍是 4 个满长段，这回一轮下来只从 4 增到约 5。

<div id="section-5" class="note-anchor"></div>

### 3. 快重传 (Fast Retransmit)

收到 **3 个重复 ACK**，立即重传缺失的报文段，不等超时。比如确认号依次是 100、100、100、100，后面三个才算重复。

<div id="section-6" class="note-anchor"></div>

### 4. 快恢复 (Fast Recovery)

- 第 3 个重复 ACK 到来时，调低门限，暂把 cwnd 设为 `ssthresh + 3`。
- 此后每多一个重复 ACK，cwnd 加 1。
- 收到确认新数据的 ACK 后，cwnd 回到 ssthresh，转入拥塞避免。

---

<div id="section-7" class="note-anchor"></div>

## 三、超时 vs 3 重复 ACK

设还有 12 个满长段没得到累计确认（FlightSize = 12）。本题按 `ssthresh = max(FlightSize / 2, 2)` 计算，门限取 6。

| 事件 | cwnd 变化 | 下一阶段 |
|------|-----------|----------|
| 该段首次重传超时 | 降到 1 | 重传后重新慢开始 |
| 收到第 3 个重复 ACK | 暂设为 6 + 3 = 9 | 快恢复，收到新确认后回到 6 |

这里按实际未确认的数据量折半。只有发满拥塞窗口时，才可以直接拿 cwnd 来算。详见 [RFC 5681 §3.1](https://www.rfc-editor.org/rfc/rfc5681.html#section-3.1) 和 [§3.2](https://www.rfc-editor.org/rfc/rfc5681.html#section-3.2)。

---

<div id="section-8" class="note-anchor"></div>

## 经典例题

**描述 TCP 拥塞控制的四种算法。**

把慢开始和拥塞避免画在同一张图上，横轴用 RTT。假设初始 cwnd = 1，ssthresh = 16，按上面每段一个 ACK 的条件算。

```
经过的 RTT   0   1   2   3   4   5   6
cwnd         1   2   4   8  16  17  18
```

慢开始时近似翻倍，到了 16 按题设改为每轮加 1。途中若收到 3 个重复 ACK，快重传负责补发缺的那一段，快恢复负责调整窗口。

---

<div id="section-9" class="note-anchor"></div>

## 易错点

| 易错点 | 正确理解 |
|--------|----------|
| 初始窗口一定是 1 | 这里的 1 是例题给的初值 |
| 慢开始每次确认都翻倍 | 区分一个 ACK 和一轮 RTT |
| 超时和 3 个重复 ACK 都把窗口减半 | 分别画出新的门限和 cwnd，两条线可以不重合 |

---

<div id="section-10" class="note-anchor"></div>

## 考试重点

1. 四种算法各自的操作和触发条件
2. 超时 vs 3 重复 ACK 的处理区别
3. 能画出 cwnd 变化曲线
