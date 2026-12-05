import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import themeConfig from "@/theme.config";
import { getReadingStats, toReadableText } from "@/toolkit/posts/readingStats";
import { toPostHref } from "@/toolkit/posts/url";

export const prerender = true;

export interface SearchMetaPost {
  slug: string;
  href: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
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

  let getPostSummaryFn:
    | ((id: string) => Promise<{ summary?: { content?: string | null } } | null>)
    | null = null;
  if (themeConfig.hyc?.enable === true && themeConfig.hyc?.aiSummary?.enable !== false) {
    try {
      const mod = await import("@hyacine/cli/api");
      if (typeof mod.getPostSummary === "function") {
        getPostSummaryFn = mod.getPostSummary;
      }
    } catch {
      getPostSummaryFn = null;
    }
  }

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
      let aiText: string | null = null;
      if (getPostSummaryFn) {
        try {
          const r = await getPostSummaryFn(post.id);
          if (r?.summary?.content) aiText = r.summary.content;
        } catch {
          aiText = null;
        }
      }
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
        category: post.data.categories?.[0] ?? "笔记",
        tags: post.data.tags ?? [],
        date: dateStr,
        readTime: stats.readTime,
        wordCount: stats.wordCount,
        backlinks,
        outgoing,
      };
    }),
  );

  return new Response(JSON.stringify({ posts }), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
