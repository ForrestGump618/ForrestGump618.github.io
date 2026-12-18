// cannot use path alias here because unocss can not resolve it
import { defineConfig } from "./toolkit/themeConfig";

export default defineConfig({
  siteName: "Echo",
  locale: "zh-CN",

  // 首页是聚合落地页：最新列表只展示 6 条，分页统一放在归档
  home: {
    pageSize: 6,
    featuredPostId: "eve",
  },

  brand: {
    title: "Echo",
    subtitle: "Learn-Record",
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
      href: "/",
      text: "首页",
      icon: "i-ri-home-line",
    },
    {
      text: "笔记",
      href: "/archives/",
      icon: "i-ri-quill-pen-fill",
      dropbox: {
        enable: true,
        items: [
          {
            href: "/archives/",
            text: "全部归档",
            icon: "i-ri-archive-line",
          },
          {
            href: "/categories/",
            text: "专题分类",
            icon: "i-ri-book-shelf-fill",
          },
          {
            href: "/tags/",
            text: "标签索引",
            icon: "i-ri-price-tag-3-fill",
          },
          {
            href: "/random/",
            text: "随机阅读",
            icon: "i-ri-dice-line",
          },
        ],
      },
    },
    {
      text: "工具箱",
      href: "/stars/",
      icon: "i-ri-star-line",
    },
    {
      text: "AI4S 雷达",
      href: "https://forrestgump618.github.io/ai4s-medicine-hot/",
      icon: "i-ri-radar-line",
    },
    {
      text: "临床证据雷达",
      href: "https://forrestgump618.github.io/clinical-evidence-radar/",
      icon: "i-ri-stethoscope-line",
    },
    {
      text: "BioLib",
      href: "https://forrestgump618.github.io/BioLib/",
      icon: "i-ri-dna-line",
    },
    {
      text: "关于",
      href: "/about/",
      icon: "i-ri-user-3-line",
    },
    {
      text: "更多",
      icon: "i-ri-compass-3-line",
      dropbox: {
        enable: true,
        items: [
          {
            href: "/statistics/",
            text: "写作统计",
            icon: "i-ri-bar-chart-box-line",
          },
          {
            href: "/summer/",
            text: "推免资料",
            icon: "i-ri-sun-line",
          },
          {
            href: "/guestbook/",
            text: "留言板",
            icon: "i-ri-message-2-line",
          },
          {
            href: "/friends/",
            text: "友链",
            icon: "i-ri-link",
          },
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
