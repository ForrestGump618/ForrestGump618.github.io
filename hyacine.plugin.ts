import { defineConfig } from "@hyacine/core/config";

import SiteUpTime from "@hyacine/site-uptime";

export default defineConfig({
  injectPoints: {
    // 页面 head 部分，用于注入元标签、CSS 等
    head: 'slot[name="head"]',
    // 主布局容器
    layout: "#container",
    // 导航栏（navbar）
    "right-nav": "#nav",
    // 侧边栏
    sidebar: "#sidebar",
    // 页脚
    footer: "#footer",
    "footer-status": ".status",
    // 页脚小部件区域
    widgets: ".widgets",
    // 文章页脚（版权、打赏等）
    "post-footer": ".post footer",
  },

  plugins: [
    SiteUpTime({
      siteCreatedAt: "2022-08-01T00:00:00Z",
    }),
    // 鼠标烟花插件已移除：它注入的 mouse-firework 模块在当前依赖组合下
    // 无法提供 default 导出，导致全站每个页面都抛出一个未捕获的模块错误。
    // 同时「点击放烟花」与本站的仪器式视觉语言不一致。
  ],
});
