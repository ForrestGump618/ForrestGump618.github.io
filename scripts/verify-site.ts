import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "astro/zod";
const read = (p: string) => readFileSync(join("dist", p), "utf8");
const { posts } = z
  .object({
    posts: z.array(
      z.object({ slug: z.string(), title: z.string(), href: z.string(), summary: z.string() }),
    ),
  })
  .parse(JSON.parse(read("search-meta.json")));
const paths = new Set(posts.map((post) => post.href));
const archive = read("archives/index.html");
if (
  !posts.length ||
  paths.size !== posts.length ||
  (archive.match(/data-tl-item-cat=/g) ?? []).length !== posts.length ||
  (read("rss.xml").match(/<item>/g) ?? []).length !== posts.length
)
  throw new Error("文章、归档、RSS 与搜索数量不一致");
const errors = new Set<string>();
for (const post of posts) {
  const file = join("posts", post.slug, "index.html");
  const html = read(file);
  const summary = html.indexOf("ai-summary-card__content");
  if (summary < 0 || summary > html.indexOf('id="article-body"') || !post.summary)
    errors.add("缺少静态摘要 " + file);
}
for (const page of new Bun.Glob("**/*.{html,js,json,xml,css}").scanSync("dist")) {
  const html = read(page);
  if (
    /sk-[A-Za-z0-9_-]{25,}|(?:api\.deepseek\.com|ciyuanweb\.cn)(?:\/v1)?\/chat\/completions|CIYUAN_API_KEY|DEEPSEEK_API_KEY/.test(
      html,
    )
  )
    errors.add("页面中检测到凭据或接口地址 " + page);
  if (!page.endsWith(".html")) continue;
  for (const match of html.matchAll(/\bhref="(\/(?!\/)[^"]*)"/g)) {
    const target = decodeURIComponent(match[1].split(/[?#]/)[0]);
    if (/^\/(BioLib|clinical-evidence-radar|ai4s-medicine-hot)\//.test(target)) continue;
    if (!existsSync(join("dist", target, target.endsWith("/") ? "index.html" : "")))
      errors.add("失效站内链接 " + target);
  }
}
if (errors.size) throw new Error([...errors].join("\n"));
console.log("已验证静态摘要、归档、RSS、搜索及站内链接，公开文章数", posts.length);
