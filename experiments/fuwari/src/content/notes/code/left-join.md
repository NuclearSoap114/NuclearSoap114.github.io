---
public: true
title: "没练过，怎么显示练了 1 次？"
series: "数据库"
subject: "SQL"
section: "分组与查询"
slug: "code/left-join"
order: 333
---

小林练了两次差分、一次树状数组。小何还没开始。报表要求两个人都要有一行，练习次数应该是 3 和 0。

先把两个表建好。下面用 MySQL 8.4，临时表只在当前会话里有效。

```sql
CREATE TEMPORARY TABLE Learner (
    learnerId INT PRIMARY KEY, learnerName VARCHAR(20)
);
CREATE TEMPORARY TABLE Practice (
    practiceId INT PRIMARY KEY, learnerId INT, algoName VARCHAR(20)
);
INSERT INTO Learner VALUES (1, '小林'), (2, '小何');
INSERT INTO Practice VALUES
    (1, 1, '差分'), (2, 1, '差分'), (3, 1, '树状数组');
```

## 把小何那一行单独看清楚

```sql
SELECT l.learnerName, p.practiceId, p.algoName
FROM Learner AS l
LEFT JOIN Practice AS p ON p.learnerId = l.learnerId
ORDER BY l.learnerId, p.practiceId;
```

| 人 | 练习号 | 算法 |
|---|---:|---|
| 小林 | 1 | 差分 |
| 小林 | 2 | 差分 |
| 小林 | 3 | 树状数组 |
| 小何 | NULL | NULL |

小何在右表一条都没配上。左连接仍然给他留了最后一行。

```sql
SELECT l.learnerName,
       COUNT(*) AS rows_after_join,
       COUNT(p.practiceId) AS attempts,
       COUNT(DISTINCT p.algoName) AS kinds
FROM Learner AS l
LEFT JOIN Practice AS p ON p.learnerId = l.learnerId
GROUP BY l.learnerId, l.learnerName
ORDER BY l.learnerId;
```

| 人 | 连接后的行数 | 练习次数 | 算法种数 |
|---|---:|---:|---:|
| 小林 | 3 | 3 | 2 |
| 小何 | 1 | 0 | 0 |

`COUNT(*)` 数到了那一行。练习号是右表里的主键，真的练过就一定有编号。用 `COUNT(p.practiceId)` 才能把补出来的 `NULL` 排除掉。

## 现在只统计差分

```sql
SELECT l.learnerName, COUNT(p.practiceId) AS attempts
FROM Learner AS l
LEFT JOIN Practice AS p
  ON p.learnerId = l.learnerId AND p.algoName = '差分'
GROUP BY l.learnerId, l.learnerName
ORDER BY l.learnerId;
```

结果是小林 2 次、小何 0 次。把最后一个条件挪到 `WHERE` 呢？

```sql
SELECT l.learnerName, COUNT(p.practiceId) AS attempts
FROM Learner AS l
LEFT JOIN Practice AS p ON p.learnerId = l.learnerId
WHERE p.algoName = '差分'
GROUP BY l.learnerId, l.learnerName
ORDER BY l.learnerId;
```

只剩小林。小何那一行的算法名是 `NULL`，跟“差分”比较得不到真值，筛选时就被丢掉了。

所以改查询之前，先问报表里要不要保留零次练习的人。要留，就在右表匹配的时候限定算法。

参考 MySQL 8.4 手册中的 [JOIN 子句](https://dev.mysql.com/doc/refman/8.4/en/join.html)和 [COUNT 的空值处理](https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html)。
