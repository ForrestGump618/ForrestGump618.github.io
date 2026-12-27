export const aboutDialogNodes = [
  {
    id: "intro",
    text: "你好，欢迎来到我的博客。想先了解哪一部分？",
    options: [
      {
        label: "你是谁？",
        reply: "先介绍一下你自己吧。",
        nextId: "identity",
      },
      {
        label: "这个博客在写什么？",
        reply: "这个站点主要会分享什么内容？",
        nextId: "blog",
      },
      {
        label: "技术栈是什么？",
        reply: "这个站点是怎么搭建的？",
        nextId: "stack",
      },
      {
        label: "怎么联系你？",
        reply: "如果我想联系你，应该怎么做？",
        nextId: "contact",
      },
    ],
  },
  {
    id: "identity",
    text: "我是一名临床医学专业的医学生，同时对生物信息学、深度学习充满热情。课余时间喜欢折腾技术和写作。",
    options: [
      {
        label: "继续：你平时最关注什么？",
        reply: "你平时最关注哪些方向？",
        nextId: "focus",
      },
      {
        label: "返回话题菜单",
        reply: "换个话题。",
        nextId: "intro",
      },
    ],
  },
  {
    id: "focus",
    text: "我更关注：单细胞转录组学分析、GWAS 与多组学整合、深度学习的生物医学应用，以及医学生的成长与思考。",
    options: [
      {
        label: "返回话题菜单",
        reply: "明白了，回到主菜单。",
        nextId: "intro",
      },
    ],
  },
  {
    id: "blog",
    text: "内容覆盖生物信息学教程、深度学习笔记（基于《动手学深度学习》）、医学科目总结、文献阅读分享，以及一些生活随笔。",
    options: [
      {
        label: "返回话题菜单",
        reply: "了解了，看看其他问题。",
        nextId: "intro",
      },
    ],
  },
  {
    id: "stack",
    text: "当前站点使用 Astro + Svelte，基于 ShokaX 主题。之前从 Hexo 迁移而来，现在运行在 Bun 上。",
    options: [
      {
        label: "返回话题菜单",
        reply: "技术栈很清晰，回到主菜单。",
        nextId: "intro",
      },
    ],
  },
  {
    id: "contact",
    text: "你可以通过以下方式联系我：QQ 2583990522，微信 ForrestGump202015。也可以在评论区留言，我会尽快回复。",
    options: [
      {
        label: "返回话题菜单",
        reply: "收到，我再看看其他内容。",
        nextId: "intro",
      },
    ],
  },
];
