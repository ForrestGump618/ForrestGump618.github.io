<script lang="ts">
  /**
   * 统计推断直觉实验：双样本 t/z 检验的显著性 α 与统计效能 Power (1 - β) 实时模拟。
   * 纯 SVG 计算渲染，零依赖，响应式适配暗色与浅色主题。
   */
  let effectSize = $state(0.65); // Cohen's d
  let sampleN = $state(32); // 每组样本量 n
  let alpha = $state(0.05);

  const zCritMap: Record<number, number> = {
    0.05: 1.96,
    0.01: 2.576,
    0.001: 3.291,
  };

  // 正态 CDF（Abramowitz & Stegun 近似，误差 < 7.5e-8）
  function normCdf(x: number): number {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x) / Math.SQRT2;
    const t = 1 / (1 + 0.3275911 * ax);
    const poly =
      (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
        0.254829592) *
        t);
    const erf = 1 - poly * Math.exp(-ax * ax);
    return 0.5 * (1 + sign * erf);
  }

  function normPdf(x: number, mu: number): number {
    const d = x - mu;
    return Math.exp(-0.5 * d * d) / Math.sqrt(2 * Math.PI);
  }

  const zCrit = $derived(zCritMap[alpha] ?? 1.96);
  const shift = $derived(effectSize * Math.sqrt(sampleN / 2));
  const power = $derived(Math.min(0.999, Math.max(alpha, 1 - normCdf(zCrit - shift) + normCdf(-zCrit - shift))));
  const beta = $derived(Math.max(0, 1 - power));

  const W = 440;
  const H = 165;
  const padX = 16;
  const baseY = 142;
  const xMin = -3.6;
  const xMax = 6.8;

  const toX = (z: number) => padX + ((z - xMin) / (xMax - xMin)) * (W - padX * 2);
  const toY = (pdf: number) => baseY - (pdf / 0.42) * 116;

  function buildCurve(mu: number, from = xMin, to = xMax, closed = false): string {
    const steps = 80;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const z = from + ((to - from) * i) / steps;
      pts.push(`${toX(z).toFixed(1)},${toY(normPdf(z, mu)).toFixed(1)}`);
    }
    if (closed) {
      return `M ${toX(from).toFixed(1)},${baseY} L ${pts.join(" L ")} L ${toX(to).toFixed(1)},${baseY} Z`;
    }
    return `M ${pts.join(" L ")}`;
  }

  const h0Curve = $derived(buildCurve(0));
  const h1Curve = $derived(buildCurve(shift));
  const alphaArea = $derived(buildCurve(0, zCrit, xMax, true));
  const powerArea = $derived(buildCurve(shift, zCrit, xMax, true));
  const critX = $derived(toX(zCrit));
</script>

<div class="sim">
  <div class="sim__viz">
    <svg viewBox={`0 0 ${W} ${H}`} class="sim__svg" role="img" aria-label={`零假设与备择假设分布曲线，当前统计效能 ${(power * 100).toFixed(1)}%`}>
      <line x1={padX} y1={baseY} x2={W - padX} y2={baseY} class="sim__axis" />
      <path d={powerArea} class="sim__fill-power" />
      <path d={alphaArea} class="sim__fill-alpha" />
      <path d={h0Curve} class="sim__curve-h0" />
      <path d={h1Curve} class="sim__curve-h1" />
      <line x1={critX} y1="18" x2={critX} y2={baseY} class="sim__crit" />
      <text x={toX(0)} y="156" text-anchor="middle" class="sim__lbl">H₀ (μ=0)</text>
      <text x={Math.min(W - 34, toX(shift))} y="156" text-anchor="middle" class="sim__lbl sim__lbl--accent">
        H₁ (δ={shift.toFixed(1)})
      </text>
      <text x={critX + 4} y="27" class="sim__lbl sim__lbl--crit">z={zCrit.toFixed(2)}</text>
    </svg>

    <div class="sim__metrics">
      <div class="sim__metric">
        <span class="sim__metric-label">检验效能 Power (1−β)</span>
        <strong class="sim__metric-val sim__metric-val--primary">{(power * 100).toFixed(1)}%</strong>
      </div>
      <div class="sim__metric">
        <span class="sim__metric-label">假阴性率 β</span>
        <strong class="sim__metric-val">{(beta * 100).toFixed(1)}%</strong>
      </div>
      <div class="sim__metric">
        <span class="sim__metric-label">结论判定</span>
        <strong class="sim__metric-val" class:is-good={power >= 0.8}>
          {power >= 0.8 ? "效能充足 ≥80%" : "样本量偏低"}
        </strong>
      </div>
    </div>
  </div>

  <div class="sim__controls">
    <label class="sim__slider">
      <span>效应量 Cohen's d <b>{effectSize.toFixed(2)}</b></span>
      <input type="range" min="0.2" max="1.4" step="0.05" bind:value={effectSize} />
    </label>
    <label class="sim__slider">
      <span>每组样本量 n <b>{sampleN}</b></span>
      <input type="range" min="8" max="120" step="2" bind:value={sampleN} />
    </label>
    <div class="sim__alpha" role="group" aria-label="显著性水平 alpha">
      <span class="sim__alpha-label">显著性 α</span>
      {#each [0.05, 0.01, 0.001] as val}
        <button
          type="button"
          class="sim__pill"
          class:is-active={alpha === val}
          onclick={() => (alpha = val)}
        >
          {val}
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .sim {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }

  .sim__viz {
    border: var(--hairline);
    border-radius: var(--radius-md);
    background: var(--surface-subtle);
    padding: 0.75rem 0.75rem 0.65rem;
  }

  .sim__svg {
    display: block;
    width: 100%;
    height: auto;
  }

  .sim__axis {
    stroke: var(--border-color);
    stroke-width: 1;
  }

  .sim__curve-h0 {
    fill: none;
    stroke: var(--text-color-muted);
    stroke-width: 1.8;
  }

  .sim__curve-h1 {
    fill: none;
    stroke: var(--primary-color);
    stroke-width: 2.2;
  }

  .sim__fill-power {
    fill: color-mix(in oklab, var(--primary-color) 20%, transparent);
  }

  .sim__fill-alpha {
    fill: color-mix(in oklab, #e11d48 28%, transparent);
  }

  .sim__crit {
    stroke: #e11d48;
    stroke-width: 1.25;
    stroke-dasharray: 4 3;
  }

  .sim__lbl {
    fill: var(--text-color-muted);
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 10px;
  }

  .sim__lbl--accent {
    fill: var(--primary-color);
    font-weight: 600;
  }

  .sim__lbl--crit {
    fill: #e11d48;
  }

  .sim__metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem;
    margin-top: 0.55rem;
    padding-top: 0.55rem;
    border-top: var(--hairline);
  }

  .sim__metric {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .sim__metric-label {
    font-size: 0.68rem;
    color: var(--text-color-muted);
  }

  .sim__metric-val {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.86rem;
    font-variant-numeric: tabular-nums;
    color: var(--text-color);
  }

  .sim__metric-val--primary {
    color: var(--primary-color);
  }

  .sim__metric-val.is-good {
    color: #0d9488;
  }

  .sim__controls {
    display: grid;
    gap: 0.55rem;
  }

  .sim__slider {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.76rem;
    color: var(--text-color-muted);
  }

  .sim__slider span {
    display: flex;
    justify-content: space-between;
  }

  .sim__slider b {
    font-family: var(--font-mono, ui-monospace, monospace);
    color: var(--text-color);
    font-variant-numeric: tabular-nums;
  }

  .sim__slider input[type="range"] {
    width: 100%;
    accent-color: var(--primary-color);
    cursor: pointer;
  }

  .sim__alpha {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: wrap;
  }

  .sim__alpha-label {
    font-size: 0.76rem;
    color: var(--text-color-muted);
    margin-right: auto;
  }

  .sim__pill {
    padding: 0.2rem 0.6rem;
    border: var(--hairline);
    border-radius: var(--radius-full);
    background: var(--surface-raised);
    color: var(--text-color-muted);
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.72rem;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .sim__pill.is-active {
    background: var(--primary-color);
    border-color: var(--primary-color);
    color: #fff;
  }

  :global(:root[data-theme="dark"]) .sim__pill.is-active {
    color: var(--grey-0);
  }
</style>
