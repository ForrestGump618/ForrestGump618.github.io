---
title: "CellToGWAS：细胞类型富集检验与优先级排序"
date: 2023-08-19
updated: 2026-12-30
tags: [GWAS, Python, 细胞类型注释]
categories: [生物信息学]
topic: 生物信息学
kind: 教程
summaryFromDescription: true
description: "如何从 GWAS 中识别值得追踪的细胞类型？CellToGWAS 用染色体符号翻转检验富集，用家族留出评估细胞排序。本文给出算法推导、模拟和同类工具实测，并以乳腺癌多组学数据演示分析流程。"
---

## 摘要

[CellToGWAS](https://github.com/ForrestGump618/celltogwas/releases/tag/v1.2.0a1) 将细胞表达特异性与全基因组关联研究（GWAS）的基因统计量联系起来。本文介绍研究版 **1.2.0a1** 的两项核心算法。`block-gene` 在染色体内校正基因间相关和协变量，组合五种方向性得分，精确计算符号翻转检验的单侧 P 值。`rank-gene` 从表达权重和遗传关联中提取 20 个特征，学习同一性状下不同细胞的相对优先级。

两批共 24,000 次基因水平模拟显示，在分散弱效应场景下，采用距离相关模型的检出率为 77.25%，旧版自适应检验为 56.90%。信号集中于单条染色体时，两者的检出率分别为 10.20% 和 93.70%。在基于实测基因型的 1,683 对模拟中，完全零效应下 CellToGWAS 与 MAGMA 的家族错误率为 4.17% 和 5.56%。七种定向富集场景中，MAGMA 在五种场景的目标检出率显著更高。

在 38 个有生物学参照的性状上，按 11 个家族完整留出评估，学习排序的家族等权首位命中率为 77.79%，偏相关排序为 72.25%。后续增加的 20 特征等权对照达到 78.70%。乳腺癌实例展示了如何将富集结果与独立表达图谱和组织空间分布相互核对。

## 1　引言

2023 年写下最初的 CellToGWAS 时，我关心的是坐标映射。给定一组细胞标记基因，怎样从 GTF 取出它们的基因组区间，又有多少 GWAS 位点落在这些区间里？这个步骤在候选位点注释中仍然实用。涉及细胞类型比较时，一个新问题随之出现。某类细胞有更长的标记基因，或者这些基因附近的变异更密集，单看命中数也会让它排在前面。

基因关联分析提供了另一种切入点。[MAGMA](https://doi.org/10.1371/journal.pcbi.1004219) 将同一基因附近的多个变异汇总成基因统计量，并估计基因间相关。接下来可以检验，控制基因长度、变异覆盖和表达丰度后，对某类细胞越特异的基因，遗传关联是否整体更强。这个问题的难点在于，邻近基因可以共享相同的关联峰。十个高分基因集中在一处，和十条染色体各贡献一个高分基因，给出的独立信息量有很大差别。

新版本把结果分为两类。**富集检验**给出预先指定的细胞程序在零假设下获得当前得分或更大得分的概率。**优先级排序**回答有限实验资源先投向哪类细胞更有希望。前者需要校准，后者需要检验模型能否把从未参与训练的一组性状排好。两种输出分别接受模拟和留出评估。

以平均红细胞血红蛋白量（MCH）为例，红细胞程序在 22 条常染色体上都贡献了正向得分。全部符号配置中仅有原始配置达到观测值，单侧 P 值为 1/4,194,304。在 3,996 个性状与细胞组合中做 Holm 校正后，P 值为 0.000953。线性斜率为 1.608，边际 95% 区间为 1.321 至 1.901。把整个红系性状家族从训练数据中移除后，学习排序仍将红细胞排在 54 类候选细胞之首。

<figure class="md-figure">
  <a href="/images/celltogwas/fig1-algorithm.png"><img src="/images/celltogwas/fig1-algorithm.png" width="2480" height="3507" alt="CellToGWAS 从表达权重与基因关联到五种得分、染色体翻转、斜率区间和留出排序，示例为平均红细胞血红蛋白量与红细胞" loading="lazy" /></a>
  <figcaption>图 1　CellToGWAS 的计算流程与红细胞算例。最大单条染色体信息占比为 11.4%，有效染色体数为 17.19。底部从左到右分别显示全部符号配置的得分分布、线性斜率和留出排序。点击图片查看原图。</figcaption>
</figure>

## 2　统计方法

### 2.1　从供者表达谱构造连续权重

输入表以基因为行。每个基因 $g$ 提供唯一标识、染色体、位置、遗传关联强度 $z_g$、各类细胞的非负权重和一组协变量。以 MAGMA 为例，基因 Z 值越大表示关联证据越强。基因统计量中没有保留等位基因改变表达的方向。

细胞表达矩阵按供者和谱系汇总原始 UMI，每一组按文库大小归一到一万份计数，再对合格供者取等权平均。设 $x_{gc}$ 为基因 $g$ 在谱系 $c$ 中的均值，$d_{gc}$ 是检出该基因的供者比例。对 $K$ 类细胞，先计算相对表达及 Tau 特异性，再设置权重。

$$
a_{gc}=\frac{x_{gc}}{\max_j x_{gj}},\qquad
\tau_g=\frac{\sum_{j=1}^{K}(1-a_{gj})}{K-1}
$$

$$
w_{gc}=a_{gc}\,\tau_g\,\mathbf{1}\{d_{gc}\ge d_0\}
$$

例如一个只在某一类细胞中表达的基因，峰值相对表达和 Tau 都为 1。一个在各类细胞中等量表达的基因，Tau 为 0。所有细胞均未检出的基因先从测量背景中筛去。保留测量背景内的零权重基因，便于比较不同程度的细胞特异性。面板未覆盖的基因单独处理。

### 2.2　染色体内的广义最小二乘

对染色体 $b$，令 $X_b$ 包含截距和协变量。将工作变换 $H_b$ 同时施于设计矩阵、基因 Z 值和权重函数。对列归一化后的 $H_bX_b$ 做奇异值分解，保留非冗余方向组成 $Q_b$，以投影矩阵去除协变量能解释的部分。

$$
M_b=I-Q_bQ_b^{\mathsf T},\qquad r_b=M_bH_bz_b
$$

$$
u_{bf}=M_bH_b f(w_b)
$$

权重在全基因组内按每列最大值缩放。投影后每条染色体至少保留四个残差自由度。这样处理可让不同染色体具有各自的协变量效应，并使一条染色体上的异常峰不参与其他染色体的参数拟合。

工作变换有三种选择。未提供相关信息时，取 $H_b=I$。给定固定距离尺度 $L$ 时，按相邻基因起点的距离 $\Delta_i$ 设置 $a_i=0.5\exp(-\Delta_i/L)$，首行保持原值，其余行用 $(v_i-a_iv_{i-1})/\sqrt{1-a_i^2}$ 变换。这个高斯马尔可夫模型可用于测试结果对局部相关的敏感性。

有同一次 MAGMA 1.10 计算生成的 `.genes.raw` 时，可以直接使用基因相关矩阵 $C_b$。为稳定求逆，取满足以下约束的最小收缩系数 $\lambda\ge 0.10$。

$$
\widetilde C_b=(1-\lambda)C_b+\lambda I,
\quad \lambda_{\min}(\widetilde C_b)\ge0.10
$$

对 $\widetilde C_b$ 做对称特征分解，得到 $H_b=\widetilde C_b^{-1/2}$。变换和投影使用相同的基因次序。保留原始记录顺序尤其重要，因为每条记录尾部的相关系数依靠前序记录定位。程序先解释原始索引，再取目标基因子集，并核对标识、染色体及 Z 值。

### 2.3　五种得分怎样合成一次检验

某个谱系可能有大量轻度特异的基因，也可能只有极少数高度特异的基因。两种结构需要关注的权重范围不同。程序将残差按每条染色体的稳健尺度标准化，得到 $t=r/(\operatorname{median}|r|/0.67449)$。尺度接近零时改用均方根。表中每一行把证据向量与对应的 $u_{bf}$ 做内积，得到该染色体的分量得分。

| 分量 | 投影前权重函数 | 残差证据 | 合成权重 |
| --- | --- | --- | ---: |
| 线性趋势 | $w$ | $r$ | 0.35 |
| 有界趋势 | $w$ | 将 $t$ 截在 −1.5 至 1.5 | 0.20 |
| 强特异性 | $w^2$ | $r$ | 0.15 |
| 高权重集合 | 正权重且达到全局第 90 百分位，保留并列 | $r$ | 0.15 |
| 尾部信号 | $w^4$ | 保留 $t$ 超过正负 2 的部分，保留符号，幅度上限为 4 | 0.15 |

设 $s_k$ 是第 $k$ 个分量在所有染色体上的得分向量，定义 $D(s)=s/\lVert s\rVert_2$，零向量映射到零。先消除量纲，再按表中固定系数 $\alpha_k$ 合并。

$$
c=D\!\left(\sum_{k=1}^{5}\alpha_k D(s_k)\right),
\qquad T=\sum_b c_b
$$

每个谱系的主检验只使用 $T$。五个分量另存于诊断表，帮助判断结果主要来自全体基因的趋势，还是少数高权重基因。合成系数是预设的设计参数。

### 2.4　把四百多万次符号翻转化为两张短表

在零假设下，给定表达权重、协变量和工作相关矩阵，要求染色体得分的联合分布对各条染色体独立翻转符号保持不变。一组充分条件是染色体间误差向量相互独立、各自关于零中心对称，协变量正确描述条件均值。染色体内可以存在相关性和不同的方差。投影在染色体内完成，五种残差变换均具有奇对称性，归一化因子在符号翻转后不变。这些性质使同一次翻转可以作用到全部得分分量。

若将染色体集合 $A$ 的符号翻转，统计量将减少 $2\sum_{b\in A} c_b$。因此正向富集检验只需统计哪些子集的贡献之和小于或等于零。

$$
p=2^{-B}\sum_{A\subseteq\{1,\ldots,B\}}
\mathbf{1}\!\left\{\sum_{b\in A}c_b\le0\right\}
$$

以人类 22 条常染色体为例，全部符号配置有 4,194,304 种。程序把染色体分成两组，每组只有 2,048 个子集和。将右表排序后，对于左表中的每个值 $x$，用二分查找数出右表中不超过 $-x$ 的值。累加即可得到精确尾部计数，原始配置和并列值都计入。每个检验的时间复杂度约为 $O(B2^{\lceil B/2\rceil})$。`--exact-p` 支持最多 26 条染色体。

这条公式也解释了检验偏好什么样的证据。假设只有一条染色体贡献正得分，其他贡献恰为零，则一半符号配置与观测值相同，单侧 P 值为 0.5。若有五条染色体都贡献正得分，其他贡献为零，P 值可达到 1/32。信号来自多少条染色体会直接影响检验的分辨率。

### 2.5　效应量、区间和多重校正

线性分量提供便于解释的效应量。令 $u_b$ 为投影后的线性权重，$S_b=u_b^\mathsf T r_b$，$I_b=u_b^\mathsf T u_b$。线性斜率由 $\sum_b S_b/\sum_b I_b$ 算出，报告时换回原权重单位。程序同时输出最大染色体信息占比，以及有效染色体数

$$
B_{\mathrm{eff}}=\frac{(\sum_b I_b)^2}{\sum_b I_b^2}.
$$

在共同加性斜率模型下，检验任一候选斜率 $\beta$ 时，第 $b$ 条染色体贡献变为 $S_b-\beta I_b$。每个翻转集合对应的临界值为 $\sum_{b\in A}S_b/\sum_{b\in A}I_b$。对这些比值的两个尾部做顺序统计量反演，可得到线性斜率的边际 95% 区间。信息量为零的集合在任意斜率下均计为并列。本文实例使用 19,999 次随机翻转和原始配置估计区间，主检验的混合得分 P 值则精确计数。

多细胞、多性状分析先界定一组需要同时回答的问题。本文在同一面板的全部性状和细胞组合上使用 Holm 控制家族错误率，并报告 Benjamini–Yekutieli（BY）错误发现率校正。命令每次读取一个性状时，应把多个性状的原始 P 值合并后再做全局校正。

### 2.6　学习细胞优先级

`rank-gene` 先对基因权重和关联强度调整协变量，再组合四种权重幂次（0.5、1、2、4）和四种证据表示（线性、有界、平均秩、正向超额），得到 16 个偏相关特征。另将各谱系的标准化连续权重组成矩阵 $U$，对四种证据 $Y$ 做联合岭回归，补充四个特征。

$$
\widehat B=(U^\mathsf T U+I)^{-1}U^\mathsf T Y
$$

每个性状内按细胞类型标准化这些特征。设 $d$ 为生物学参照细胞和另一个候选细胞的特征差，模型学习参数 $\theta$，使参照细胞倾向排在前面。目标函数为

$$
\mathcal L(\theta)=
\mathbb E_\omega\log(1+\exp(-d^\mathsf T\theta))
+0.025\lVert\theta\rVert_2^2.
$$

权重 $\omega$ 先给每个生物学家族相同的总权重，再在家族内平均分配给性状，最后在性状内平均分配给细胞对。优化采用带回溯线搜索的阻尼牛顿法。

还有一种不依赖参照标签的用法。将性状内标准化的 20 个特征直接取平均，相当于令每个系数为 1/20。两种排序都可以把单个细胞的优先分数分解成 20 项相加的贡献，便于核对首位细胞主要受哪类特征影响。候选细胞集合参与标准化，跨性状比较时应固定候选集。

## 3　软件实现

CellToGWAS 保留了从基因注释到变异匹配的原始功能。GTF 和 GFF3 的一基闭区间在进入索引前转换为零基半开区间。例如闭区间 [101, 200] 在 BED 中写成 [100, 200)。在此基础上可加入启动子和外部调控区的权重。若上游已经提供基因关联统计量，则可直接进入基因层分析。

| 研究问题 | 命令 | 关键输出 |
| --- | --- | --- |
| 一个谱系是否在多条染色体上呈现正向富集 | `block-gene` | 混合得分 P 值、线性斜率与区间、逐染色体贡献 |
| 关联是否主要集中在少数高特异性基因 | `adaptive-gene` | 按染色体循环平移校准的自适应检验和分量信息 |
| 应优先跟进哪些候选细胞 | `rank-gene` | 性状内的相对优先级与名次 |

使用基因相关矩阵时，主要计算开销来自每条染色体的特征分解。若第 $b$ 条染色体有 $n_b$ 个基因，稠密分解的时间开销为 $O(\sum_b n_b^3)$，矩阵存储量为 $O(\sum_b n_b^2)$。若采用单位变换或固定距离模型，可以省去这一分解。输出报告保留输入校验、染色体信息量和相关矩阵收缩等诊断，便于定位失配和过度集中的结果。

## 4　仿真验证

### 4.1　信号分布怎样改变检出率

第一组实验在基因水平生成数据。每次包含 16 条染色体、1,024 个基因和 3 个相关程度不同的细胞程序，预先固定其中一个为目标。两批使用不同随机种子。每批 12 个场景，每个场景生成 1,000 套设计与结局。同一次模拟中，各方法使用相同的基因、协变量和结局。下表统计目标程序在单侧 0.05 水平的拒绝率，每行 2,000 次。

| 模拟场景 | 染色体翻转 | 加入距离变换 | 旧版自适应 | 固定连续权重 | 固定二元集合 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 独立噪声 | 5.70% | 6.10% | 6.00% | 5.70% | 6.05% |
| 相邻基因自相关 | 4.15% | 4.05% | 4.65% | 5.15% | 4.25% |
| 重尾噪声 | 5.20% | 5.15% | 5.00% | 5.00% | 5.55% |
| 均值相同、方差随权重增大 | 4.60% | 4.70% | 100% | 15.10% | 20.45% |
| 分散弱效应 | 62.85% | **77.25%** | 56.90% | 69.20% | 44.95% |
| 信号限于权重最高的 2% 基因 | 54.70% | 62.50% | **95.00%** | 49.30% | 83.85% |
| 信号限于最高 10% 的二元集合 | 53.05% | 67.05% | 74.80% | 45.80% | **86.55%** |
| 信号集中在单条染色体 | 10.40% | 10.20% | **93.70%** | 73.90% | 49.15% |

在分散弱效应下，加入 100 kb 距离变换的检验比自适应检验多检出 20.35 个百分点，配对差的近似 95% 区间为 18.40 至 22.30 个百分点。两种方法分别独有 442 次和 35 次检出。将信号限制在权重最高的 2% 基因后，趋势反转，自适应检验多检出 32.5 个百分点。

仅方差变化的一行检验了两套方法对分布变化的反应。旧版依赖染色体内残差的循环可交换性，使用的正尾得分也会响应方差增加。这个设计同时改变了尾部和残差在基因组上的可交换性。因此表中 100% 是该压力场景下的拒绝率，解释时需要同时考虑两种方法的零假设。

### 4.2　重检校准与区间覆盖

每个噪声场景同时检查目标程序拒绝率和 Holm 校正后任一程序被拒绝的概率，判据为两项 Wilson 95% 区间上限均不超过 7.5%。第一批的新检验通过该标准。第二批独立噪声中，普通翻转和距离变换的目标拒绝率分别为 5.9% 和 6.7%，区间上限达到 7.54% 和 8.42%。普通翻转的 Holm 家族错误率区间上限也达到 7.65%。

保持参数和判据不变，追加 10,000 次独立噪声模拟。普通翻转的目标拒绝率为 **5.41%**（95% 区间 4.98% 至 5.87%），距离变换为 **5.38%**（4.95% 至 5.84%）。Holm 家族错误率分别为 4.85% 和 4.96%。两批原始模拟中，在有共同线性斜率或零均值效应的场景下，普通翻转的线性区间覆盖率为 94.55% 至 95.75%。

<figure class="md-figure">
  <a href="/images/celltogwas/fig2-benchmark.png"><img src="/images/celltogwas/fig2-benchmark.png" width="2480" height="3507" alt="模拟校准与配对检出率，11 个家族留出排序性能，以及 74 个性状的耗时、信息集中度与多重校正结果" loading="lazy" /></a>
  <figcaption>图 2　基因水平模拟与跨性状评估。a–c 为六个零均值场景和追加独立噪声复核，d–f 比较不同信号分布下的配对拒绝率，g–i 按家族留出排序，j–l 统计 74 个性状的计算时间、信息集中度和多重校正。排序的分母与计分方式见第 5 节。</figcaption>
</figure>

### 4.3　从实测基因型生成变异统计量

第二组实验考察从变异到基因的聚合怎样影响检验。使用 1000 Genomes 的 489 位欧洲祖源个体，在 22 条常染色体上选取互不重叠的基因区间，两端各延伸 10 kb。每条染色体最多取 120 个基因，每个基因最多取 16 个 HapMap3 常见变异。基因区间须完整落在同一个 1 Mb 分块内。块内用标准化基因型剂量计算连锁不平衡矩阵 $R$，块间设为独立。

设 $LL^\mathsf T=R$，$b_0$ 为变异效应向量，$N$ 为模拟样本量。含遗传效应的场景先固定入选区域的遗传方差 $h^2$，再生成边际 Z 统计量。

$$
b=b_0\sqrt{\frac{h^2}{b_0^\mathsf T Rb_0}},
\qquad Z=L\varepsilon+\sqrt{N}\,Rb
$$

其中 $\varepsilon$ 为独立标准正态噪声。完全零效应场景设 $b=0$，共 504 次。另设两个各 180 次的背景场景，一个从全部基因中等概率抽样，另一个把 40% 的抽样概率分配给高表达且低特异性的基因。两个场景都设置了非零遗传效应，均未指定富集谱系。

目标谱系富集设七个场景，每个 117 次，九个谱系轮流作为目标。抽样起始权重的 30% 分配给目标权重最高的一成基因，70% 在全部合格基因间平分。按此权重无放回抽取 240 个基因，稀疏场景只取 24 个。每个入选基因随机选一个变异，赋予独立标准正态效应。模拟优先抽取高权重基因，与混合检验的高权重分量相契合。表达谱相近的其他谱系也可能获得信号。

每次模拟都用 MAGMA 从变异 P 值重新计算基因统计量。随后分别运行 CellToGWAS 和 MAGMA 原生基因属性回归，共用同一份基因结果、九个谱系和五个协变量。10 个场景合计 1,683 对结果，场景间复用相同的随机编号。统计比较在场景内按模拟轮次配对，每轮的九个谱系构成一个检验家族。

### 4.4　校准、检出与首位排序的差别

最终模拟面板覆盖 2,591 个基因、35,890 个变异和 1,369 个连锁不平衡分块。完全零效应下，CellToGWAS 与 MAGMA 的单项平均拒绝率为 4.83% 和 5.16%。九个谱系中至少一项通过 Holm 校正的轮次分别为 **21/504（4.17%）和 28/504（5.56%）**，Wilson 95% 区间为 2.74% 至 6.29% 和 3.87% 至 7.91%。在这 504 对结果中，14 轮仅 CellToGWAS 拒绝，21 轮仅 MAGMA 拒绝，双侧精确 McNemar 检验 P = 0.311。

富集场景的主要结局是指定谱系通过九项 Holm 校正的比例。下表的差值按 CellToGWAS 减去 MAGMA 计算，95% 区间来自 10,000 次按模拟轮次配对重抽样。最后一列将七个场景的双侧精确 McNemar 检验再做一次 Holm 校正。

| 定向富集场景 | CellToGWAS | MAGMA | 差值及 95% 区间（百分点） | 七项校正 P |
| --- | ---: | ---: | --- | ---: |
| N = 20,000，h² = 0.005 | 2.56% | 2.56% | 0.00（−2.56 至 2.56） | 1.000 |
| N = 100,000，h² = 0.005 | 13.68% | 17.09% | −3.42（−9.40 至 2.56） | 0.775 |
| 提高 h² 至 0.025 | 75.21% | 88.89% | −13.68（−20.51 至 −7.69） | 0.000153 |
| 供者重抽样 | 70.09% | 86.32% | −16.24（−23.08 至 −10.26） | 0.0000267 |
| 相近谱系共线 | 70.09% | 86.32% | −16.24（−23.08 至 −10.26） | 0.0000267 |
| 广泛表达基因干扰 | 29.06% | 39.32% | −10.26（−17.95 至 −3.42） | 0.0355 |
| 稀疏效应，24 个基因 | 6.84% | 14.53% | −7.69（−12.82 至 −3.42） | 0.0156 |

**MAGMA 在七个场景中的五个检出率显著更高。** 例如，样本量 100,000、区域遗传方差 0.025 时，CellToGWAS 检出 88 次，MAGMA 检出 104 次，16 次差异均由 MAGMA 单独检出。将完全零效应的后 252 轮用于估计各自的最小 P 值阈值，在前 252 轮检验时，两种方法的家族错误率为 3.97% 和 4.76%。使用这组阈值后，上述富集场景仍有 76.07% 和 87.18% 的检出率。

改变竞争谱系可以把检出与排序区分开。对供者整群重抽样后，将另一谱系的权重替换成 85% 目标权重与 15% 原权重的加权和。目标权重本身保持不变。两种方法的目标检出率均保持原值，但按检验 P 值排序时，CellToGWAS 的目标首位率从 94.87% 降至 49.57%，MAGMA 从 98.29% 降至 73.50%。下一节单独评估 `rank-gene` 给出的优先级。

<figure class="md-figure">
  <a href="/images/celltogwas/fig3-genotypes.png"><img src="/images/celltogwas/fig3-genotypes.png" width="2480" height="3507" alt="实测连锁不平衡下的 1683 对基因型仿真，展示零假设校准、指定谱系检出率、首位率及配对差值" loading="lazy" /></a>
  <figcaption>图 3　基因型仿真。a–c 展示模拟面板和完全零效应的校准曲线。d–f 比较不同背景下的单项拒绝率与家族检出率。g–i 展示目标谱系的检出率和名次。j–l 给出两种方法的配对差值，负值表示 MAGMA 较高。图中 Block 表示 CellToGWAS 染色体混合检验。</figcaption>
</figure>

### 4.5　注释形式的补充对照

在同一组 2,591 个基因上，换用新随机种子另做 468 轮模拟，单独汇总。完全零效应占 252 轮，两种富集场景各 108 轮。富集场景固定 N = 100,000、h² = 0.025 和 240 个因果基因。起始抽样概率的 70% 在所有基因间平分，其余 30% 或在目标权重最高的一成基因中平分，或按目标谱系的连续权重成比例分配。每种检验分别在九个谱系内做 Holm 校正，表中为通过 0.05 阈值的轮数。

| 检验与注释形式 | 前十分位富集，目标检出 | 连续富集，目标检出 | 完全零效应，任一谱系检出 |
| --- | ---: | ---: | ---: |
| CellToGWAS 混合得分 | 81/108 | 11/108 | 9/252 |
| CellToGWAS 单独线性分量 | 74/108 | 15/108 | 7/252 |
| CellToGWAS 单独前十分位分量 | 98/108 | 2/108 | 21/252 |
| MAGMA 连续注释 | 95/108 | 17/108 | 6/252 |
| MAGMA 前十分位二元注释 | 105/108 | 10/108 | 16/252 |

检出率随注释与信号生成方式的匹配程度而变。前十分位富集时，两种方法各自的二元注释检出更多目标。连续富集时，两种方法的线性检验都占优。单独使用前十分位分量时，CellToGWAS 在完全零效应下的家族错误率为 **8.33%**（Wilson 95% 区间 5.51% 至 12.40%），高于名义 5% 水平。评价这一分量的检出率时需同时考虑校准偏差。

## 5　跨性状评估与同类工具比较

### 5.1　按生物学家族留出的排序评估

将 [scDRS 论文发布的 MAGMA 基因统计量](https://github.com/martinjzhang/scDRS_paper)、[Human Protein Atlas 单细胞表达](https://www.proteinatlas.org/about/download)及 hg19 坐标对齐，得到 12,470 个基因、74 个性状和 54 类细胞。全部 3,996 个组合都计算富集和排序。对其中 38 个有生物学参照的性状，将相关性状分为 11 个家族。每轮完整留出一个家族，只在其他家族上学习参数。

首位命中率反映排在最前面的细胞是否属于参照组。发生并列时，按并列细胞中属于参照组的比例计分。成对胜率反映随机抽取一个参照细胞和一个其他细胞，前者排在后者之前的概率，并列计半分。先在每个家族内汇总，再给家族相同权重。

| 排序依据 | 首位命中率 | 成对胜率 | 参照细胞平均名次 |
| --- | ---: | ---: | ---: |
| 20 特征等权（补充分析） | **78.70%** | **99.00%** | **1.83** |
| 学习排序 | 77.79% | 98.93% | 1.86 |
| 协变量调整后的偏相关 | 72.25% | 98.74% | 1.97 |
| 自适应检验 P 值 | 60.48% | 98.10% | 2.30 |
| 染色体翻转 P 值 | 60.04% | 97.26% | 2.75 |
| Spearman 秩相关 | 56.10% | 96.52% | 3.14 |
| 距离变换后翻转 P 值 | 53.12% | 97.44% | 2.66 |

学习排序相对偏相关的首位命中率高 5.54 个百分点。对家族重抽样 10,000 次得到的差值 95% 区间为 −2.94 至 14.72 个百分点。逐家族比较时，学习排序在 3 个家族中占优，7 个持平，1 个落后。枚举家族配对差的全部 2,048 种符号组合，双侧 P 值为 0.375。

我们在看到首轮结果后增加等权对照，考察表现来自多种特征本身，还是来自学习得到的系数。按性状直接计数，等权组合命中 31/38，学习排序命中 30/38，偏相关命中 29/38。**学习与等权组合的首位命中差别只出现在炎症性肠病。** 等权组合选择了预设参照中的 T 细胞，监督模型选择先天淋巴细胞。这个例子说明，命中率对参照标签的覆盖也很敏感。其余 36 个性状只输出预测，不纳入命中率分母。

为检查实现误差，另用 QR 分解和 L-BFGS-B 独立重建特征与配对逻辑模型。参数最大绝对差为 2.53 × 10⁻⁸，38 个性状与 54 类细胞的 2,052 个名次全部一致。将共享部分参照细胞的三个免疫相关家族同时留出，首位命中率仍为 77.79%。

在同一面板上，普通染色体翻转的 3,996 项检验中，有 218 项通过全局 BY 0.05，62 项通过 Holm 0.05。旧版采用 9,999 次抽样时，单项 P 值最小为 0.0001，相应的最小 Holm 值为 0.3996。这解释了精确尾部计数在大规模联合检验中的实际用途。

### 5.2　相同输入下的方法一致性

另取 8 份 GWAS 和 32 个细胞程序，其中 25 个为二元集合，7 个为连续权重。每个性状在同样的 6,472 个基因上实跑 MAGMA 基因属性分析和 CellToGWAS。按每个性状内的细胞程序排序计算 Spearman 相关，与 MAGMA 的相关中位数从普通染色体翻转的 0.775，增加到距离变换的 0.835 和基因相关矩阵变换的 0.883。最后一项与 MAGMA 共享上游相关估计，反映两种计算对相同输入的响应程度。

[seismicGWAS](https://doi.org/10.1038/s41467-025-63753-z) 对照使用上游 1.0.0 R 包。4,000 个输入细胞中保留 3,331 个，覆盖 50 类细胞。在类风湿关节炎和 2 型糖尿病中分别匹配 11,162 和 10,746 个基因。共用细胞特异度与基因统计量时，普通染色体翻转与官方线性模式的排序相关分别为 0.963 和 0.944。

### 5.3　同一组候选谱系的跨方法比较

不同工具把表达信息接入 GWAS 的位置不同。CellToGWAS 与 MAGMA 在基因层估计表达特异性和关联强度的关系。S-LDSC 与 CELLECT-LDSC 在变异层检验功能注释与遗传力的关系。RolyPoly 以变异效应平方为响应，联合估计多列基因注释的贡献。EPIC 先由变异统计量与连锁不平衡矩阵构造基因卡方，再用广义最小二乘估计谱系相关性。scDRS 直接为每个细胞计算疾病基因集分数。

下文应用实例的九个谱系和六份 GWAS 为这些方法提供了相同的候选集合。每个方法在同一性状内独立排序。scDRS 将细胞得分先汇总到供者内的各个谱系，再对供者等权平均，按均分从高到低排序。其余六个方法按各自的单侧 P 值升序排列。七种方法合计 378 个组合。表中展示正常上皮在九类候选细胞中的名次，最后一列给出各方法与 CellToGWAS 全部九类细胞排序的 Spearman 相关中位数。

| 方法 | 总体 | 三阴性 | Luminal A | Luminal B | Luminal B HER2 阴性 | HER2 富集 | 与 CellToGWAS 的排序相关 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| CellToGWAS | 1 | 1 | 1 | 1 | 2 | 3 | 1.000 |
| MAGMA | 1 | 1 | 1 | 2 | 3 | 2 | 0.950 |
| S-LDSC | 1 | 2 | 1 | 1 | 1 | 2 | 0.767 |
| CELLECT-LDSC | 1 | 1 | 1 | 1 | 1 | 1 | 0.800 |
| scDRS | 1 | 1 | 1 | 1 | 6 | 4 | 0.483 |
| RolyPoly | 2 | 7 | 3 | 4 | 6 | 7 | 0.517 |
| EPIC | 1 | 1 | 2 | 1 | 4 | 2 | 0.667 |

总体乳腺癌中有六种方法将正常上皮排在第一，RolyPoly 把 B 细胞排在第一。其余性状中，正常上皮的排名差异在三阴性和 HER2 相关亚型中更明显。按每种方法各自的 54 项检验作 Holm 校正，CellToGWAS、S-LDSC 和 CELLECT-LDSC 均保留总体乳腺癌和 Luminal A 的正常上皮信号。MAGMA、RolyPoly 和 EPIC 的最小校正 P 值分别为 0.0730、0.5992 和 0.2962。

<figure class="md-figure">
  <a href="/images/celltogwas/fig4-methods.png"><img src="/images/celltogwas/fig4-methods.png" width="2480" height="3507" alt="七种方法在同一候选谱系中的名次、与 CellToGWAS 的秩相关、细胞得分、变异回归区间和两种 LDSC 基线" loading="lazy" /></a>
  <figcaption>图 4　同一候选集合的七种实测结果。a、b 每行是一个方法，深色代表更靠前的名次。d 按表型分别计算排序相关。e–h 的效应量和区间使用各自的量纲，宜在同一面板内比较。</figcaption>
</figure>

<details>
<summary>展开方法特有的输入范围和重抽样精度</summary>

[CELLECT-LDSC](https://github.com/perslab/CELLECT) 使用连续注释，另一组 S-LDSC 使用权重前十分位的二元注释。53 列 baseline 模型下，连续注释对总体乳腺癌和 Luminal A 的 Holm 校正 P 值分别为 0.00575 和 0.000297，二元注释分别为 0.0247 和 0.00332。换成 97 列 baselineLD 后，两种注释各自的六个首位谱系都保持不变。

RolyPoly 和 EPIC 在六份 GWAS 中对齐 1,053,749 个非回文常见变异。RolyPoly 用转录起点上下游各 5 kb 的 38,499 个变异，联合拟合 10,065 个基因的九列特异性权重，采用原包的 200 次分段重抽样。EPIC 先在参考面板上剪枝，在基因两端各延伸 10 kb 的窗口中保留 2 至 200 个 SNP 的基因，最终纳入 9,591 个基因和 116,549 个变异。常见变异 POET 以 10 个基因为滑动窗口，结合供者等权的谱系表达计算关联。部分局部矩阵存在秩亏或非正定警告，原生回归按特征值阈值舍去 103 个方向。

[scDRS](https://doi.org/10.1038/s41588-022-01167-z) 1.0.2 在 10,921 个基因背景内选每个性状 Z 值最高的 1,000 个基因。谱系经验尾概率由 1,000 组匹配对照经过相同的供者汇总后另行计算。即使所有对照都排在观测值之后，最小尾概率仍为 1/1,001，做 54 项 Holm 校正后的下限约为 0.054。这个下限来自抽样精度，和原生单细胞检验属于不同层次。

</details>

## 6　应用实例：乳腺癌多组学分析

以乳腺癌为例，一次完整的分析要依次确定表达权重、匹配遗传数据、检验细胞程序，再更换表达图谱和空间参照复核信号。这里将相同的计算流程用于 BCAC 总体乳腺癌及五个亚型。

### 6.1　建立单细胞参考并匹配 GWAS

[Wu 等人的单细胞图谱](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE176078)包含 26 位供者的 100,064 个细胞，[ARTEMIS 公开矩阵](https://cellxgene.cziscience.com/collections/0a117356-ecaa-4b82-a454-c15a4c9ec507)包含 101 位三阴性乳腺癌患者治疗前的 427,823 个细胞。每位供者在一个谱系中至少贡献 20 个细胞，每个谱系至少有 5 位合格供者。基因须在至少一个谱系中同时达到平均表达 0.1 CP10k 和 20% 供者检出率，权重也以 20% 作为检出门槛。

两个队列共有八类谱系。以一个队列作训练参考，每类选 40 个特异性标记，用另一个队列中每位供者的谱系聚合表达谱作查询，按 Spearman 相关最高者分配标签。Wu 到 ARTEMIS 的 528 份聚合表达谱中有 510 份标签一致，反向为 159/177。按供者等权的正确率为 96.5% 和 90.3%。Wu 还提供单独的正常上皮标签，其中 10 位供者达到分析门槛。

<details>
<summary>查看两个单细胞图谱的细胞组成、特异性权重和双向标签核对</summary>
<figure class="md-figure">
  <a href="/images/celltogwas/fig1-scrna.png"><img src="/images/celltogwas/fig1-scrna.png" width="2480" height="3507" alt="Wu 和 ARTEMIS 单细胞图谱的供者覆盖率、标记基因与双向标签核对" loading="lazy" /></a>
  <figcaption>按供者整群重抽样 5,000 次，两个方向的 95% 区间分别为 94.9% 至 97.9% 和 85.9% 至 94.5%。Wu 到 ARTEMIS 的 18 份错配均来自浆细胞被归入 B 细胞，反向核对只有 9/20 份恶性上皮表达谱归类正确。</figcaption>
</figure>
</details>

遗传数据包括[总体乳腺癌](https://www.ebi.ac.uk/gwas/studies/GCST010098)、[三阴性](https://www.ebi.ac.uk/gwas/studies/GCST90454344)、[Luminal A](https://www.ebi.ac.uk/gwas/studies/GCST90454345)、[Luminal B](https://www.ebi.ac.uk/gwas/studies/GCST90454346)、[HER2 阴性 Luminal B](https://www.ebi.ac.uk/gwas/studies/GCST90454347)和 [HER2 富集型](https://www.ebi.ac.uk/gwas/studies/GCST90454348)。保留效应等位基因频率 1% 至 99%、INFO 至少 0.9 且 P 值有效的变异，按唯一 rsID、染色体和两条链上的等位基因对核对。总体汇总统计从 9,892,909 条记录保留 6,635,294 个变异。用 1000 Genomes 的 489 位欧洲祖源个体估计连锁不平衡，按 NCBI37.3 基因两端各延伸 10 kb，重新运行 MAGMA 1.10。

### 6.2　定位富集谱系并更换表达参考

六份 GWAS 共有 17,996 个可比较的基因。与 Wu 表达权重匹配后，10,921 个基因进入相关矩阵模型。协变量为基因长度、SNP 数和模型参数个数各自的 log1p 变换，以及跨谱系平均表达的 log1p 及其平方项。九个谱系与六个表型共 54 项。总体乳腺癌和 Luminal A 的正常上皮信号通过 Holm 校正，两项的 BY 校正值均为 0.1116。

| 表达参考和目标表型 | 线性斜率及边际 95% 区间 | 混合得分单侧 P | Holm 校正 P |
| --- | ---: | ---: | ---: |
| Wu 总体乳腺癌 | 0.151（0.065 至 0.257） | 0.000904 | 0.0479 |
| Wu Luminal A | 0.122（0.055 至 0.209） | 0.000612 | 0.0330 |
| Kumar 总体乳腺癌 | 0.254（0.125 至 0.395） | 0.000392 | 0.000784 |
| Kumar Luminal A | 0.195（0.092 至 0.324） | 0.000414 | 0.000784 |

[Kumar 等人的正常乳腺图谱](https://doi.org/10.1038/s41586-023-06252-9)提供另一个表达参考。[公开单核数据](https://cellxgene.cziscience.com/collections/4195ab4c-20bd-4cd3-8b3d-65601277e731)包含 20 位供者、24 份样本和 117,346 个细胞核。将基底、激素反应型腔面和分泌型腔面细胞合并为上皮一类，共 59,224 个核。所有供者均达到上皮分组门槛。以另外八个谱系为背景重新计算权重，匹配 11,270 个基因。

表中后两行只对 Wu 筛出的两个候选做校正，BY 校正值均为 0.000621。两套图谱复用了同一份 GWAS，结果说明更换表达参考后上皮富集方向一致。正常组织的供者中有 7 位报告乳腺癌。仅保留 13 位未报告疾病的供者，89,927 个细胞核与 11,232 个基因进入敏感性分析。两项斜率分别为 0.222 和 0.202。

<details>
<summary>查看六份 GWAS 的全景比较、染色体贡献和正常上皮复核结果</summary>
<figure class="md-figure">
  <a href="/images/celltogwas/fig2-gwas.png"><img src="/images/celltogwas/fig2-gwas.png" width="2480" height="3507" alt="六份 GWAS 的基因统计量、九类细胞富集、MAGMA 对照以及逐供者和染色体影响分析" loading="lazy" /></a>
  <figcaption>c 中的点按线性斜率着色，大小表示单侧 P 值的证据强弱，深色描边标出通过 Holm 校正的项目。将变异范围缩小到 HapMap3 加全基因组显著位点后，总体和 Luminal A 的 Holm 校正 P 值升至 0.213 和 0.759。</figcaption>
</figure>
<figure class="md-figure">
  <a href="/images/celltogwas/fig5-robustness.png"><img src="/images/celltogwas/fig5-robustness.png" width="2480" height="3507" alt="Kumar 正常乳腺图谱的细胞组成、两项关联复核及 Wu 条件模型和逐染色体删除结果" loading="lazy" /></a>
  <figcaption>9,172 个共同基因的正常上皮权重秩相关为 0.650。Wu 模型额外控制其他八类细胞的权重后，总体和 Luminal A 的单侧 P 值为 0.004455 和 0.000795，按两种条件模型与六个表型共 12 项事后检验做 Holm 校正后为 0.04455 和 0.00954。h 中叉号表示未进入该图谱的匹配背景。</figcaption>
</figure>
</details>

### 6.3　检验组织内的空间分布

空间分析关注一个不同的量。遗传关联较强的基因在切片上的表达，是否与特定谱系的标记表达同步升高？[10x Block A 第一张](https://www.10xgenomics.com/datasets/human-breast-cancer-block-a-section-1-1-standard-1-0-0)和[第二张](https://www.10xgenomics.com/datasets/human-breast-cancer-block-a-section-2-1-standard-1-0-0)切片来自同一块乳腺癌组织。[GSE190811](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE190811) 中 GSM5732358 和 GSM5732360 来自两位供者的淋巴结转移灶。四张切片共 16,792 个组织采样点，合计三份组织来源。

先剔除 Wu 九个谱系各 40 个标记，从总体乳腺癌 GWAS 中依基因 Z 值选取 150 个基因，要求同一染色体上的起点至少相距 1 Mb。保留这一间距和染色体分布，按表达、检出率、基因长度、SNP 数和模型参数个数近邻匹配 1,999 组对照。逐片校正测序深度、检出基因数及各自的平方项，再计算残差相关。用 Fisher z 变换先合并同一组织的两张切片，再给三份组织等权。

正常上皮标记与这 150 个基因的合并相关为 **0.0113**，匹配对照为 **−0.0057**，双侧经验 P 值为 0.478。九个谱系均未通过匹配基因集检验。遗传富集比较基因之间的关联强度，空间分析比较组织位置之间的表达差异。这组结果提示，上皮特异性基因携带的遗传关联在当前切片中没有形成明显的局部共表达。

<details>
<summary>查看四张 Visium 切片的表达地图、匹配对照分布和特征平衡</summary>
<figure class="md-figure">
  <a href="/images/celltogwas/fig3-visium.png"><img src="/images/celltogwas/fig3-visium.png" width="2480" height="3507" alt="四张切片的 GWAS 基因和上皮标记表达，以及空间相关、匹配基因集与协变量平衡" loading="lazy" /></a>
  <figcaption>每列对应一张切片，颜色表示校正后的相对表达。e 中灰线给出匹配基因集的中间 95% 范围，红点为观测值。h 中模型参数个数仍相差约 0.13 个标准差，是五个匹配变量中偏差最大的一项。</figcaption>
</figure>
</details>

## 7　讨论

染色体翻转适合检验多条染色体反复出现的正向趋势。若根据先验生物学判断，信号可能局限在很少的基因或某个已知区域，固定集合分析或自适应检验往往更有针对性。分析前应确定主要模型和检验家族。事后从多套模型中取最小 P 值会额外引入选择偏差。

在应用层面，可以先读逐染色体贡献，再看综合 P 值。若有效染色体数很低，检查信息是否集中在一段连锁不平衡区域。若两个谱系的表达权重高度相关，可把另一个谱系的权重加入协变量，观察条件效应及其不确定性。若更换表达参考后斜率大幅变化，优先复查供者覆盖、谱系定义和测量背景。

精确计数解决的是给定符号翻转假设后的尾部概率计算。基因统计量明显偏斜、群体结构残留、跨染色体依赖和条件均值模型误设都可能影响校准。固定距离变换采用简化相关模型。MAGMA 相关矩阵依赖上游基因边界、变异质量和参考祖源。模拟中复用参考面板生成和分析统计量，向不同参考人群推广时还需单独评估。

排序模型在已有基线汇总结果后设计。家族留出降低相近性状同时进入训练和评估的机会，仍存在共享样本、相关表型及参照细胞标签不完整的问题。家族重抽样固定了每折的预测，区间没有计入重新训练的波动。部署模型使用全部 38 个有参照性状重新拟合，评估新模型时应另留测试数据。

多组学实例还说明了三类证据的分工。基因关联回答遗传信号偏向哪些表达程序，单细胞参考决定这些程序代表哪些细胞，空间数据描述程序在组织中的分布。确定起作用的变异、细胞亚群及调控方向，还需要独立的遗传数据、分子性状和功能验证。

## 8　复现与结果核查

从 [1.2.0a1 研究版](https://github.com/ForrestGump618/celltogwas/releases/tag/v1.2.0a1) 下载源码、安装包与排序模型。可先用 `python -m celltogwas --help` 核对命令是否存在。[公开仓库](https://github.com/ForrestGump618/celltogwas)的不同版本提供的接口可能有差异。2023 年的原始注释接口保留在文末。

### 8.1　运行富集检验和排序

准备一张按制表符分隔的 `genes.tsv`，列名依次为 `gene`、`chrom`、`pos`、`z`、`epithelial`、`stromal`、`log_length`、`log_nsnp`。这个最小示例包含两列细胞权重和两个协变量。`breast.genes.raw` 应来自同一份 MAGMA 1.10 基因分析。模型文件 `ranker.json` 由下节的排序评估命令生成。

```bash
python -m celltogwas block-gene \
  --genes genes.tsv --cell-types epithelial stromal \
  --covariates log_length log_nsnp \
  --magma-raw breast.genes.raw \
  --exact-p --permutations 19999 --seed 1729 \
  --output results.tsv --report run.json \
  --blocks-output chromosomes.tsv --components-output kernels.tsv

python -m celltogwas rank-gene \
  --model ranker.json --genes genes.tsv \
  --cell-types epithelial stromal \
  --covariates log_length log_nsnp \
  --output priorities.tsv --contributions-output terms.tsv

python -m celltogwas rank-gene \
  --equal-weights --genes genes.tsv \
  --cell-types epithelial stromal \
  --covariates log_length log_nsnp \
  --output equal.tsv --contributions-output equal_terms.tsv
```

先在 `run.json` 中核对基因数量、染色体数量与相关矩阵诊断，再读 `results.tsv` 的 `p_block`、`linear_beta` 和区间。`chromosomes.tsv` 记录影响来源，`kernels.tsv` 展示分量得分。比较 `priorities.tsv` 与 `equal.tsv`，可判断两种排序是否给出同一个首选。若有分歧，逐列对照 `terms.tsv` 和 `equal_terms.tsv`。没有原始相关矩阵时，去掉 `--magma-raw breast.genes.raw` 即可使用单位工作变换。

### 8.2　运行公开验证面板

从研究版源码根目录运行。两批基因模拟使用不同种子并保存在独立目录。公开面板的下载步骤会读取论文发布数据和表达图谱。

```bash
export OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1
python -m validation.benchmark_block --output runs/sim1 --workers 4
python -m validation.benchmark_block --output runs/sim2 \
  --seed 5910043 --workers 4
python -m validation.audit_iid --output runs/iid --workers 4
python -m validation.public_panel --root panel --download
python -m validation.compare_block --panel public \
  --root panel --output runs/exact
python -m validation.evaluate_ranking \
  --root panel --tests runs/exact --output runs/ranking
```

跨性状模型位于 `runs/ranking/ranker.json`。细胞排序的性能以各家族留出预测为准。

### 8.3　从参考基因型复现仿真

基因型仿真另需 MAGMA 1.10、PLINK 格式的基因型参考、同一坐标版本的基因位置和常见变异清单。供者汇总目录 `profiles` 中的 `weights.tsv.gz` 以基因符号为行、谱系为列。`donor_profiles.npz` 包含基因与谱系名称、供者和谱系组成的合格标记矩阵，以及按供者、谱系、基因排列的 CP10k 表达量。

```bash
python -m validation.benchmark_genotypes \
  --magma ./bin/magma --bfile ref/EUR489 \
  --gene-loc ref/NCBI37.3.gene.loc --hm3 ref/w_hm3.snplist \
  --profiles profiles --output runs/trial \
  --workers 2 --scenarios null low_N --limit 2
```

这条命令在 Linux 上先运行两种场景，每种两次。正式计算时删去 `--scenarios null low_N --limit 2` 并指定新目录，即可运行 1,683 对模拟。固定数值计算库及线程设置，便于复核特征分解与抽样结果。工作目录保留参考基因型，分享结果时只需导出模拟汇总表。

## 参考文献与软件

1. de Leeuw 等，[MAGMA 基因及基因集分析](https://doi.org/10.1371/journal.pcbi.1004219)，*PLOS Computational Biology*，2015。
2. Hemerik、Goeman 与 Finos，[基于得分贡献符号翻转的稳健检验](https://doi.org/10.1111/rssb.12369)，*Journal of the Royal Statistical Society Series B*，2020。本文的染色体分块及五分量组合另行定义。
3. [RolyPoly](https://pmc.ncbi.nlm.nih.gov/articles/PMC5673624/)、[EPIC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9242467/)、[CELLECT](https://github.com/perslab/CELLECT)、[scDRS](https://doi.org/10.1038/s41588-022-01167-z) 和 [seismic](https://doi.org/10.1038/s41467-025-63753-z) 的方法与实现。
4. Zhang 等，[乳腺癌总体及亚型的全基因组关联研究](https://doi.org/10.1038/s41588-020-0609-2)，*Nature Genetics*，2020。
5. Wu 等，[乳腺癌单细胞及空间图谱](https://doi.org/10.1038/s41588-021-00911-1)，*Nature Genetics*，2021。
6. Kumar 等，[成人正常乳腺单细胞与空间图谱](https://doi.org/10.1038/s41586-023-06252-9)，*Nature*，2023。
7. [ARTEMIS 三阴性乳腺癌研究](https://doi.org/10.1038/s41586-026-10469-9)，*Nature*，2026。原论文报告 427,857 个细胞，本文按公开矩阵的 427,823 行复算。

## 旧版接口备查

<details>
<summary>展开 2023 年的注释函数及输入格式说明</summary>

如果某个变异没有匹配到基因，先拿一条已知坐标走完流程。核对参考基因组版本、染色体前缀和区间端点，再调整基因窗口，否则扩大窗口反而可能掩盖坐标问题。

**celltogwas**

This code is a toolkit for genomic analysis. It includes several functions and helper functions to extract gene information from a genomic annotation file, merge gene intervals, generate genomic ranges based on cell types and window size, and annotate GWAS (Genome-Wide Association Study) data.

**Explanation of each function**

**extract_gene_info(gtf_file)**: Extracts gene information from a genomic annotation file. It opens a gzip-compressed file, reads it line by line, and extracts gene name, chromosome, start position, and end position from each line. The extracted data is then stored in a Pandas DataFrame and returned.

**merge_intervals(intervals)**: Merges overlapping intervals. This function takes a list of intervals as input and merges overlapping intervals into larger intervals. It first sorts the intervals based on their start positions, then iterates through the intervals. If the current interval does not overlap with the merged interval, it adds the current interval to the merged list. Otherwise, it updates the end position of the merged interval. Finally, it returns the merged interval list.

**celltype_genome_range(cell_gene_dict, gene_info, windowsize)**: Generates genomic ranges based on cell types and window size. This function takes a dictionary mapping cell types to gene lists, a DataFrame of gene information, and a window size as input. It retrieves the gene list corresponding to each cell type from the dictionary and performs an inner join with the gene information to obtain the chromosome, start position, and end position of the corresponding genes. It then adjusts the start and end positions based on the window size and converts the data into a specific format of a list. Finally, it stores the genomic ranges for each cell type in a dictionary and returns it.

**check_value_in_intervals(intervals, value)**: Checks if a value is within the intervals. This function takes a list of intervals and a value as input. It uses binary search to determine if the value falls within the intervals. It first extracts the left boundaries of the intervals, then performs a binary search to find the position of the value in the left boundary list. If the position is less than the length of the interval list, it retrieves the corresponding interval and checks if the value falls within that interval. If the value is within the interval, it returns True; otherwise, it returns False.

**gwas_annotaion(gwas, celltype_range)**: Annotates GWAS data based on genomic ranges. This function takes a DataFrame of GWAS data and a dictionary of genomic ranges as input. It first retrieves the list of chromosomes from the GWAS data. Then, it iterates through the genomic ranges for each cell type. For each chromosome, it retrieves the subset of GWAS data corresponding to that chromosome and the annotation ranges from the genomic ranges. It then iterates through each data item in the subset and uses the check_value_in_intervals function to check if the position of the data item falls within the annotation ranges. If it does, the data item is marked as annotated. Finally, it stores the annotation results for all cell types in a dictionary and returns it.

**File format**

**gtf_file**: Include CHR, START, END, Other info(GENE Symbol);

**cell_gene_dict**: A dictionary:(1) key:celltype’s name;(2)value:a list of genes;

**gene_info**: Output file from **extract_gene_info(gtf_file)**: Include: GENE, CHR, START, END;

**gwas**: First teo columns: chr, pos;

**celltype_range**: A dictionary:(1) key:celltype’s name;(2)value:a list of genome position:[chr, start, end];

**output_file**: A dictionary:(1) key:celltype’s name;(2)value:[chr, pos ,…… , annotation] (annotation: 1 for anntation and 0 for null).

</details>
