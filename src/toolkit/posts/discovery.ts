type ReadingMeta = {
  topic?: string;
  kind?: string;
  series?: string;
  part?: number;
  tags?: string[] | null;
};

// 系列相邻篇优先，其次是同学科或共享关键词的文章，体裁只用于细分。
export function relatedScore(a: ReadingMeta, b: ReadingMeta) {
  const sequence =
    a.series && a.series === b.series
      ? 50 - Math.min(20, Math.abs((a.part ?? 0) - (b.part ?? 0)))
      : 0;
  const topic = a.topic && a.topic === b.topic ? 5 : 0;
  const common = a.tags?.filter((tag) => b.tags?.includes(tag)).length ?? 0;
  if (!sequence && !topic && !common) return 0;
  return sequence + topic + Math.min(4, common) * 4 + (a.kind && a.kind === b.kind ? 1 : 0);
}

export const readingListKey = "echo-reading-list-v1";
export function parseReadingList(value: string | null): Set<string> {
  try {
    const data: unknown = JSON.parse(value ?? "[]");
    if (Array.isArray(data))
      return new Set(
        data.filter((item): item is string => typeof item === "string" && item.trim().length > 0),
      );
  } catch {
    // 旧版本或损坏的缓存不应阻塞文章和筛选。
  }
  return new Set();
}

export function getReadingList() {
  try {
    return parseReadingList(localStorage.getItem(readingListKey));
  } catch {
    return new Set<string>();
  }
}

export function toggleSaved(id: string) {
  const list = parseReadingList(localStorage.getItem(readingListKey));
  if (list.has(id)) list.delete(id);
  else list.add(id);
  localStorage.setItem(readingListKey, JSON.stringify([...list]));
  window.dispatchEvent(new CustomEvent("echo:reading-list", { detail: id }));
  return list.has(id);
}

export const filterKeys = ["topic", "kind", "tag", "saved"] as const;
export type ArchiveFilter = Record<(typeof filterKeys)[number], string>;

export function archiveUrl(href: string, filter: ArchiveFilter) {
  const url = new URL(href);
  url.hash = "";
  for (const key of filterKeys) {
    if (filter[key]) url.searchParams.set(key, filter[key]);
    else url.searchParams.delete(key);
  }
  return url;
}
