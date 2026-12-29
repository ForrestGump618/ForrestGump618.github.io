export const researchOS = {
  version: "v1.0.0",
  downloadVersion: "v0.11.4",
  description:
    "从已有的课题目录开始。让 AI 助手整理文件、分析数据、审阅稿件，把每次分析用的原表、程序和结果保存在一起。",
};

export const projects = [
  {
    name: "Research OS",
    brief: `智能科研工作台 ${researchOS.version}`,
    text: `从已有目录建项目，让 AI 助手整理资料、分析数据、记录过程和结果。${researchOS.version}`,
    href: "/projects/researchos/",
    action: { label: "随访数据复算", href: "/projects/researchos/tutorial/" },
    article: "researchos",
    repo: "ResearchOS",
    color: "var(--signal)",
  },
  {
    name: "AI4S Medicine",
    brief: "追踪医学 AI 论文与预印本",
    text: "按研究方向跟踪医学 AI 论文、预印本和试验登记。",
    href: "https://forrestgump618.github.io/ai4s-medicine-hot/",
    action: { label: "研究追踪", href: "#/watch" },
    article: "ai4s-medicine-医学-ai-研究雷达",
    repo: "ai4s-medicine-hot",
    color: "var(--data-color)",
  },
  {
    name: "临床证据雷达",
    brief: "临床试验与指南追踪",
    text: "查找临床试验、指南、会议报告和新药动态。",
    href: "https://forrestgump618.github.io/clinical-evidence-radar/",
    action: { label: "方法与信源", href: "#/about" },
    article: "",
    repo: "clinical-evidence-radar",
    color: "var(--signal)",
  },
  {
    name: "BioLib",
    brief: "查看生物学命题与推导依据",
    text: "从 Lean 声明回查模型假设和推导依据，区分形式证明与实验证据。",
    href: "https://forrestgump618.github.io/BioLib/",
    action: { label: "查看证据链", href: "#/graph" },
    article: "biolib形式化生物学与自动发现",
    repo: "BioLib",
    color: "var(--data-color)",
  },
];
