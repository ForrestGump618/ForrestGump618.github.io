<script lang="ts">
  /**
   * 回声波形：站点签名图形。
   *
   * 一条心电式的轨迹沿水平方向行进，主波之后跟着两道逐渐衰减的「回声」；
   * 指针经过时会激起一段局部涟漪（像示波器被触碰），离开后自然衰减。
   * 404 页复用同一组件的 flat 模式（一条直线）。
   *
   * 性能与可访问性：
   * - 离屏（IntersectionObserver）与页面隐藏时暂停 rAF
   * - prefers-reduced-motion 下只渲染一次静态轨迹
   * - 纯装饰，aria-hidden
   */
  interface Props {
    /** echo：正常心电轨迹；flat：一条直线（404） */
    mode?: "echo" | "flat";
    height?: number;
    /** 轨迹采样点数，越大越细腻 */
    samples?: number;
    /** 是否响应指针 */
    interactive?: boolean;
    class?: string;
  }

  let {
    mode = "echo",
    height = 120,
    samples = 180,
    interactive = true,
    class: className = "",
  }: Props = $props();

  const VIEW_W = 1000;
  const VIEW_H = 100;
  const MID = VIEW_H / 2;
  const AMP = 34;

  let svgElement: SVGSVGElement | null = null;
  let phase = 0;
  let pointer = { x: -1, energy: 0, t: 0 };
  let burst = { energy: 0, t: 0 };
  let rafId = 0;
  let visible = true;

  const gauss = (x: number, center: number, width: number) => {
    const d = (x - center) / width;
    return Math.exp(-d * d);
  };

  /** 单个心电复合波：P-QRS-T */
  const complex = (u: number) =>
    0.09 * gauss(u, -0.19, 0.035) -
    0.14 * gauss(u, -0.05, 0.012) +
    1 * gauss(u, 0, 0.013) -
    0.24 * gauss(u, 0.045, 0.014) +
    0.2 * gauss(u, 0.21, 0.055);

  const smoothstep = (edge0: number, edge1: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  /** 生成一条轨迹：offset 为回声延迟，gain 为回声衰减 */
  const buildPath = (offset: number, gain: number, ripple: number) => {
    const spacing = 0.24;
    const beatPhase = (phase - offset * 0.06 + 10) % spacing;
    let d = "";

    for (let i = 0; i <= samples; i += 1) {
      const x = i / samples;
      let y = 0;

      if (mode === "echo") {
        // 主波：每 spacing 一个复合波
        const local = ((x - beatPhase) % spacing + spacing) % spacing;
        const centered = local > spacing / 2 ? local - spacing : local;
        y = complex(centered) * gain;

        // 指针涟漪：局部衰减振荡
        if (pointer.energy > 0.001) {
          const distance = x - pointer.x;
          y +=
            ripple *
            pointer.energy *
            Math.sin(distance * 60 - pointer.t * 9) *
            Math.exp(-(distance * distance) / 0.006);
        }

        // 彩蛋「回声」：整条轨迹一起共振一次
        if (burst.energy > 0.001) {
          const distance = x - 0.5;
          y +=
            burst.energy *
            Math.sin(x * 26 - burst.t * 10) *
            Math.exp(-(distance * distance) / 0.16);
        }

        // 两端收束，避免轨迹被硬切
        y *= smoothstep(0, 0.06, x) * smoothstep(1, 0.94, x);
      } else {
        // 直线模式：只保留极轻微的基线抖动
        y = Math.sin(x * 40 + phase * 2) * 0.012 * gain;
      }

      const px = x * VIEW_W;
      const py = MID - y * AMP;
      d += `${i === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(2)}`;
    }

    return d;
  };

  // 初始即渲染一次，保证 SSR 输出也有完整轨迹（无水合闪烁）
  let mainPath = $state(buildPath(0, 1, 1));
  let echoPath = $state(buildPath(1, 0.42, 0.5));
  let ghostPath = $state(buildPath(2, 0.2, 0.25));

  const render = () => {
    mainPath = buildPath(0, 1, 1);
    echoPath = buildPath(1, 0.42, 0.5);
    ghostPath = buildPath(2, 0.2, 0.25);
  };

  const tick = () => {
    phase += 0.0028;
    pointer.t += 0.016;
    pointer.energy *= 0.94;
    burst.t += 0.016;
    burst.energy *= 0.955;
    render();
    rafId = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (rafId !== 0 || typeof window === "undefined") return;
    rafId = window.requestAnimationFrame(tick);
  };

  const stop = () => {
    if (rafId === 0 || typeof window === "undefined") return;
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!interactive || !svgElement) return;
    const rect = svgElement.getBoundingClientRect();
    if (rect.width === 0) return;
    pointer.x = (event.clientX - rect.left) / rect.width;
    pointer.energy = Math.min(1, pointer.energy + 0.18);
  };

  const onPointerLeave = () => {
    pointer.energy = Math.min(pointer.energy, 0.4);
  };

  $effect(() => {
    if (typeof window === "undefined") return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      render();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !document.hidden) {
          start();
        } else {
          stop();
        }
      },
      { threshold: 0.05 },
    );

    if (svgElement) observer.observe(svgElement);

    const onVisibility = () => {
      if (document.hidden || !visible) {
        stop();
      } else {
        start();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    // 彩蛋：全站键入 echo 时，整条波形共振一次
    const onEchoPulse = () => {
      burst.energy = 1.15;
      burst.t = 0;
      if (visible && !document.hidden) start();
    };
    window.addEventListener("echo:pulse", onEchoPulse);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("echo:pulse", onEchoPulse);
      stop();
    };
  });
</script>

<svg
  bind:this={svgElement}
  class={`echo-wave ${className}`}
  viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
  preserveAspectRatio="none"
  style={`--wave-height: ${height}px`}
  aria-hidden="true"
  focusable="false"
  onpointermove={onPointerMove}
  onpointerleave={onPointerLeave}
>
  <line class="echo-wave__baseline" x1="0" y1={MID} x2={VIEW_W} y2={MID} />
  <path class="echo-wave__ghost" d={ghostPath} />
  <path class="echo-wave__echo" d={echoPath} />
  <path class="echo-wave__main" d={mainPath} />
</svg>

<style>
  .echo-wave {
    display: block;
    width: 100%;
    height: var(--wave-height, 120px);
    overflow: visible;
    touch-action: pan-y;
  }

  .echo-wave path,
  .echo-wave line {
    fill: none;
    vector-effect: non-scaling-stroke;
  }

  .echo-wave__baseline {
    stroke: var(--grid-line-strong);
    stroke-width: 1px;
    stroke-dasharray: 2 6;
  }

  .echo-wave__main {
    stroke: var(--signal);
    stroke-width: var(--wave-width, 1.5px);
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .echo-wave__echo {
    stroke: var(--signal);
    stroke-width: 1px;
    opacity: 0.4;
  }

  .echo-wave__ghost {
    stroke: var(--signal);
    stroke-width: 1px;
    opacity: 0.18;
  }
</style>
