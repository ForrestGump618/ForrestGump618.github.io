import { projects } from "@/data/projects";
import cohorts from "@/data/cohorts.json";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { summarySource } from "@/toolkit/posts/summary";
import summaries from "@/data/summaries.json";
import { getReadingStats, toReadableText } from "@/toolkit/posts/readingStats";
import { toPostHref } from "@/toolkit/posts/url";

export const prerender = true;

export interface SearchDestination {
  title: string;
  href: string;
  subtitle: string;
  keywords: string;
  badge: string;
}

export interface SearchMetaPost {
  slug: string;
  href: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  kind: string;
  date: string;
  readTime: number;
  wordCount: number;
  backlinks: string[];
  outgoing: string[];
}

export const GET: APIRoute = async () => {
  const allPosts = await getCollection("posts");
  const published = allPosts
    .filter((post) => !post.data.draft && !post.data.encrypted)
    .toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime());

  const hrefMap = new Map<string, { encoded: string; decoded: string; noSlash: string }>();
  for (const post of published) {
    const encoded = toPostHref(post.id);
    const decoded = decodeURI(encoded);
    hrefMap.set(post.id, {
      encoded,
      decoded,
      noSlash: decoded.replace(/\/$/, ""),
    });
  }

  const posts: SearchMetaPost[] = await Promise.all(
    published.map(async (post) => {
      const stats = getReadingStats(post.body ?? "");
      const source = summarySource(post.data, post.body ?? "");
      const aiText = source ? (summaries as Record<string, string>)[source.hash] : undefined;
      const fallbackText =
        post.data.description?.trim() || toReadableText(post.body ?? "").slice(0, 140);
      const summary = (aiText ?? fallbackText).replace(/\s+/g, " ").trim().slice(0, 180);

      const selfMatch = hrefMap.get(post.id)!;
      const backlinks: string[] = [];
      const outgoing: string[] = [];
      for (const other of published) {
        if (other.id === post.id) continue;
        const otherBody = other.body ?? "";
        if (
          otherBody.includes(selfMatch.encoded) ||
          otherBody.includes(selfMatch.decoded) ||
          otherBody.includes(selfMatch.noSlash)
        ) {
          backlinks.push(other.id);
        }
        const otherMatch = hrefMap.get(other.id)!;
        const selfBody = post.body ?? "";
        if (
          selfBody.includes(otherMatch.encoded) ||
          selfBody.includes(otherMatch.decoded) ||
          selfBody.includes(otherMatch.noSlash)
        ) {
          outgoing.push(other.id);
        }
      }

      const d = post.data.date;
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

      return {
        slug: post.id,
        href: toPostHref(post.id),
        title: post.data.title,
        summary,
        category: post.data.topic ?? post.data.categories?.[0] ?? "笔记",
        kind: post.data.kind ?? "笔记",
        tags: post.data.tags ?? [],
        date: dateStr,
        readTime: stats.readTime,
        wordCount: stats.wordCount,
        backlinks,
        outgoing,
      };
    }),
  );

  const destinations: SearchDestination[] = [
    ...projects.map((p) => ({
      title: p.name,
      href: p.href,
      subtitle: p.brief,
      keywords: p.text + " " + p.repo,
      badge: p.href.startsWith("/") ? "项目" : "应用 ↗",
    })),
    {
      title: "Research OS 随访数据复算教程",
      href: "/projects/researchos/tutorial/",
      subtitle: "用四条模拟记录比较按人和按访视计算的均值",
      keywords: "示例 CSV 数据分析",
      badge: "教程",
    },
    {
      title: "科研项目",
      href: "/projects/",
      subtitle: "浏览工作台和三个独立站点",
      keywords: "应用 下载",
      badge: "页面",
    },
    {
      title: "研究资源",
      href: "/resources/",
      subtitle: "队列、教程与学习资料",
      keywords: "资源索引",
      badge: "页面",
    },
    {
      title: "学科分类",
      href: "/categories/",
      subtitle: "按学科查找笔记",
      keywords: "专题 分类",
      badge: "页面",
    },
    {
      title: "我的待读",
      href: "/archives/?saved=1",
      subtitle: "查看本机保存的笔记",
      keywords: "收藏 书签 阅读清单",
      badge: "页面",
    },
    ...projects
      .filter((p) => p.action.href.startsWith("#"))
      .map((p) => ({
        title: p.name + " · " + p.action.label,
        href: p.href + p.action.href,
        subtitle: p.text,
        keywords: p.action.label,
        badge: "工具 ↗",
      })),
    ...cohorts.map((c) => ({
      title: c.id + " · " + c.title,
      href: toPostHref("乳腺癌组学资源") + "#" + c.id,
      subtitle: c.tissue + " · " + c.method,
      keywords: "乳腺癌 GEO " + c.doi,
      badge: "队列",
    })),
  ];
  return new Response(JSON.stringify({ posts, destinations }), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
