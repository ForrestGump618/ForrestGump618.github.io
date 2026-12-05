// 精选科研、生物信息学与开发工具箱（已去重与清理无效模板条目）

export interface Bookmark {
  nickname: string;
  site: string;
  content: string;
}

export interface StarCategory {
  key: string;
  label: string;
  items: Bookmark[];
}

export const starCategories: StarCategory[] = [
  {
    key: "bi",
    label: "生物信息学",
    items: [
      { nickname: "Single Cell Portal", site: "https://singlecell.broadinstitute.org/single_cell", content: "Broad 研究所单细胞多组学数据库" },
      { nickname: "GWAS ATLAS", site: "https://atlas.ctglab.nl/", content: "GWAS 汇总统计数据集与在线分析平台" },
      { nickname: "eQTLGen", site: "https://www.eqtlgen.org/cis-eqtls.html", content: "大规模血液 cis-eQTL 遗传关联数据站" },
      { nickname: "BioStars", site: "https://www.biostars.org/", content: "国际生物信息学问答与讨论社区" },
      { nickname: "Enrichr", site: "https://maayanlab.cloud/Enrichr/", content: "基因集通路与功能富集分析工具" },
      { nickname: "TIMER", site: "http://timer.cistrome.org/", content: "TCGA 肿瘤免疫浸润分析数据库" },
      { nickname: "GEPIA2", site: "http://gepia2.cancer-pku.cn/#index", content: "TCGA / GTEx 基因表达与生存预后分析" },
      { nickname: "CancerSEA", site: "http://biocc.hrbmu.edu.cn/CancerSEA/", content: "肿瘤单细胞功能状态数据库" },
      { nickname: "Lee Lab Resources", site: "https://www.leelabsg.org/resources", content: "生物银行 GWAS / SAIGE 遗传数据与工具" },
      { nickname: "EasyGWAS", site: "https://easygwas.biochem.mpg.de/", content: "在线 GWAS 分析与可视化平台" },
      { nickname: "HeartKP", site: "https://cvd.hugeamp.org/", content: "心血管遗传学与常见病知识门户" },
      { nickname: "BigKP", site: "https://bigkp.org/", content: "神经与脑疾病遗传学知识门户" },
      { nickname: "BIS-ZJU", site: "https://bis.zju.edu.cn/", content: "浙江大学生物信息学资源库" },
      { nickname: "PrognoScan", site: "http://dna00.bio.kyutech.ac.jp/PrognoScan/", content: "肿瘤芯片表达与预后相关性分析" },
      { nickname: "EHBio Venn", site: "http://www.ehbio.com/test/venn/#/", content: "生信在线文恩图与集合可视化" },
      { nickname: "单细胞资源汇总", site: "https://evvail.com/2020/08/12/1202.html", content: "单细胞测序分析工具与教程索引" },
    ],
  },
  {
    key: "sch",
    label: "学术与文献",
    items: [
      { nickname: "AMiner 学术站", site: "https://www.aminer.org/", content: "学者画像、论文引文网络与学术大数据挖掘" },
      { nickname: "科研通", site: "https://www.ablesci.com/", content: "学术文献互助与科研交流社区" },
      { nickname: "全球学者库", site: "http://www.globalauthorid.com/", content: "学者发表轨迹与影响因子分析" },
      { nickname: "Z-Library", site: "https://z-lib.id/", content: "学术专著与电子书检索" },
      { nickname: "动手学深度学习", site: "https://github.com/d2l-ai/d2l-zh", content: "PyTorch 深度学习开源互动教材" },
    ],
  },
  {
    key: "llm",
    label: "AIGC 与科研助手",
    items: [
      { nickname: "秘塔 AI 搜索", site: "https://metaso.cn/", content: "无广告学术与中文深度检索分析" },
      { nickname: "Kimi AI", site: "https://kimi.moonshot.cn/", content: "超长上下文文献与中文文档阅读分析" },
      { nickname: "ChatPDF", site: "https://www.chatpdf.com/", content: "面向 PDF 论文的对话式精读助手" },
      { nickname: "Prompt 提示词指南", site: "https://www.promptingguide.ai/zh", content: "系统化大模型提示工程参考" },
      { nickname: "Suno", site: "https://suno.com/", content: "AI 音频与配乐生成" },
    ],
  },
  {
    key: "dev",
    label: "开发与开源",
    items: [
      { nickname: "GitHub", site: "https://github.com/", content: "开源项目协作、代码托管与 Release 分发" },
      { nickname: "GitLab", site: "https://gitlab.com/", content: "支持私有仓库与 CI/CD 的代码托管平台" },
      { nickname: "HelloGitHub", site: "https://hellogithub.com/", content: "高质量中文开源项目精选月刊" },
      { nickname: "Python 官方文档", site: "https://docs.python.org/", content: "Python 标准库与语言规范参考" },
      { nickname: "MDN Web Docs", site: "https://developer.mozilla.org/zh-CN/", content: "HTML / CSS / JavaScript 权威前端文档" },
      { nickname: "Stack Overflow", site: "https://stackoverflow.com/", content: "全球开发者技术问答社区" },
      { nickname: "Cloudflare", site: "https://www.cloudflare.com/", content: "边缘网络、DNS、Pages 与安全加速" },
      { nickname: "LeetCode", site: "https://leetcode.cn/", content: "数据结构与算法训练平台" },
      { nickname: "Ciphey", site: "https://github.com/Ciphey/Ciphey", content: "基于 NLP 的自动密钥解码开源项目" },
    ],
  },
  {
    key: "design",
    label: "图标与视觉",
    items: [
      { nickname: "Unsplash", site: "https://unsplash.com/", content: "高分辨率免费摄影与配图素材库" },
      { nickname: "Iconfont", site: "https://www.iconfont.cn/", content: "矢量图标与 SVG 资产管理平台" },
      { nickname: "Flaticon", site: "https://www.flaticon.com/", content: "科研流程图与扁平矢量图标库" },
      { nickname: "SVGOMG", site: "https://jakearchibald.github.io/svgomg/", content: "浏览器端 SVG 无损压缩与路径优化" },
      { nickname: "TinyPNG", site: "https://tinypng.com/", content: "PNG / WebP / JPEG 智能无损压缩" },
      { nickname: "remove.bg", site: "https://www.remove.bg/", content: "一键智能抠图与透明底生成" },
      { nickname: "Ezgif WebP", site: "https://ezgif.com/png-to-webp", content: "在线图片格式转换与动图裁剪" },
    ],
  },
];
