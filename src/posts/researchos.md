---
title: "Research OS：个人科研工作台"
date: 2026-12-28
tags: [科研, ResearchOS, 数据分析]
categories: [工具]
draft: false
topic: 计算与开发
kind: 项目日志
summaryFromDescription: true
description: "Research OS 是一款开源的个人科研工作台，提供 Windows 和 macOS 版本。在同一个课题中，可以检索 PubMed、批注 PDF、分析和复算数据，用看板和甘特图安排进度。AI 研究助手可以根据项目文件创建任务、查询数据并整理笔记。"
---

**Research OS** 是一款面向个人研究者的开源桌面工作台。你可以在同一个课题里查阅文献、分析数据、安排研究进度，也可以直接用自然语言把这些工作交给研究助手。

[下载 Research OS](https://github.com/ForrestGump618/ResearchOS/releases/latest) · [GitHub 源码](https://github.com/ForrestGump618/ResearchOS) · [使用手册](https://github.com/ForrestGump618/ResearchOS/blob/main/使用与升级.md)

## 课题管理

打开课题，总览页会显示最近更新的资料、最新分析结果和今天的日程。点击一条结果，可以查看对应的分析方案和原始数据。

**看板**用于跟进任务进度，**甘特图**展示各项工作的起止时间。同一项任务可以分几次安排在日历上。

## AI 研究助手

连接本地项目文件夹后，助手可以阅读项目说明、整理文件、查询数据，也可以直接创建任务、安排日程，把结果保存为课题笔记。

> 读一下项目计划书，把下个月要交付的材料列出来，按截止日期建好任务。

助手执行时，你可以随时补充要求，或撤回尚未提交的安排。点击回复下方的记录名称，就能打开新建的任务或笔记。

<figure class="md-figure">
  <img src="/images/researchos/assistant.png" alt="研究助手根据补充要求撤回初稿安排，只保留校对终稿任务" width="1440" height="900" loading="lazy" />
  <figcaption>对话中调整任务安排。来源：Research OS 0.7.1</figcaption>
</figure>

## 文献检索与阅读

在 **PubMed** 中按关键词、检索式或文献编号查找论文，直接收录到课题，持续追踪新发表的研究。文献列表支持复制引文，也可以按 RIS 或 BibTeX 格式导出题录文本。

内置 **PDF 阅读器**支持全文搜索、高亮、批注和书签。选中一段原文，可以继续检索相关文献，或让助手结合上下文生成阅读笔记。批注保留页码，点击即可回到原文。

<figure class="md-figure">
  <img src="/images/researchos/reader.png" alt="PDF 阅读器左侧高亮原文，右侧显示批注和对应页码" width="1440" height="900" loading="lazy" />
  <figcaption>在原文旁查看批注。来源：Research OS 0.7.1</figcaption>
</figure>

## 数据分析与复算

导入数据表后，可以指定分析单位、分组字段和缺失值处理方式，保存为分析方案。每次运行都会单独记录输入数据、纳入行数和计算结果。

需要复核时，可以打开任一次运行，查看当时使用的方案和数据，在本机重新计算。复算结果单独保存，方便与原结果对照。

<figure class="md-figure">
  <img src="/images/researchos/datasets.png" alt="数据集页面展示原表、分析方案、首次运行和本机复算记录" width="1440" height="900" loading="lazy" />
  <figcaption>同一张表的分析方案和两次运行记录。来源：Research OS 0.7.1</figcaption>
</figure>

## 下载与使用

Research OS 提供 [Windows 安装版、免安装版和 macOS 通用版](https://github.com/ForrestGump618/ResearchOS/releases/latest)。整理文献、管理课题和安排日程无需配置模型。使用研究助手时，可在设置中接入支持工具调用的模型。

**数据存储**　工作区保存在本机。使用远程模型时，提问、所选内容、文件路径、助手读取的文本和查询结果可能会发送给模型服务。连接文件夹前，请确认其中的资料适合分享。
