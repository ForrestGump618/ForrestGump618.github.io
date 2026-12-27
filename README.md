# Echo · 医学、计算与科学探索

[Echo](https://forrestgump618.github.io/) 是 Forrest Gump 的个人研究网站。源码使用 Astro、Svelte、UnoCSS 和 Pagefind，GitHub Pages 只发布 `dist/`。根目录历史 HTML 不参与部署。

## 本地预览

安装 Bun 后依次运行 `bun install --frozen-lockfile`、`bun run build`、`bun scripts/verify-site.ts` 和 `bun run preview`。开发时用 `bun run dev`，正文全文检索以正式构建为准。

## 写文章

在 `src/posts/` 中维护 Markdown 或 MDX，保留旧文件名以保持链接。每篇公开文章填写 title、date、description、topic（学科）、kind（内容类型）和 tags。categories 保留旧分类路由。教程可以配对填写 series 和 part，论文用 doi，乳腺癌队列由 `src/data/cohorts.json` 整理。项目和工具列表分别见 `src/data/projects.ts` 与 `src/data/stars.ts`。

## 摘要和部署

推送 main 或手动触发 Deploy to GitHub Pages 时，独立步骤通过 Actions Secret `DEEPSEEK_API_KEY` 请求 DeepSeek Flash。每次发布对全部公开文章重新生成，按 API 用量计费。构建时转义为纯文本，读者无需密钥。请只发布适合公开和提交给摘要服务的材料。草稿、加密或带密码的文章跳过。设置 summaryFromDescription 为 true 时仅发送题名、类型及简介。长文按位置均匀取样。

`src/data/summaries.json` 保留本地预览用的摘要快照，部署生成的版本只随构建产物发布。设置环境变量后运行 `bun scripts/summarize.ts --missing` 可增量补齐本地快照。无凭据时仍可直接构建预览。单篇多次失败时仅复用相同内容指纹的摘要，缺摘要或服务整体失败会中止发布，线上保留上一版。

## 检查

运行 `bun run lint`、`bun run check`、`bun run test` 及 `bunx playwright test`。发布前脚本核对公开文章、搜索、RSS、归档与摘要，检查站内页面链接。外部站点访问状态以人工或独立检查为准。保留上游主题 astro-blog-shokax 的许可证和 [中文文档](README_zh-cn.md)。
