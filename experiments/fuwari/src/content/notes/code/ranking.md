---
public: true
title: "并列第一，下一名排第几？"
series: "数据库"
subject: "SQL"
section: "分组与查询"
slug: "code/ranking"
order: 332
---

图论这张榜只剩三个算法，难度是 5、5、4。两个 5 都排第一，4 算第二还是第三？

先建一张临时表。开另一个连接就看不见它了，下面几段放在同一个 MySQL 8.4 会话里跑。

```sql
CREATE TEMPORARY TABLE Algorithm (
    algoId INT PRIMARY KEY,
    algoCategory VARCHAR(20),
    algoName VARCHAR(30),
    algoLvl INT
);

INSERT INTO Algorithm VALUES
(1, '图论', '最大流', 5),
(2, '图论', '最小费用最大流', 5),
(3, '图论', '强连通分量', 4),
(4, '动态规划', '数位 DP', 4),
(5, '动态规划', '区间 DP', NULL);
```

## 先数一数哪些行能排

```sql
SELECT COUNT(*) AS total, COUNT(algoLvl) AS filled
FROM Algorithm;
```

结果是 `5 | 4`。区间 DP 占一行，难度暂时空着，所以不计入第二个数。下一个查询先把它筛掉。

## 每个算法留一行

```sql
SELECT algoCategory, algoName, algoLvl,
       RANK()       OVER w AS r,
       DENSE_RANK() OVER w AS dr,
       ROW_NUMBER() OVER (
           PARTITION BY algoCategory
           ORDER BY algoLvl DESC, algoId
       ) AS rn
FROM Algorithm
WHERE algoLvl IS NOT NULL
WINDOW w AS (PARTITION BY algoCategory ORDER BY algoLvl DESC)
ORDER BY algoId;
```

| 类别 | 算法 | 难度 | r | dr | rn |
|---|---|---:|---:|---:|---:|
| 图论 | 最大流 | 5 | 1 | 1 | 1 |
| 图论 | 最小费用最大流 | 5 | 1 | 1 | 2 |
| 图论 | 强连通分量 | 4 | 3 | 2 | 3 |
| 动态规划 | 数位 DP | 4 | 1 | 1 | 1 |

看强连通分量这一行。比它难的有两条，所以 `RANK()` 给 3。比它难的难度只有一档，所以 `DENSE_RANK()` 给 2。

`ROW_NUMBER()` 只管发序号。两个 5 要分出先后，就在它自己的排序条件里加唯一的 `algoId`。换到动态规划那张榜，`PARTITION BY` 让名次又从 1 开始。

## 编号加错地方，并列就没了

试着把编号也加到 `RANK()` 里面。

```sql
SELECT algoId, RANK() OVER (ORDER BY algoLvl DESC, algoId) AS r
FROM Algorithm
WHERE algoCategory = '图论'
ORDER BY algoId;
```

现在三行的名次变成 1、2、3。两个 5 的编号不同，按两个字段比较就不再并列。只想让结果每次按相同的顺序显示，把编号写在最外层的 `ORDER BY` 就够了。

参考 MySQL 8.4 手册里的[窗口函数](https://dev.mysql.com/doc/refman/8.4/en/window-function-descriptions.html)和[聚合函数](https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html)。
