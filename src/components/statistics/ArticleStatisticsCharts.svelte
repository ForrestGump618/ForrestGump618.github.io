<script lang="ts">
  import { onMount } from "svelte";
  import { fillMonths } from "@/toolkit/posts/monthlySeries";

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
    cursor = null;
  }

  const months = $derived(fillMonths(filteredMonthly));
  let start = $state(0);
  let end = $state<number | null>(null);
  const last = $derived(end ?? months.length - 1);
  const view = $derived(months.slice(start,last+1));
  const top = $derived(Math.max(1,...view.map(m=>m.count)));
  const total = $derived(view.reduce((sum,m)=>sum+m.count,0));
  const points = $derived(view.map((m,i)=>({
    ...m, x:(i+.5)/view.length * 1000, y:200 - m.count/top*190
  })));
  const path = $derived(points.map(p=>p.x+","+p.y).join(" "));
  let cursor = $state<number | null>(null);
  const current = $derived(cursor===null ? null : points[cursor]);
  let drag: { x:number; min:number; width:number } | undefined;
  const range = $derived(last-start);
  const bound = (n:number,min:number,max:number) => Math.max(min, Math.min(n,max));
  function move(event:PointerEvent & {currentTarget:HTMLElement}) {
    const rect=event.currentTarget.getBoundingClientRect();
    if(drag){
      start=bound(drag.min+Math.round((drag.x-event.clientX)/rect.width*(drag.width+1)),0,months.length-1-drag.width);
      end=start+drag.width;
    }
    cursor=bound(Math.floor((event.clientX-rect.left)/rect.width*view.length),0,view.length-1);
  }

  function beginDrag(event:PointerEvent & {currentTarget:HTMLElement}) {
    drag={x:event.clientX,min:start,width:range};
    event.currentTarget.setPointerCapture(event.pointerId);
    move(event);
  }

  let ready=$state(false);
  let plot = $state<HTMLElement>();
  onMount(()=>{
    ready=true;
    const el=plot;
    el?.addEventListener("wheel",zoom,{passive:false});
    return ()=>el?.removeEventListener("wheel",zoom);
  });
  function zoom(event:WheelEvent) {
    if (!event.shiftKey || months.length<2) return;
    event.preventDefault();
    const width = bound(range + Math.sign(event.deltaY || event.deltaX)*2,1,months.length-1);
    const anchor = cursor ?? range/2;
    start = bound(Math.round(start+anchor*(1-width/Math.max(1,range))),0,months.length-1-width);
    end=start+width;
    cursor=null;
  }
  function reset(){
    start=0;end=null;cursor=null;
  }
  function tagHref(tag:string){
    const params=new URLSearchParams({tag});
    if(activeCategory!=="all")params.set("topic",activeCategory);
    return "/archives/?"+params.toString();
  }
</script>

{#if postRecords.length > 0 && categoryCounts.length > 0}
  <div class="stats-filter" role="group" aria-label="按分类联动筛选统计图表">
    <button
      type="button"
      class="stats-pill" disabled={!ready}
      class:is-active={activeCategory === "all"}
      aria-pressed={activeCategory === "all"}
      onclick={() => selectCategory("all")}
    >
      全部分类 <span>{postRecords.length}</span>
    </button>
    {#each categoryCounts as cat}
      <button
        type="button"
        class="stats-pill" disabled={!ready}
        class:is-active={activeCategory === cat.name}
        aria-pressed={activeCategory === cat.name}
        onclick={() => selectCategory(cat.name)}
      >
        {cat.name} <span>{cat.count}</span>
      </button>
    {/each}
  </div>
{/if}

{#if months.length}
  <section class="trend" aria-label="每月发布趋势">
    <header>
      <h2>每月发布趋势</h2>
      <output>{view[0].label} 至 {view.at(-1)?.label} · {total} 篇</output>
      <button type="button" onclick={reset} disabled={!start && last===months.length-1}>重置时间</button>
    </header>
    <div class="plot" role="group" aria-label="月度发文曲线"
      onpointerdown={beginDrag}
      onpointermove={move} onpointerleave={()=>cursor=null} onlostpointercapture={()=>drag=undefined}
      bind:this={plot}>
      <span class="top">{top}</span><span class="bottom">0</span>
      {#key activeCategory}
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={"0,200 "+path+" 1000,200"} fill="var(--surface-tinted)" />
          <polyline points={path} fill="none" stroke="var(--primary-color)" stroke-width="2.5" vector-effect="non-scaling-stroke" />
        </svg>
      {/key}
      {#if current}
        <span class="guide" style:left={current.x/10+"%"}></span>
        <strong class="hint" style:left={"clamp(4.5rem,"+current.x/10+"%,100% - 4.5rem)"}>{current.label} · {current.count} 篇</strong>
      {/if}
    </div>
    <div class="dates" aria-hidden="true">
      {#each view as month,i}
        {#if !i || i===range || (range>=4 && i===Math.floor(range/2))}<span>{month.label}</span>{/if}
      {/each}
    </div>
    {#if months.length>1}
      <div class="ranges">
        <label>起始月 <input type="range" disabled={!ready} min="0" max={months.length-1} value={start} aria-valuetext={view[0].label}
          oninput={e=>{start=Math.min(e.currentTarget.valueAsNumber,last-1);e.currentTarget.value=String(start);cursor=null}}/></label>
        <label>结束月 <input type="range" disabled={!ready} min="0" max={months.length-1} value={last} aria-valuetext={view.at(-1)?.label}
          oninput={e=>{end=Math.max(e.currentTarget.valueAsNumber,start+1);e.currentTarget.value=String(end);cursor=null}}/></label>
      </div>
    {/if}
    <details><summary>逐月查看篇数</summary>
      <div class="month-list">{#each view as m}
        <span>{m.label}　{m.count} 篇</span>
      {/each}</div>
    </details>
  </section>
{/if}
<div class="charts-grid">
  <section><h2>全部学科</h2>
    {#each categoryCounts as cat (cat.name)}
      <button type="button" disabled={!ready} class="bar" aria-pressed={activeCategory===cat.name} class:muted={activeCategory!=="all"&&activeCategory!==cat.name} onclick={()=>selectCategory(cat.name)}>
        <span>{cat.name}</span><i style:width={cat.count/categoryCounts[0].count*100+"%"}></i><b>{cat.count}</b>
      </button>
    {/each}
  </section>
  <section><h2>{activeCategory==="all"?"常用关键词":activeCategory+"的关键词"}</h2>
    {#each filteredTags.slice(0,12) as tag (tag.name)}
      <a class="bar" href={tagHref(tag.name)}>
        <span>{tag.name}</span><i style:width={tag.count/filteredTags[0].count*100+"%"}></i><b>{tag.count}</b>
      </a>
    {/each}
  </section>
</div>
<style>
  .trend,.charts-grid section{margin-top:var(--section-gap);min-width:0}
  h2{font:750 1.3rem/1.4 var(--font-sans);margin:0 0 1rem}
  header,.dates,.ranges{display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap}
  header h2{margin:0 auto 0 0}
  header button,.bar{border:0;background:none;font:inherit;color:inherit;cursor:pointer;padding:0}
  header button{color:var(--primary-color);font-weight:600}
  header button:disabled{visibility:hidden;cursor:default}
  @media (max-width:40rem){
    header {display:grid;grid-template-columns:1fr auto;gap:.55rem}
    header button{grid-column:2;grid-row:1;font-size:.92rem}
    output{grid-column:1/-1;font-size:.95rem}
  }
  output,.bar b{font-variant-numeric:tabular-nums;color:var(--data-color);font-weight:700}
  .plot{position:relative;height:clamp(10rem,22vw,15rem);margin:1.75rem .5rem .5rem 2rem;border-block:var(--hairline);touch-action:pan-y;cursor:crosshair}
  .plot svg{display:block;width:100%;height:100%;overflow:visible}
  .top,.bottom{position:absolute;right:calc(100% + .6rem);font-variant-numeric:tabular-nums;line-height:1}
  .bottom{bottom:0}
  .guide,.hint{position:absolute;top:0;pointer-events:none}
  .guide{height:100%;border-left:1px dashed var(--text-color)}
  .hint{background:var(--text-color);color:var(--surface-page);padding:.4rem .6rem;transform:translateX(-50%);white-space:nowrap}
  .dates{margin-left:2rem}
  .dates,.ranges,details,.plot{color:var(--text-color-muted);font-size:.85rem}
  .ranges,details{margin-top:1rem}
  .ranges label{display:flex;align-items:center;gap:.75rem;flex:1 1 14rem}
  input{flex:1;min-width:0;cursor:pointer}
  summary{cursor:pointer;width:fit-content}
  .month-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(8rem,1fr));gap:.65rem;margin-top:1rem}
  .charts-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));gap:0 clamp(2rem,5vw,4rem);margin-top:0}
  .bar{display:grid;grid-template-columns:7.5rem minmax(0,1fr) 2rem;gap:.7rem;align-items:center;min-height:2.5rem;width:100%;text-align:left;font-size:.93rem;text-decoration:none}
  .bar b{text-align:right}
  .bar i{height:.7rem;background:var(--signal);transform-origin:left}
  a.bar i{background:var(--data-color)}
  .bar.muted i{opacity:.32}
  .bar:is(:hover,:focus-visible){color:var(--primary-color);font-weight:700}
  @media(prefers-reduced-motion:no-preference){
    .bar i{animation:grow var(--dur-4) var(--ease-out);transition:transform var(--dur-2),width var(--dur-3),opacity var(--dur-2)}
    .bar:is(:hover,:focus-visible) i{transform:scaleY(1.5);opacity:1}
    .plot svg{animation:trace .8s var(--ease-out)}
    @keyframes grow{from{transform:scaleX(0)}}
    @keyframes trace{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
  }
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

</style>
