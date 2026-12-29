export const researchOS = {
  version: "v0.11.4",
  description:
    "在一个工作空间中管理课题、实验、文献、数据与论文，让 AI 在理解研究背景的基础上，持续参与科研工作。",
};

export const projects = [
  {
    name: "Research OS",
    brief: `智能科研工作台 ${researchOS.version}`,
    text: `在同一课题中管理实验、文献和稿件。当前版本 ${researchOS.version}。`,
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
