---
title: "BioLib：形式化生物学与自动发现"
date: 2026-12-18
tags:
  - BioLib
  - 形式化生物学
  - Lean
  - 科研工具
categories:
  - 科研工具

topic: 生物信息学
kind: 项目日志
updated: 2026-12-27
description: "在 BioLib 里读一条定理，可以先把前提写在纸上，再读结论。以 p53–MDM2 为例，形式化证明检查的是推导；实验是否在相应的细胞、剂量和时间下观察到这种关系，还要回到论文。"
---

在 BioLib 里读一条定理，可以先把前提写在纸上，再读结论。以 p53–MDM2 为例，形式化证明检查的是推导；实验是否在相应的细胞、剂量和时间下观察到这种关系，还要回到论文。

新增了公开研究网络站点 **[BioLib](https://forrestgump618.github.io/BioLib/)**：一个面向生物学发现的开源形式化基础。

写于 2026 年 12 月 18 日。彼时公开的 Lean 库包含 **79 个独立定理** 与 **14 个带 `simp` 归因的声明**，合计 **93 条声明**。这些是形式化声明，不等同于实验或临床验证。

BioLib 同时提供只读的 **BioExplorer**。当时公开的 **p53–MDM2** 证据为摘要级记录，仍待全文核验。

- [访问 BioLib 站点](https://forrestgump618.github.io/BioLib/)
- [查看 GitHub 仓库](https://github.com/ForrestGump618/BioLib)
