---
title: "Eve：科研工作台与使用方法"
description: "Eve 的能力、工作框架和实际使用方法。"
date: 2026-10-27
tags: [科研, Agent, 生物信息学]
categories: [工具]
draft: false
updated: 2026-11-17
---

Eve 是一个 Windows 桌面程序。它把一项科研任务从问题做到可核验的结果：查文献、读论文、跑分析、写报告、改图。模型接你自己配置的供应商，文件和数据留在本机目录或 SSH 主机上，每次工具调用都留记录。

<dl class="eve-spec" data-eve-spec>
  <div class="eve-spec__row">
    <dt>版本</dt>
    <dd>1.0.0</dd>
  </div>
  <div class="eve-spec__row">
    <dt>发布</dt>
    <dd>2026-10-30</dd>
  </div>
  <div class="eve-spec__row">
    <dt>平台</dt>
    <dd>Windows x64</dd>
  </div>
  <div class="eve-spec__row">
    <dt>安装包</dt>
    <dd>136.4 MB</dd>
  </div>
  <div class="eve-spec__row">
    <dt>许可</dt>
    <dd>MIT / Apache-2.0</dd>
  </div>
  <div class="eve-spec__row eve-spec__row--link">
    <dt>下载</dt>
    <dd><a href="https://github.com/ForrestGump618/Eve/releases/tag/eve-v1.0.0-20261030-r2">GitHub Release</a></dd>
  </div>
</dl>

> 安装包没有签名，SmartScreen 会拦一次。下载后先用 Release 里的 SHA-256 核对，再运行。

## 安装

安装向导跟着系统观感走：中性灰底、圆角、单一蓝色主操作。范围分「仅为我」和「所有用户」，目录可改，进度跟着实际步骤走。下面几张图取自 1.0.0 验收记录。

<figure class="md-figure">
  <img
    src="https://raw.githubusercontent.com/ForrestGump618/Eve/eve-v1.0.0-20261030-r2/docs/verification/eve-1.0.0-release/installer-welcome.png"
    alt="Eve 1.0.0 Windows 安装欢迎页"
    loading="lazy"
  />
  <figcaption>图 01　欢迎页：选择安装范围与目录 · 来源：Eve 1.0.0 验收截图</figcaption>
</figure>

<figure class="md-figure">
  <img
    src="https://raw.githubusercontent.com/ForrestGump618/Eve/eve-v1.0.0-20261030-r2/docs/verification/eve-1.0.0-release/installer-finish.png"
    alt="Eve 1.0.0 Windows 安装完成页"
    loading="lazy"
  />
  <figcaption>图 02　完成页：列出安装位置与启动选项。</figcaption>
</figure>

卸载与安装共用一套界面，中途可以取消，进行时显示实际耗时。程序文件被移除，项目、技能、记忆和设置留下来。

<figure class="md-figure">
  <img
    src="https://raw.githubusercontent.com/ForrestGump618/Eve/eve-v1.0.0-20261030-r2/docs/verification/eve-1.0.0-release/uninstaller-welcome.png"
    alt="Eve 1.0.0 卸载界面"
    loading="lazy"
  />
  <figcaption>图 03　卸载页：先确认要保留的内容。</figcaption>
</figure>

这一版顺带修了 PDF 解析依赖、后台启动恢复和静默安装路径。安装包 143,071,342 bytes。

<p class="eve-checksum"><span>SHA-256</span><code>b4c30a63bef9fb13758fae9e19081fb2cce3538b322a20cb68085fa25595fd07</code></p>

## 能做什么

十个入口，按界面从上往下排。

<nav class="eve-index" data-eve-index aria-label="能力索引">
  <a class="eve-index__item" href="#研究总览">
    <span class="eve-index__no">01</span>
    <span class="eve-index__text">
      <span class="eve-index__title">研究总览</span>
      <span class="eve-index__desc">进度、Token 与趋势，一页看完</span>
    </span>
  </a>
  <a class="eve-index__item" href="#文献雷达">
    <span class="eve-index__no">02</span>
    <span class="eve-index__text">
      <span class="eve-index__title">文献雷达</span>
      <span class="eve-index__desc">每日候选、PDF 投喂、评分与反思</span>
    </span>
  </a>
  <a class="eve-index__item" href="#一句话立项">
    <span class="eve-index__no">03</span>
    <span class="eve-index__text">
      <span class="eve-index__title">一句话立项</span>
      <span class="eve-index__desc">从研究目标建一个持久项目</span>
    </span>
  </a>
  <a class="eve-index__item" href="#科学工作台">
    <span class="eve-index__no">04</span>
    <span class="eve-index__text">
      <span class="eve-index__title">科学工作台</span>
      <span class="eve-index__desc">十类研究流程共用一套执行框架</span>
    </span>
  </a>
  <a class="eve-index__item" href="#交互图解">
    <span class="eve-index__no">05</span>
    <span class="eve-index__text">
      <span class="eve-index__title">交互图解</span>
      <span class="eve-index__desc">把流程和结构做成可打开的页面</span>
    </span>
  </a>
  <a class="eve-index__item" href="#深度调研">
    <span class="eve-index__no">06</span>
    <span class="eve-index__text">
      <span class="eve-index__title">深度调研</span>
      <span class="eve-index__desc">读懂论文，复现一个最小结果</span>
    </span>
  </a>
  <a class="eve-index__item" href="#实验设计">
    <span class="eve-index__no">07</span>
    <span class="eve-index__text">
      <span class="eve-index__title">实验设计</span>
      <span class="eve-index__desc">引物、载体、对照与验证清单</span>
    </span>
  </a>
  <a class="eve-index__item" href="#多组学数据">
    <span class="eve-index__no">08</span>
    <span class="eve-index__text">
      <span class="eve-index__title">多组学数据</span>
      <span class="eve-index__desc">RNA、ATAC、蛋白、空间与临床</span>
    </span>
  </a>
  <a class="eve-index__item" href="#工作区与协作">
    <span class="eve-index__no">09</span>
    <span class="eve-index__text">
      <span class="eve-index__title">工作区与协作</span>
      <span class="eve-index__desc">本地目录、SSH、终端、子智能体</span>
    </span>
  </a>
  <a class="eve-index__item" href="#记忆与经验">
    <span class="eve-index__no">10</span>
    <span class="eve-index__text">
      <span class="eve-index__title">记忆与经验</span>
      <span class="eve-index__desc">从会话里提取待审候选</span>
    </span>
  </a>
</nav>

### 研究总览

启动后落在研究总览。当天课题、运行质量、Token 与耗时趋势、最近会话、最近运行、后续计划和待确认经验都排在一页上，原始 JSON 收在下面。

趋势图能切 7 天或 30 天，指标有 Token、请求数、平均耗时和估算成本。鼠标悬停或键盘聚焦可以读当天数值。课题卡给出阶段完成比例、当前阶段、阻塞项和下一步，点进去就是对应的项目。

<details>
<summary>这些数字从哪来</summary>

页面只读现有的运行、会话、项目与模型用量聚合，打开首页不会顺手启动任务。没有记录的日期显示为零；没配模型价格时成本保持「未配置」，不编一个估算值出来。

</details>

### 文献雷达

文献页从 Europe PMC、OpenAlex、bioRxiv 和 arXiv 收候选，按时效、期刊、主题相关、跨学科方法，以及「是否踩在更早的先验工作上」排序。论文、综述、方法文章和观点文章分栏标记。

<figure class="md-figure">
  <img
    src="https://raw.githubusercontent.com/ForrestGump618/Eve/eve-v1.0.0-20261030-r2/docs/verification/eve-1.0.0-release/literature-desktop.png"
    alt="Eve 文献雷达：今日指标、检索条件、文献卡片与审阅入口"
    loading="lazy"
  />
  <figcaption>图 04　文献雷达：检索条件、当日候选与审阅入口。</figcaption>
</figure>

可以直接投喂 PDF，审核反思和技能候选，评论每日动态，也可以把一段有价值的思考转进对话。新方法先落成一个停用的技能节点，只有你启用、并在真实任务里跑通，执行反馈才会加强它在技能图里的连接。

<details>
<summary>评分与技能的边界</summary>

接地新颖性要检索到发表时间更早的先验工作才算，找不到、或只有年份月份时保持未评分。跨学科检索用拓扑数据分析、网络科学、因果推断、信息论、动力系统这类桥接概念，不去泛泛订阅数学和物理分类。

辅助模型可以按 `literature.embedding`、`literature.extraction`、`literature.classification`、`reflection.reasoning`、`skill.extraction` 分别配置；不配就沿用角色模型或主模型。

</details>

### 一句话立项

在对话里说出研究目标，Eve 建一个持久项目，按证据依赖往下推：资源侦察、证据矩阵、可证伪假设、预注册、分析、实验设计和图表。一个项目一个工作区，数据、代码、实验设计、图表、报告、溯源各占各的位置。

```text
我想研究肿瘤微环境中的细胞通讯如何影响免疫治疗响应。
请先盘点可用公共数据与文献证据，再提出可以证伪的假设和实施计划。
```

阶段要等真实产物落盘才登记，结题由你复核，模型不能代签。中途遇到失败、阻塞、审批或人工复核就停在原地，不会绕过去接着跑。

### 科学工作台

科学工作台按研究流程办事：文献、遗传变异、靶点药物、结构序列、分子设计、测序、单细胞、蛋白代谢组、仪器数据和实验设计，共用同一套执行框架，结果回到原对话里继续追问或修改。

<figure class="md-figure">
  <img
    src="https://raw.githubusercontent.com/ForrestGump618/Eve/eve-v1.0.0-20261030-r2/docs/screenshots/science-workbench.png"
    alt="Eve 科学工作台"
    loading="lazy"
  />
  <figcaption>图 05　科学工作台：选流程、填约束、启动任务。</figcaption>
</figure>

安装包自带 390 项技能，覆盖科研、数据处理、湿实验和通用桌面操作，其中 175 项来自 K-Dense-AI/scientific-agent-skills；自己装的扩展包在本机合并检索。数量说的是收录范围，跑不跑得动还看当前主机的依赖、数据和服务权限。

<details>
<summary>先检查数据，再开始分析</summary>

1. 选本地目录或 SSH 工作区，点「检查执行环境」，看这台主机的 Python 包和计算程序。
2. 在「数据检查与预览」里填工作区内的文件路径：FASTA 看序列，FASTQ 看基础质量，原始计数矩阵看样本文库大小，PDB 看首个模型坐标。
3. 选研究流程，填问题、样本信息、参考版本和限制条件，点「启动任务」。
4. 在任务里批准需要的操作，看结果、来源和产物。补充要求会沿用现有任务与工作区。

预览不上传文件、不装依赖。FASTQ 按 Phred+33 解释，代替不了接头、污染和重复检测；计数矩阵检查不等于差异分析；PDB 坐标预览不推断化学键或结构质量。

专业计算跑在执行主机的依赖上。缺 API 凭据、GPU、模型权重或集群环境时，任务会把这个缺口留着，不拿环境准备冒充分析完成。

</details>

科学技能预装 40 项，含 65 个可执行脚本，按问题选用。

| 研究方向         | 可用资源                                         |
| ---------------- | ------------------------------------------------ |
| 基因组与遗传变异 | AlphaGenome、ClinVar、gnomAD、GTEx、Ensembl      |
| 蛋白与结构       | AlphaFold Database、UniProt、PDB、结构相似性搜索 |
| 药物与靶点       | ChEMBL、PubChem、Open Targets                    |
| 科学文献         | PubMed、Europe PMC、bioRxiv、OpenAlex、arXiv     |

在「能力中心 → Skills」搜 `science-`，点「查看与使用」读指引，再把技能加进工作台输入框。首次运行会检查依赖和必填凭据，没有凭据的公开查询照样能跑。例如：

```text
使用 science-pubchem-database 查询阿司匹林的分子性质，
把结果保存到当前工作区，并注明来源。
```

另有一组写作与出版技能，按任务读取，不会整体塞进每次对话：`scientific-writing` 管 IMRaD 结构与摘要收口，`scientific-visualization` 管出版级图表、统计标注、色盲友好与期刊尺寸，`scientific-schematics` 管机制图与矢量示意图，`citation-management` 管检索、去重与引用核验，`venue-templates` 管 CNS 与 Nature、Science、Cell 的投稿约束，`peer-review` 管证据强度与结构化审稿。

```text
使用 scientific-writing、citation-management 和 venue-templates，
把当前结果整理为 Nature 风格摘要。引用只能来自我提供的文献，
同时列出无法从现有证据确认的结论。
```

这些技能给的是写作约束、检查流程和模板，替不了导师、统计或伦理审查，也不会把「格式符合」说成期刊接收。矢量示意图的生成还需要本机配置可用的图像模型凭据。

### 交互图解

模块关系、实验流程、时序这类东西，可以让 Eve 做成一个能打开的 HTML 页面。对话里只出现一张文件卡片，点开能看、能缩放、能切主题，也能下载，文件树里还能再打开一次。

<figure class="md-figure">
  <img
    src="https://raw.githubusercontent.com/ForrestGump618/Eve/eve-v1.0.0-20261030-r2/docs/screenshots/interactive-pages.png"
    alt="Eve 交互图解预览"
    loading="lazy"
  />
  <figcaption>图 06　交互图解：在对话里以文件卡片出现，点开即预览。</figcaption>
</figure>

<details>
<summary>怎么用</summary>

1. 选一个要存文件的工作区。
2. 发一句：「把这个实验方案整理成可交互的流程图，保留来源和待验证项。」
3. 按当前权限模式批准执行，等生成与检查走完，点回复里的页面卡片。
4. 要改就指出节点或段落。候选文件、HTML 和校验记录都留在工作区。

也可以在技能页搜 `archify`，点「查看与使用」。执行主机需要 Node.js 18 以上，最终浏览器检查还要 Chrome、Chromium 或 Edge。SSH 工作区用的是远程主机的依赖与目录，缺依赖或检查失败会写明原因。

</details>

统计图仍然走科研绘图流程，读原始数据；交互图解只解释结构和过程。预览页隔离了网络和主窗口权限，要引外部资源就先把资源打进交付文件。

### 深度调研

- 查网页、PubMed、Europe PMC 和 UniProt，保留来源。
- 读论文、补充材料和数据说明，整理研究问题、方法、数据集与结论。
- 记下数据版本、代码版本、参数和随机种子，在本地或 SSH 工作区复现。
- 把复现结果和论文里的数值、图表并排比，分开写已复现、部分复现、未复现和待人工判断。

交付物是这几张表：主张清单、数据与代码版本、复现命令、结果对比、限制与待核验项。

### 实验设计

- 按 accession、参考序列和实验约束取候选引物与载体设计，检查 Tm、GC、产物位置、阅读框、连接位点、特异性。
- 方案覆盖细胞活力、凋亡、克隆形成、迁移与侵袭、qPCR、Western、ELISA、流式和类器官。
- 解读原始读数时区分技术重复和生物学重复，保留缺失值、QC、停止规则与证据等级。
- 交付候选引物、Tm/GC/产物坐标、载体特征表、对照设计、订购和验证清单。

缺参考序列或特异性证据时，设计会停下来问你要，不用基因符号猜序列。

### 多组学数据

- 盘点 RNA、ATAC、蛋白组、空间组学和临床文件。
- 确认样本配对、基因组版本、标识符、批次和协变量。
- 跑质量检查、标准化、差异分析、整合和可视化。
- 出表格、统计结果和能拿去汇报的图，中间产物留着。

顺序是固定的：样本配对 → 基因组版本 → 批次与协变量 → 模态 QC → 整合 → 图表与证据。前一步没确认，后一步不会启动。

### 工作区与协作

- 本地目录和 SSH 远程目录共用一套文件、搜索、编辑和终端能力，任务绑在工作区上，连接掉了不会偷偷切回本地。
- 支持 PowerShell、远程终端、后台任务、任务恢复和多个独立会话。
- 主智能体按任务创建子智能体团队，侧边栏看得到成员、进度、依赖和讨论，你也可以直接和子智能体说话。
- 图库支持放大、下载、删除和勾画批注，批注能当下一轮任务的指导。

### 记忆与经验

「设置 → 做梦与经验整理」默认关闭。你主动开了之后，Eve 才会回看当前工作区的脱敏会话和记忆，把重复出现的错误、跑得通的工作流和团队偏好整理成待审候选：记忆候选进可检索知识库，技能草稿保持停用等你确认，后续课题停着等你决定，每条候选都留着证据和适用范围。

这里只出建议。后台不会顺手改你的主任务，也不会把一次会话里的偶然做法升级成长期规则。

## 任务怎么流转

一次任务在 Eve 里走六个位置。前一站的产物落盘，后一站才开始。

<figure class="eve-flow" data-eve-flow>
  <ol class="eve-flow__track">
    <li class="eve-flow__step">
      <span class="eve-flow__dot" aria-hidden="true"></span>
      <span class="eve-flow__title">问题</span>
      <span class="eve-flow__note">研究目标与约束</span>
    </li>
    <li class="eve-flow__step">
      <span class="eve-flow__dot" aria-hidden="true"></span>
      <span class="eve-flow__title">资料与数据</span>
      <span class="eve-flow__note">文献、公共数据、本地文件</span>
    </li>
    <li class="eve-flow__step">
      <span class="eve-flow__dot" aria-hidden="true"></span>
      <span class="eve-flow__title">工作区执行</span>
      <span class="eve-flow__note">工具调用与产物落盘</span>
    </li>
    <li class="eve-flow__step">
      <span class="eve-flow__dot" aria-hidden="true"></span>
      <span class="eve-flow__title">结果与图表</span>
      <span class="eve-flow__note">表格、图、报告</span>
    </li>
    <li class="eve-flow__step">
      <span class="eve-flow__dot" aria-hidden="true"></span>
      <span class="eve-flow__title">证据核验</span>
      <span class="eve-flow__note">对照原始数据与运行轨迹</span>
    </li>
    <li class="eve-flow__step">
      <span class="eve-flow__dot" aria-hidden="true"></span>
      <span class="eve-flow__title">下一步</span>
      <span class="eve-flow__note">新实验或结题复核</span>
    </li>
  </ol>
  <figcaption class="eve-flow__caption">图 07　失败、阻塞、待审批或待复核时，流转停在本站，不跳过证据继续。</figcaption>
</figure>

## 使用方法

### 接一个模型

打开工作台，进「设置 → 模型连接」，加供应商，填 API 地址和凭据。点「获取模型列表」，勾选要留的模型，指定首选模型，再「保存」。同一供应商可以存多个模型，供应商之间各存各的连接信息，会话和团队成员也能各自选模型。温度、上下文窗口、最大输出、Token 参数和输入模态都能调。

供应商不支持模型列表接口时，手动填模型名。获取失败会写原因，之前保存的列表不动。凭据输入框默认遮蔽。

权限默认放开，方便本地科研工具直接跑；可以在设置里按文件、终端、网络、技能和 Agent 操作逐项收窄。涉及凭据、远程主机或不可逆写入时，留一步确认更稳。

### 选工作区

在左侧项目文件区选本地目录，或在「SSH」里存好主机再建远程工作区，点「刷新状态」确认目录可访问。之后的文件读取、搜索、编辑、终端和技能都用这个工作区。

Windows 上勾了「记住密码」，凭据进系统凭据库，重开程序按主机档案读取；也可以用密钥或系统 SSH Agent。断线会有限次重连，终端命令不会自动重放，免得重复执行。还是连不上就查网络、主机状态和档案配置。

### 跑一次普通分析

```text
读取当前项目中的 metadata.csv，检查缺失值和重复样本，
输出一份简短报告，并把图表保存到 figures/。
```

Eve 按需选工具，工具结果显示在运行轨迹里，只有结果非空且过了验证，最终回答才标完成。

输入框的技能选择器能把已装流程加进当前任务：先加载技能，再由同一个任务继续调工具。加载指引或装依赖只说明准备完了，分析结果还得核验。运行期间输入框上方会显示模型的中间回复和工具进度。

通过文件写入工具做的改动会出现在「文件变更」里，展开能看差异、看文件，内容没再动过还能恢复旧版本。新建文件不会自动删；Shell、Python 之类命令产生的改动目前不计入这一栏。

<details>
<summary>从源码运行桌面版</summary>

需要 Node.js、npm 和 Python 3.11 以上。在项目根目录装 Python 依赖，再构建桌面端：

```powershell
python -m pip install -e .
cd desktop
npm ci
npm run build
npm start
```

首次启动会检查工作台依赖，按界面提示装完。配置、凭据和历史会话放在独立数据目录，不进源码。

</details>

### 读懂一篇论文

```text
请深度调研 PMID:12345678：
1. 阅读论文和补充材料；
2. 列出主要主张、使用的数据和分析方法；
3. 获取公开数据和代码；
4. 在当前工作区复现一个最小结果；
5. 对比论文结果，列出已复现、部分复现和未复现的结论。
```

在「科研」页可以建持久课题。课题按文献与问题、基线、假设、实验、分析、写作、结题复核推进，每个阶段都要登记真实产物，结题前需要人工复核。

### 设计一组实验

给物种、目标 accession、转录本或载体版本、实验类型和限制条件：

```text
为人类 TP53 转录本 NM_000546.6 设计 qPCR 方案，产物长度 80–150 bp，
给出候选引物、Tm、GC、产物坐标、特异性检查、对照和订购表。
```

没 accession 或参考序列时会先要你补。设计出来的是候选方案，仍然要实验验证。

### 处理多组学数据

```text
盘点当前目录中的 RNA、ATAC、蛋白组、空间组学和临床文件，
列出样本配对、基因组版本、批次信息和缺失的元数据。不要开始整合分析。
```

确认盘点结果之后，再要求跑 QC、标准化、整合和制图。样本配对或版本没弄清楚时，不要直接分析。

### 改一张图

在「图库」打开图，点「勾画批注」，用画笔圈出要改的地方并写说明。保存后回到对话，把批注当新指导发出去。原图留着，修改结果另存成新文件。

> 小技巧：先圈区域，再写「改什么、保持什么、怎么验收」。比如：`把图例移到图外；保持配色和统计方法不变；重新导出 300 dpi PNG。`

## 工作框架

1. **工作区层**：本地目录、SSH 主机、文件、终端、Python 环境。
2. **Agent Harness 层**：模型、工具、技能、审批、取消、检查点和恢复。
3. **科研工作流层**：调研、实验设计和多组学处理被排成有顺序的阶段，产物和证据一并留下。
4. **桌面交互层**：工作台、项目文件、会话、上下文、团队、图库和运行轨迹。

模型、工具、MCP 服务和技能走同一个注册表接入。普通任务直接执行，复杂任务带阶段和依赖，高风险操作要批准。工具结果先回传模型，再由验证阶段判定任务是否算完成。

## 证据与安全

- 原始文件、工具结果、运行轨迹和上下文日志留在工作区或 Eve 数据目录里。
- 文件写入带读取时的版本校验，不会覆盖你没读过的改动。
- SSH、MCP、技能和 Shell 操作遵循当前任务权限。
- 科研阶段要真实产物和指标文件，结题要人工复核。
- 模型的回答不算实验做完，长得像也不算科学验证。

## 安装与运行

Eve 面向 Windows x64 桌面环境。发布包、SBOM、校验清单和版本说明在 [GitHub Release eve-v1.0.0-20261030-r2](https://github.com/ForrestGump618/Eve/releases/tag/eve-v1.0.0-20261030-r2)。安装包未签名，SmartScreen 可能提示，部署前核对 SHA-256。

源码开发需要 Node.js、Python 和项目依赖。完整功能、安装器页面、包体量、真实 Edge 验证和未验证边界见 [1.0.0 验收报告](https://github.com/ForrestGump618/Eve/blob/main/docs/verification/eve-1.0.0-release/README.md)。

## 许可

Eve 的 Electron/TypeScript 代码用 MIT，Python 工作台沿用 Apache-2.0，第三方技能和依赖保留各自的许可。
