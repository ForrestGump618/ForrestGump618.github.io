<script lang="ts">
  /**
   * 深度学习直觉实验：Dropout（暂退法）实时前向采样模拟器。
   * 直观展示随机失活掩码与 1/(1-p) 期望缩放，呼应站内《深度学习笔记（六）：暂退法》。
   */
  let rate = $state(0.4);
  let seed = $state(1);

  const layers = [
    { name: "输入层", count: 4, x: 56 },
    { name: "隐藏层 1", count: 6, x: 168 },
    { name: "隐藏层 2", count: 6, x: 280 },
    { name: "输出层", count: 3, x: 384 },
  ];

  // 可复现伪随机，避免 SSR/hydration 抖动
  function prng(n: number): number {
    const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  const nodeY = (count: number, i: number) => {
    const span = 128;
    const step = count > 1 ? span / (count - 1) : 0;
    return 24 + (count === 1 ? span / 2 : i * step);
  };

  const activeMask = $derived.by(() => {
    const mask: boolean[][] = layers.map((layer, li) =>
      Array.from({ length: layer.count }, (_, ni) => {
        // 仅对隐藏层应用 Dropout
        if (li === 0 || li === layers.length - 1) return true;
        return prng(seed * 97 + li * 31 + ni * 13) >= rate;
      }),
    );
    return mask;
  });

  const hiddenTotal = 12;
  const hiddenKept = $derived(
    (activeMask[1]?.filter(Boolean).length ?? 0) +
      (activeMask[2]?.filter(Boolean).length ?? 0),
  );
  const scaleFactor = $derived(rate < 1 ? 1 / (1 - rate) : 0);

  function resample() {
    seed += 1;
  }
</script>

<div class="drop">
  <div class="drop__viz">
    <svg viewBox="0 0 440 186" class="drop__svg" role="img" aria-label={`Dropout 神经网络示意图，失活率 ${Math.round(rate * 100)}%，当前保留 ${hiddenKept}/${hiddenTotal} 个隐藏神经元`}>
      {#each layers.slice(0, -1) as layer, li}
        {@const next = layers[li + 1]}
        {#each Array(layer.count) as _, i}
          {#each Array(next.count) as __, j}
            {@const alive = activeMask[li][i] && activeMask[li + 1][j]}
            <line
              x1={layer.x}
              y1={nodeY(layer.count, i)}
              x2={next.x}
              y2={nodeY(next.count, j)}
              class="drop__edge"
              class:is-alive={alive}
            />
          {/each}
        {/each}
      {/each}

      {#each layers as layer, li}
        {#each Array(layer.count) as _, i}
          {@const alive = activeMask[li][i]}
          {@const cy = nodeY(layer.count, i)}
          <circle
            cx={layer.x}
            cy={cy}
            r={li === 0 || li === layers.length - 1 ? 7 : 8}
            class="drop__node"
            class:is-hidden={li === 1 || li === 2}
            class:is-dropped={!alive}
          />
        {/each}
        <text x={layer.x} y="177" text-anchor="middle" class="drop__lbl">{layer.name}</text>
      {/each}
    </svg>

    <div class="drop__metrics">
      <div class="drop__metric">
        <span class="drop__metric-label">存活隐藏单元</span>
        <strong class="drop__metric-val drop__metric-val--primary">{hiddenKept} / {hiddenTotal}</strong>
      </div>
      <div class="drop__metric">
        <span class="drop__metric-label">期望缩放 1/(1−p)</span>
        <strong class="drop__metric-val">×{scaleFactor.toFixed(2)}</strong>
      </div>
      <div class="drop__metric">
        <span class="drop__metric-label">训练步数</span>
        <strong class="drop__metric-val">Step #{seed}</strong>
      </div>
    </div>
  </div>

  <div class="drop__controls">
    <label class="drop__slider">
      <span>暂退率 Dropout p <b>{rate.toFixed(2)}</b></span>
      <input type="range" min="0" max="0.75" step="0.05" bind:value={rate} />
    </label>
    <div class="drop__actions">
      <button type="button" class="drop__btn" onclick={resample}>
        <span class="i-ri-refresh-line" aria-hidden="true"></span>
        重新前向采样
      </button>
      <a class="drop__note-link" href="/posts/深度学习笔记六暂退法/">
        读相关笔记 →
      </a>
    </div>
  </div>
</div>

<style>
  .drop {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }

  .drop__viz {
    border: var(--hairline);
    border-radius: var(--radius-md);
    background: var(--surface-subtle);
    padding: 0.75rem 0.75rem 0.65rem;
  }

  .drop__svg {
    display: block;
    width: 100%;
    height: auto;
  }

  .drop__edge {
    stroke: var(--border-color);
    stroke-width: 0.7;
    stroke-dasharray: 2 3;
    opacity: 0.35;
    transition: opacity 0.2s ease, stroke 0.2s ease;
  }

  .drop__edge.is-alive {
    stroke: color-mix(in oklab, var(--primary-color) 55%, var(--border-color));
    stroke-width: 1.1;
    stroke-dasharray: none;
    opacity: 0.78;
  }

  .drop__node {
    fill: var(--surface-raised);
    stroke: var(--text-color-muted);
    stroke-width: 1.6;
    transition: all 0.2s ease;
  }

  .drop__node.is-hidden {
    fill: color-mix(in oklab, var(--primary-color) 18%, var(--surface-raised));
    stroke: var(--primary-color);
  }

  .drop__node.is-dropped {
    fill: transparent;
    stroke: var(--border-color);
    stroke-dasharray: 2.5 2;
    opacity: 0.45;
  }

  .drop__lbl {
    fill: var(--text-color-muted);
    font-family: var(--font-sans, system-ui, sans-serif);
    font-size: 9.5px;
  }

  .drop__metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem;
    margin-top: 0.55rem;
    padding-top: 0.55rem;
    border-top: var(--hairline);
  }

  .drop__metric {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .drop__metric-label {
    font-size: 0.68rem;
    color: var(--text-color-muted);
  }

  .drop__metric-val {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.86rem;
    font-variant-numeric: tabular-nums;
    color: var(--text-color);
  }

  .drop__metric-val--primary {
    color: var(--primary-color);
  }

  .drop__controls {
    display: grid;
    gap: 0.6rem;
  }

  .drop__slider {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.76rem;
    color: var(--text-color-muted);
  }

  .drop__slider span {
    display: flex;
    justify-content: space-between;
  }

  .drop__slider b {
    font-family: var(--font-mono, ui-monospace, monospace);
    color: var(--text-color);
    font-variant-numeric: tabular-nums;
  }

  .drop__slider input[type="range"] {
    width: 100%;
    accent-color: var(--primary-color);
    cursor: pointer;
  }

  .drop__actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .drop__btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.36rem 0.8rem;
    border: var(--hairline);
    border-radius: var(--radius-full);
    background: var(--surface-raised);
    color: var(--text-color);
    font-family: var(--font-sans, system-ui, sans-serif);
    font-size: 0.76rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .drop__btn:hover {
    border-color: var(--primary-color);
    color: var(--primary-color);
    background: var(--surface-tinted);
  }

  .drop__note-link {
    font-size: 0.76rem;
    color: var(--primary-color);
    text-decoration: none;
  }

  .drop__note-link:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
