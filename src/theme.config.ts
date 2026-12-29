import { projects } from "./data/projects";
// cannot use path alias here because unocss can not resolve it
import { defineConfig } from "./toolkit/themeConfig";

export default defineConfig({
  siteName: "Echo",
  locale: "zh-CN",

  // 首页是聚合落地页：最新列表只展示 6 条，分页统一放在归档
  home: {
    pageSize: 6,
    featuredPostId: "researchos",
  },

  brand: {
    title: "Echo",
    subtitle: "Stay hungry. Stay foolish.",
    logo: "",
  },

  sidebar: {
    author: "Forrest Gump",
    description: "",
    social: {
      github: {
        url: "https://github.com/forrestgump618",
        icon: "i-ri-github-fill",
      },
      email: {
        url: "mailto:qingyuanzhuang2025@gmail.com",
        icon: "i-ri-mail-line",
      },
    },
  },

  nav: [
    {
      text: "笔记",
      href: "/archives/",
      dropbox: {
        enable: true,
        items: [
          { text: "全部笔记", href: "/archives/" },
          { text: "专题分类", href: "/categories/" },
          { text: "标签索引", href: "/tags/" },
          { text: "写作统计", href: "/statistics/" },
          { text: "我的待读", href: "/archives/?saved=1" },
        ],
      },
    },
    {
      text: "项目",
      href: "/projects/",
      dropbox: { enable: true, items: projects.map(({ name, href }) => ({ text: name, href })) },
    },
    {
      text: "资源",
      href: "/resources/",
      dropbox: {
        enable: true,
        items: [
          { text: "科研工具箱", href: "/stars/" },
          { text: "乳腺癌数据集", href: "/posts/乳腺癌组学资源/#datasets" },
          { text: "推免历史资料", href: "/summer/" },
        ],
      },
    },
    {
      text: "关于",
      href: "/about/",
      dropbox: {
        enable: true,
        items: [
          { text: "个人介绍", href: "/about/" },
          { text: "动态", href: "/moments/" },
          { text: "实验场", href: "/playground/" },
          { text: "留言板", href: "/guestbook/" },
          { text: "友链", href: "/friends/" },
        ],
      },
    },
  ],

  visibilityTitle: {
    enable: false,
  },

  comments: {
    enable: true,
    waline: {
      serverURL: "https://waline0723.vercel.app", // TODO: update with actual Waline server URL
      lang: "zh-CN",
    },
  },

  friends: {
    title: "友链",
    description: "在各自领域持续写作、研究与折腾的朋友们。",
    comments: true,
    links: [
      {
        url: "https://www.52txr.cn",
        title: "陶小桃 Blog",
        desc: "分享日常与工程实践的机械专业技术博客",
        author: "陶小桃",
        avatar: "/images/friends/touxiang2024.jpg",
        color: "var(--color-green)",
      },
      {
        url: "https://xxu.do",
        title: "Jayden's site",
        desc: "为天地立心，为生民立命，为往圣继绝学，为万世开太平。",
        author: "Jayden",
        avatar: "/images/friends/Jaaayden.jpg",
        color: "var(--color-purple)",
      },
      {
        url: "https://usehooks.site/",
        title: "prop",
        desc: "前端工程与个人技术记录",
        author: "prop",
        avatar: "/images/friends/prop.jpg",
        color: "var(--color-pink)",
      },
    ],
  },

  hyc: {
    enable: true,
    aiSummary: { enable: true, title: "AI 摘要", showModel: true },
    aiRecommend: { enable: true, limit: 3, minSimilarity: 0.4 },
  },

  footer: {
    since: 2023,
    icon: {
      name: "sakura rotate",
      color: "var(--color-pink)",
    },
    count: true,
    powered: true,
  },
});
