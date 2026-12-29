import type { SearchMetaPost, SearchDestination } from "@/pages/search-meta.json";

interface SearchIndex {
  posts: SearchMetaPost[];
  destinations: SearchDestination[];
}
let pending: Promise<SearchIndex> | undefined;

// 悬停预览与搜索共用请求。失败后清空缓存，允许下一次打开时重试。
export function loadSearchIndex() {
  pending ??= fetch("/search-meta.json")
    .then(async (res) => {
      if (!res.ok) throw new Error("搜索索引请求失败");
      const data: SearchIndex = await res.json();
      if (!Array.isArray(data.posts)) throw new Error("搜索索引格式错误");
      return { posts: data.posts, destinations: data.destinations ?? [] };
    })
    .catch((err: unknown) => {
      pending = undefined;
      throw err;
    });
  return pending;
}

export function scoreMatch(
  item: { title: string; subtitle: string; keywords: string },
  q: string,
): number {
  const lower = q.trim().toLowerCase();
  if (!lower) return 1;
  const title = item.title.toLowerCase();
  const sub = item.subtitle.toLowerCase();
  const kw = item.keywords.toLowerCase();
  const term = lower.replaceAll(/\s+/g, "");
  const name = title.replaceAll(/\s+/g, "");
  if (name === term) return 100;
  if (name.startsWith(term)) return 85;
  if (name.includes(term)) return 70;
  if (kw.includes(lower)) return 50;
  if (sub.includes(lower)) return 35;
  const tokens = lower.split(/\s+/);
  const hay = title + " " + sub + " " + kw;
  return tokens.length > 1 && tokens.every((tok) => hay.includes(tok)) ? 42 : 0;
}
