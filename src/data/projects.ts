export const researchOS = {
  version: "v0.9.2",
  description:
    "Research OS 是以课题为中心的智能科研工作空间，连接文献、实验记录、数据分析与日程。内嵌智能体可跨会话跟进计划、调整排期、审阅论文和复算结果。",
};

export const projects = [
  {
    name: "Research OS",
    brief: `智能科研工作空间 ${researchOS.version}`,
    text: `${researchOS.version} 正式版。${researchOS.description}`,
    href: "/projects/researchos/",
    article: "Research OS：",
    repo: "ResearchOS",
    color: "var(--signal)",
  },
  {
    name: "AI4S Medicine",
    brief: "医学 AI 研究动态",
    text: "按研究方向追踪预印本、期刊论文和试验注册，回到原文核对每一条记录。",
    href: "https://forrestgump618.github.io/ai4s-medicine-hot/",
    article: "AI4S Medicine",
    repo: "ai4s-medicine-hot",
    color: "var(--data-color)",
  },
  {
    name: "临床证据雷达",
    brief: "临床试验与指南追踪",
    text: "从临床问题出发，查找试验、指南、会议和新药的近期动态。",
    href: "https://forrestgump618.github.io/clinical-evidence-radar/",
    article: "",
    repo: "",
    color: "var(--signal)",
  },
  {
    name: "BioLib",
    brief: "生物学知识的形式化验证",
    text: "浏览 Lean 声明，查看生物学命题的前提、推导关系与原始证据。",
    href: "https://forrestgump618.github.io/BioLib/",
    article: "BioLib",
    repo: "BioLib",
    color: "var(--data-color)",
  },
];
