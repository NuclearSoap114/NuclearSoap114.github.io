---
public: true
title: "TCP 协议"
series: "大二下期末复习"
subject: "计算机网络"
section: "习题解析"
slug: "semester/networks/exercises/tcp-协议"
order: 172
---

<div id="section-1" class="note-anchor"></div>

## 一、考点概述

画 TCP 时序图，先分清两个符号。大写 ACK 是确认标志，小写 ack 是期望对方下次发送的序号。SYN 和 FIN 各占一个序号，纯 ACK 不占。

---

<div id="section-2" class="note-anchor"></div>

## 二、TCP vs UDP

| 特性 | TCP | UDP |
|------|:---:|:---:|
| **连接** | 面向连接（需建立连接） | 无连接 |
| **可靠** | 可靠（确认、重传） | 不可靠（尽力而为） |
| **顺序** | 保证有序 | 不保证 |
| **开销** | 首部至少 20 字节 | 首部 8 字节 |
| **适用场景** | HTTP/1.1、FTP、邮件 | 常规 DNS 查询、部分实时音视频 |

---

<div id="section-3" class="note-anchor"></div>

## 三、三次握手（建立连接）🌟

<div id="section-4" class="note-anchor"></div>

### 时序图

```
客户端                                   服务器
  │                                        │
  │──── SYN=1, seq=x ─────────────────────→│  ① 客户端请求建立连接
  │                                        │
  │←── SYN=1, ACK=1, seq=y, ack=x+1 ───────│  ② 服务器确认 + 请求
  │                                        │
  │──── ACK=1, seq=x+1, ack=y+1 ──────────→│  ③ 客户端确认
  │                                        │
  │         连接建立，开始传数据           │
```

<div id="section-5" class="note-anchor"></div>

### 每一步的意义

| 步骤 | 方向 | 标志位 | 作用 |
|:----:|------|--------|------|
| **第一次** | C → S | SYN=1 | 客户端请求建立连接，发送初始序号 x |
| **第二次** | S → C | SYN=1, ACK=1 | 服务器同意连接 + 确认收到请求（ack=x+1），发送自己的初始序号 y |
| **第三次** | C → S | ACK=1 | 客户端用 ack=y+1 确认服务器的 SYN |

> **第三次握手能拦住迟到的旧 SYN 吗？**
>
> 旧 SYN 还是可能到。服务器先回 SYN+ACK，等到客户端确认服务器的初始序号后再进入 ESTABLISHED。见 [RFC 9293 §3.5](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.5)。

---

<div id="section-6" class="note-anchor"></div>

## 四、四次挥手（释放连接）

<div id="section-7" class="note-anchor"></div>

### 时序图

假设双方之前发的数据都已确认，接下来客户端从 u 开始，服务器从 v 开始。图中两个 FIN 都不带数据。

```
客户端                                      服务器
  │                                           │
  │── FIN=1, ACK=1, seq=u, ack=v ────────────→│  ① 我说完了
  │←─ ACK=1, seq=v, ack=u+1 ──────────────────│  ② 知道了
  │                                           │
  │    （服务器还可以发数据，略去数据和确认） │
  │                                           │
  │←─ FIN=1, ACK=1, seq=w, ack=u+1 ───────────│  ③ 我也说完了
  │── ACK=1, seq=u+1, ack=w+1 ───────────────→│  ④ 知道了
  │                                           │
  │  TIME-WAIT，等 2MSL                       │  收到④后关闭
```

**为什么③的 seq 从 v 变成了 w？** ②只是确认，不占序号。假如 v=300，服务器接着发了 20 字节，③的 w 就是 320，④要填 ack=321。没发数据时 w=v。

<div id="section-8" class="note-anchor"></div>

### 每一步的意义

| 步骤 | 方向 | 作用 |
|:----:|------|------|
| **第一次** | C → S (FIN) | 客户端关闭数据发送方向 |
| **第二次** | S → C (ACK) | 服务器确认收到，但可能还有数据要发 |
| **第三次** | S → C (FIN) | 服务器数据发完了，关闭发送方向 |
| **第四次** | C → S (ACK) | 客户端确认收到，进入 TIME-WAIT |

> **能画成三条箭头吗？**
>
> 如果服务器收到了①，也准备关闭发送方向，就可以把②和③合在一起发。取 u=100、v=300，中间没有数据，合并后的报文就是 `FIN=1, ACK=1, seq=300, ack=101`，客户端回 `seq=101, ack=301, ACK=1`。若服务器还得继续发送，按上图分开画。

<div id="section-9" class="note-anchor"></div>

### TIME-WAIT 状态

图中客户端主动关闭，所以它等 2MSL，即两倍的报文段最大生存时间。若④丢了，服务器会重发 FIN，客户端还能再回 ACK 并重新计时。若由服务器先关，双方在图里的角色也要调换。

可对照 [RFC 9293 §3.6 图 12](https://www.rfc-editor.org/rfc/rfc9293.html#figure-12) 和 [§3.10.7.4 的 FIN 处理](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.10.7.4)。

---

<div id="section-10" class="note-anchor"></div>

## 五、同类练习题

> 简述 TCP 第三次握手的作用。如果不进行第三次握手会有什么问题？

假设客户端的第一个 SYN 在网络中滞留很久，客户端早已放弃连接。服务器现在才收到这个 SYN，回了 SYN+ACK。若只握两次，服务器这时就误以为连接已经建立。第三次握手要求客户端确认服务器的 SYN，服务器才有依据进入 ESTABLISHED。

> **记忆口诀**
>
> - 三次握手　SYN → SYN+ACK → ACK
> - 四次挥手　FIN → ACK → FIN → ACK（“我关了→知道了→我也关了→知道了”）
>
> 挥手口诀只记每步的主要作用。标志位写全时，图中两条 FIN 都带 ACK。
