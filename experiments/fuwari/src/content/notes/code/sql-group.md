---
public: true
title: "分组计数，为什么有的组显示 0，有的组不见了？"
series: "数据库"
subject: "SQL"
section: "分组与查询"
slug: "code/sql-group"
order: 331
---

## 查到一条，为什么数出来是 0？

每类有几个算法没填难度？选好 MySQL 练习库，在同一会话里试这三行。`NULL` 表示还没填。

```sql
CREATE TEMPORARY TABLE Algo (
  algoCategory VARCHAR(20), algoName VARCHAR(30), algoLvl INT
);
INSERT INTO Algo VALUES
  ('图论', '最大流', 5),
  ('动态规划', '数位 DP', 4),
  ('动态规划', '区间 DP', NULL);
```

先看每类有几条记录，其中几条填了难度。

```sql
SELECT algoCategory, COUNT(*) AS total,
       COUNT(algoLvl) AS filled
FROM Algo
GROUP BY algoCategory
ORDER BY total DESC;
```

| 类别 | total | filled |
|---|---:|---:|
| 动态规划 | 2 | 1 |
| 图论 | 1 | 1 |

在 `FROM` 和 `GROUP BY` 之间加上 `WHERE algoLvl IS NULL`，结果只剩 `动态规划 | 1 | 0`。

`WHERE` 只留下区间 DP。`COUNT(*)` 数行，得到 1。`COUNT(algoLvl)` 只数填了难度的行，得到 0。要数没填的，这里用 `COUNT(*)`。

## 图论怎么连 0 都没有？

图论只有难度为 5 的最大流。`WHERE` 筛掉它后，`GROUP BY` 只能分出动态规划这一组。

把条件换成 `WHERE algoLvl > 5`，分组查询返回 **0 行**。不分组呢？

```sql
SELECT COUNT(*), COUNT(algoLvl)
FROM Algo
WHERE algoLvl > 5;
```

即使没有符合条件的记录，合计也占 **1 行**，两个计数都是 0。

要让图论也显示 0，就去掉 `WHERE`，按类别算 `COUNT(*) - COUNT(algoLvl)`。动态规划有 1 行没填，图论有 0 行。这次两个组都在。
