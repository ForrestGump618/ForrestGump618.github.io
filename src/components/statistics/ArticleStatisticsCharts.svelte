<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import * as echarts from "echarts/core";
  import { BarChart, LineChart } from "echarts/charts";
  import {
    DataZoomComponent,
    GridComponent,
    LegendComponent,
    TitleComponent,
    TooltipComponent,
    type DataZoomComponentOption,
    type GridComponentOption,
    type LegendComponentOption,
    type TitleComponentOption,
    type TooltipComponentOption,
  } from "echarts/components";
  import { CanvasRenderer } from "echarts/renderers";
  import type { ComposeOption } from "echarts/core";
  import type { BarSeriesOption, LineSeriesOption } from "echarts/charts";
  import { currentLocale, getT } from "@/i18n";

  echarts.use([
    BarChart,
    LineChart,
    DataZoomComponent,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    TitleComponent,
    CanvasRenderer,
  ]);

  type ChartOption = ComposeOption<
    | DataZoomComponentOption
    | GridComponentOption
    | TooltipComponentOption
    | LegendComponentOption
    | TitleComponentOption
    | BarSeriesOption
    | LineSeriesOption
  >;

  interface CountItem {
    name: string;
    count: number;
  }

  interface MonthlyPostCount {
    label: string;
    count: number;
  }

  interface PostRecord {
    month: string;
    categories: string[];
    tags: string[];
  }

  interface Props {
    monthlyPostCounts: MonthlyPostCount[];
    categoryCounts: CountItem[];
    tagCounts: CountItem[];
    postRecords?: PostRecord[];
  }

  const {
    monthlyPostCounts = [],
    categoryCounts = [],
    tagCounts = [],
    postRecords = [],
  }: Props = $props();

  let activeCategory = $state<string>("all");

  const filteredMonthly = $derived.by<MonthlyPostCount[]>(() => {
    if (activeCategory === "all" || postRecords.length === 0) return monthlyPostCounts;
    const map = new Map<string, number>();
    for (const m of monthlyPostCounts) map.set(m.label, 0);
    for (const rec of postRecords) {
      if (rec.categories.includes(activeCategory)) {
        map.set(rec.month, (map.get(rec.month) ?? 0) + 1);
      }
    }
    return [...map.entries()]
      .toSorted((a, b) => a[0].localeCompare(b[0]))
      .map(([label, count]) => ({ label, count }));
  });

  const filteredTags = $derived.by<CountItem[]>(() => {
    if (activeCategory === "all" || postRecords.length === 0) return tagCounts;
    const map = new Map<string, number>();
    for (const rec of postRecords) {
      if (!rec.categories.includes(activeCategory)) continue;
      for (const tag of rec.tags) {
        map.set(tag, (map.get(tag) ?? 0) + 1);
      }
    }
    return [...map.entries()]
      .toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))
      .map(([name, count]) => ({ name, count }));
  });

  function selectCategory(name: string) {
    activeCategory = activeCategory === name && name !== "all" ? "all" : name;
    renderAllCharts();
  }

  const t = getT(currentLocale);

  let monthlyChartElement = $state<HTMLDivElement | null>(null);
  let categoryChartElement = $state<HTMLDivElement | null>(null);
  let tagChartElement = $state<HTMLDivElement | null>(null);

  let monthlyChart: echarts.ECharts | null = null;
  let categoryChart: echarts.ECharts | null = null;
  let tagChart: echarts.ECharts | null = null;

  let resizeObserver: ResizeObserver | null = null;
  let themeObserver: MutationObserver | null = null;

  /**
   * 将任意 CSS 颜色表达（含 var() / oklch() / color-mix()）转为 ECharts Canvas 原生支持的 rgba()。
   * 利用浏览器 DOM 计算 + 1x1 Canvas 像素回读，避免 zrender 解析 oklch 失败回退成纯黑/泥灰。
   */
  function resolveCanvasColor(cssColor: string, fallback = "#3b82f6"): string {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return fallback;
    }
    try {
      const probe = document.createElement("span");
      probe.style.color = cssColor;
      probe.style.display = "none";
      document.documentElement.appendChild(probe);
      const computed = window.getComputedStyle(probe).color;
      probe.remove();

      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return fallback;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = computed;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      const alpha = Math.round((a / 255) * 1000) / 1000;
      return alpha >= 0.995 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
    } catch {
      return fallback;
    }
  }

    const parseYm = (label: string) => {
      const [y, m] = label.split("-").map(Number);
      return Number.isFinite(y) && Number.isFinite(m) ? y * 12 + (m - 1) : null;
    };

  /** 将离散有发文月份补全为连续自然月，避免跨年空窗被错误压缩成等距相邻点 */
  function buildContinuousMonthly(items: MonthlyPostCount[]): MonthlyPostCount[] {
    if (items.length <= 1) return items;
    const map = new Map(items.map((item) => [item.label, item.count]));
    const first = parseYm(items[0].label);
    const last = parseYm(items[items.length - 1].label);
    if (first === null || last === null || last - first > 72) return items;

    const result: MonthlyPostCount[] = [];
    for (let idx = first; idx <= last; idx += 1) {
      const y = Math.floor(idx / 12);
      const m = (idx % 12) + 1;
      const label = `${y}-${String(m).padStart(2, "0")}`;
      result.push({ label, count: map.get(label) ?? 0 });
    }
    return result;
  }

  function getThemePalette() {
    const isDark =
      typeof document !== "undefined" &&
      document.documentElement.dataset.theme === "dark";
    return {
      isDark,
      primary: resolveCanvasColor("var(--primary-color)", isDark ? "#7aaeff" : "#2557b8"),
      primarySoft: resolveCanvasColor(
        "color-mix(in srgb, var(--primary-color) 28%, transparent)",
        isDark ? "rgba(122,174,255,0.28)" : "rgba(37,87,184,0.22)",
      ),
      primaryFade: resolveCanvasColor(
        "color-mix(in srgb, var(--primary-color) 2%, transparent)",
        "rgba(37,87,184,0.02)",
      ),
      secondary: isDark ? "#5eead4" : "#0d9488",
      text: resolveCanvasColor("var(--text-color)", isDark ? "#e2e8f0" : "#1e293b"),
      muted: resolveCanvasColor("var(--text-color-muted)", isDark ? "#94a3b8" : "#64748b"),
      gridLine: isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)",
      axisLine: isDark ? "rgba(148, 163, 184, 0.24)" : "rgba(15, 23, 42, 0.14)",
      tooltipBg: isDark ? "rgba(15, 23, 42, 0.94)" : "rgba(255, 255, 255, 0.96)",
      tooltipBorder: isDark ? "rgba(148, 163, 184, 0.24)" : "rgba(15, 23, 42, 0.12)",
      barScale: isDark
        ? ["#7aaeff", "#6b9ff5", "#5f91eb", "#5685dd", "#4f79cc", "#4b6eb8", "#4865a4", "#455c92"]
        : ["#2557b8", "#3064c7", "#3d72d4", "#4d81de", "#6191e6", "#77a2ec", "#8fb3f2", "#a8c5f7"],
      tagScale: isDark
        ? ["#5eead4", "#4fd8cc", "#45c6c4", "#44b3bf", "#4b9fbc", "#578db9", "#657eb7", "#7473b4"]
        : ["#0f766e", "#12857b", "#189488", "#20a196", "#2b8db0", "#307ac0", "#3769c7", "#3f59c4"],
    };
  }

  function createMonthlyOption(): ChartOption {
    const p = getThemePalette();
    const seriesData = buildContinuousMonthly(filteredMonthly);
    const titleSuffix = activeCategory === "all" ? "" : ` · ${activeCategory}`;
    return {
      title: {
        text: `${t("statistics.monthlyPosts")}${titleSuffix}`,
        subtext: "支持滚轮缩放或拖动底部滑块聚焦时间窗口",
        left: 12,
        top: 4,
        textStyle: {
          color: p.text,
          fontWeight: 600,
          fontSize: 15,
        },
        subtextStyle: {
          color: p.muted,
          fontSize: 11,
        },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "cross",
          lineStyle: { color: p.primary, width: 1, type: "dashed" },
          crossStyle: { color: p.axisLine },
        },
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: p.text, fontSize: 12 },
      },
      grid: {
        left: 38,
        right: 22,
        top: 64,
        bottom: 66,
      },
      dataZoom: [
        {
          type: "inside",
          zoomOnMouseWheel: "shift",
          moveOnMouseMove: true,
        },
        {
          type: "slider",
          height: 18,
          bottom: 8,
          borderColor: "transparent",
          backgroundColor: p.gridLine,
          fillerColor: p.primarySoft,
          handleStyle: { color: p.primary, borderColor: p.primary },
          textStyle: { color: p.muted, fontSize: 10 },
        },
      ],
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: seriesData.map((item) => item.label),
        axisLabel: {
          color: p.muted,
          fontSize: 11,
          rotate: seriesData.length > 14 ? 32 : 0,
        },
        axisLine: { lineStyle: { color: p.axisLine } },
        axisTick: { show: false },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { color: p.muted, fontSize: 11 },
        splitLine: { lineStyle: { color: p.gridLine, type: "dashed" } },
      },
      series: [
        {
          name: t("statistics.postCount"),
          type: "line",
          smooth: 0.35,
          symbol: "circle",
          symbolSize: 6,
          showSymbol: false,
          data: seriesData.map((item) => item.count),
          lineStyle: { width: 2.4, color: p.primary },
          itemStyle: { color: p.primary, borderWidth: 2, borderColor: p.isDark ? "#0f172a" : "#ffffff" },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: p.primarySoft },
              { offset: 1, color: p.primaryFade },
            ]),
          },
        },
      ],
    };
  }

  function createCategoryOption(): ChartOption {
    const p = getThemePalette();
    const topCategories = categoryCounts.slice(0, 10).toReversed();
    return {
      color: p.barScale,
      title: {
        text: t("statistics.categoryDistribution"),
        left: 12,
        top: 6,
        textStyle: { color: p.text, fontWeight: 600, fontSize: 15 },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: p.text, fontSize: 12 },
      },
      grid: { left: 78, right: 24, top: 50, bottom: 26 },
      xAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { color: p.muted, fontSize: 11 },
        splitLine: { lineStyle: { color: p.gridLine, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: topCategories.map((item) => item.name),
        axisLabel: { color: p.muted, fontSize: 12 },
        axisLine: { lineStyle: { color: p.axisLine } },
        axisTick: { show: false },
      },
      series: [
        {
          name: t("statistics.postCount"),
          type: "bar",
          data: topCategories.map((item, idx) => {
            const isDimmed = activeCategory !== "all" && activeCategory !== item.name;
            return {
              value: item.count,
              itemStyle: {
                color: p.barScale[Math.min(topCategories.length - 1 - idx, p.barScale.length - 1)],
                opacity: isDimmed ? 0.28 : 1,
                borderRadius: [0, 6, 6, 0],
              },
            };
          }),
          barMaxWidth: 18,
          label: {
            show: true,
            position: "right",
            color: p.muted,
            fontSize: 11,
          },
        },
      ],
    };
  }

  function createTagOption(): ChartOption {
    const p = getThemePalette();
    const topTags = filteredTags.slice(0, 12).toReversed();
    const titleSuffix = activeCategory === "all" ? "" : ` · ${activeCategory}`;
    return {
      color: p.tagScale,
      title: {
        text: `核心标签分布 (Top 12)${titleSuffix}`,
        left: 12,
        top: 6,
        textStyle: { color: p.text, fontWeight: 600, fontSize: 15 },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        borderWidth: 1,
        textStyle: { color: p.text, fontSize: 12 },
      },
      grid: { left: 82, right: 24, top: 50, bottom: 26 },
      xAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { color: p.muted, fontSize: 11 },
        splitLine: { lineStyle: { color: p.gridLine, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: topTags.map((item) => item.name),
        axisLabel: { color: p.muted, fontSize: 12, interval: 0 },
        axisLine: { lineStyle: { color: p.axisLine } },
        axisTick: { show: false },
      },
      series: [
        {
          name: t("statistics.postCount"),
          type: "bar",
          data: topTags.map((item, idx) => ({
            value: item.count,
            itemStyle: {
              color: p.tagScale[Math.min(topTags.length - 1 - idx, p.tagScale.length - 1)],
              borderRadius: [0, 6, 6, 0],
            },
          })),
          barMaxWidth: 16,
          label: {
            show: true,
            position: "right",
            color: p.muted,
            fontSize: 11,
          },
        },
      ],
    };
  }

  function renderAllCharts() {
    if (monthlyChart) monthlyChart.setOption(createMonthlyOption(), true);
    if (categoryChart) categoryChart.setOption(createCategoryOption(), true);
    if (tagChart) tagChart.setOption(createTagOption(), true);
  }

  function resizeAllCharts() {
    monthlyChart?.resize();
    categoryChart?.resize();
    tagChart?.resize();
  }

  onMount(() => {
    if (monthlyChartElement) monthlyChart = echarts.init(monthlyChartElement);
    if (categoryChartElement) {
      categoryChart = echarts.init(categoryChartElement);
      categoryChart.on("click", (params) => {
        if (typeof params.name === "string" && params.name) {
          selectCategory(params.name);
        }
      });
    }
    if (tagChartElement) tagChart = echarts.init(tagChartElement);

    renderAllCharts();

    resizeObserver = new ResizeObserver(() => resizeAllCharts());
    if (monthlyChartElement) resizeObserver.observe(monthlyChartElement);
    if (categoryChartElement) resizeObserver.observe(categoryChartElement);
    if (tagChartElement) resizeObserver.observe(tagChartElement);

    themeObserver = new MutationObserver(() => renderAllCharts());
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  });

  onDestroy(() => {
    resizeObserver?.disconnect();
    themeObserver?.disconnect();
    monthlyChart?.dispose();
    categoryChart?.dispose();
    tagChart?.dispose();
  });
</script>

{#if postRecords.length > 0 && categoryCounts.length > 0}
  <div class="stats-filter" role="group" aria-label="按分类联动筛选统计图表">
    <button
      type="button"
      class="stats-pill"
      class:is-active={activeCategory === "all"}
      aria-pressed={activeCategory === "all"}
      onclick={() => selectCategory("all")}
    >
      全部分类 <span>{postRecords.length}</span>
    </button>
    {#each categoryCounts.slice(0, 8) as cat}
      <button
        type="button"
        class="stats-pill"
        class:is-active={activeCategory === cat.name}
        aria-pressed={activeCategory === cat.name}
        onclick={() => selectCategory(cat.name)}
      >
        {cat.name} <span>{cat.count}</span>
      </button>
    {/each}
  </div>
{/if}

<div class="charts-grid">
  <section class="chart-card chart-card--wide glass" aria-label={t("statistics.monthlyPosts")}>
    <div class="chart-canvas chart-canvas--trend" bind:this={monthlyChartElement}></div>
  </section>

  <section class="chart-card glass" aria-label={t("statistics.categoryDistribution")}>
    <div class="chart-canvas chart-canvas--tall" bind:this={categoryChartElement}></div>
  </section>

  <section class="chart-card glass" aria-label={t("statistics.tagDistribution")}>
    <div class="chart-canvas chart-canvas--tall" bind:this={tagChartElement}></div>
  </section>
</div>

<style>
  .stats-filter {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-bottom: 1.25rem;
  }

  .stats-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.34rem 0.78rem;
    border: var(--hairline);
    border-radius: var(--radius-full, 999px);
    background: var(--surface-raised);
    color: var(--text-color-muted);
    font-family: var(--font-sans, system-ui, sans-serif);
    font-size: 0.76rem;
    cursor: pointer;
    transition: all 0.14s cubic-bezier(0.2, 0, 0, 1);
  }

  .stats-pill span {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.7rem;
    color: inherit;
  }

  .stats-pill:hover {
    border-color: color-mix(in oklab, var(--primary-color) 42%, transparent);
    color: var(--primary-color);
  }

  .stats-pill.is-active {
    background: var(--primary-color);
    border-color: var(--primary-color);
    color: #ffffff;
  }

  :global(:root[data-theme="dark"]) .stats-pill.is-active {
    color: var(--grey-0);
  }

  .charts-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .chart-card {
    border-radius: var(--radius-lg, 14px);
    padding: 1rem 0.9rem 0.75rem;
    min-width: 0;
  }

  .chart-canvas {
    width: 100%;
    height: 320px;
  }

  .chart-canvas--trend {
    height: 360px;
  }

  .chart-canvas--tall {
    height: 360px;
  }

  @media (min-width: 56rem) {
    .charts-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .chart-card--wide {
      grid-column: 1 / -1;
    }
  }
</style>
