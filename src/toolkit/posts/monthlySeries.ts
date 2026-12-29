export type MonthCount = { label: string; count: number };

const toMonth = (key: string) => {
  const [year, month] = key.split("-").map(Number);
  return year * 12 + month - 1;
};

// 时间轴补全无人发文的月份，避免把跨年间隔画成相邻点。
export function fillMonths(series: MonthCount[]) {
  if (series.length < 2) return series;
  const first = toMonth(series[0].label);
  const last = toMonth(series.at(-1)!.label);
  if (!Number.isFinite(last - first) || last < first || last - first > 1200) return series;
  const counts = new Map(series.map(({ label, count }) => [label, count]));
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const month = first + i;
    const label = Math.floor(month / 12) + "-" + String((month % 12) + 1).padStart(2, "0");
    return { label, count: counts.get(label) ?? 0 };
  });
}
