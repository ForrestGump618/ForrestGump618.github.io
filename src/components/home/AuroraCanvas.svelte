<script lang="ts">
  import { onMount } from "svelte";

  interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    hue: number;
    alpha: number;
    phase: number;
  }

  const HUES = [262, 295, 200];

  let canvas = $state<HTMLCanvasElement>();
  let running = $state(true);
  let hydrated = $state(false);
  let toggleHandler: (() => void) | null = null;

  onMount(() => {
    hydrated = true;
    const element = canvas;
    if (!element) {
      return;
    }

    const ctx = element.getContext("2d");
    if (!ctx) {
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let frame = 0;
    let inView = true;
    let tick = 0;
    const pointer = { x: 0, y: 0, active: false };

    const seed = () => {
      const count = Math.max(24, Math.min(70, Math.round((width * height) / 11000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: 1 + Math.random() * 1.8,
        hue: HUES[Math.floor(Math.random() * HUES.length)],
        alpha: 0.3 + Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const resize = () => {
      const rect = element.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      element.width = Math.max(1, Math.round(width * dpr));
      element.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduced || !running) {
        draw();
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.dataset.theme === "dark";
      ctx.globalCompositeOperation = isDark ? "lighter" : "source-over";

      // 邻近粒子极细连线，让浅色与深色模式都具秩序感与精致度
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 78) {
            const lineAlpha = (1 - dist / 78) * (isDark ? 0.18 : 0.14);
            ctx.strokeStyle = isDark
              ? `rgba(122, 174, 255, ${lineAlpha})`
              : `rgba(37, 87, 184, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const particle of particles) {
        const twinkle = reduced ? 1 : 0.78 + 0.22 * Math.sin(tick / 40 + particle.phase);
        const lightness = isDark ? 0.72 : 0.52;
        const alphaScale = isDark ? 1.1 : 1.25;
        ctx.fillStyle = `oklch(${lightness} 0.15 ${particle.hue} / ${Math.min(0.85, particle.alpha * alphaScale * twinkle)})`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.r + 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";
    };

    const step = () => {
      tick += 1;
      for (const particle of particles) {
        if (pointer.active) {
          const dx = pointer.x - particle.x;
          const dy = pointer.y - particle.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 140 && distance > 0.001) {
            const force = 0.02 * (1 - distance / 140);
            particle.vx += (dx / distance) * force;
            particle.vy += (dy / distance) * force;
          }
        }

        particle.vx *= 0.985;
        particle.vy *= 0.985;
        particle.x += particle.vx;
        particle.y += particle.vy;

        if (particle.x < -4) particle.x = width + 4;
        if (particle.x > width + 4) particle.x = -4;
        if (particle.y < -4) particle.y = height + 4;
        if (particle.y > height + 4) particle.y = -4;
      }

      draw();
    };

    const loop = () => {
      frame = 0;
      if (!running || !inView || document.hidden || reduced) {
        return;
      }

      step();
      frame = requestAnimationFrame(loop);
    };

    const start = () => {
      if (!frame && running && inView && !document.hidden && !reduced) {
        frame = requestAnimationFrame(loop);
      }
    };

    const stop = () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        if (inView) {
          start();
        } else {
          stop();
        }
      },
      { threshold: 0.05 },
    );

    resize();
    observer.observe(element);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (reduced) {
      running = false;
      draw();
    } else {
      start();
    }

    toggleHandler = () => {
      running = !running;
      if (running) {
        start();
      } else {
        stop();
        draw();
      }
    };

    return () => {
      stop();
      observer.disconnect();
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  });
</script>

<div class="aurora">
  <canvas bind:this={canvas} class="aurora__canvas" aria-hidden="true"></canvas>
  <button
    type="button"
    class="aurora__toggle"
    onclick={() => toggleHandler?.()}
    data-hydrated={hydrated ? "true" : undefined}
    aria-pressed={!running}
  >
    <span class={running ? "i-ri-pause-line" : "i-ri-play-line"} aria-hidden="true"></span>
    {running ? "暂停" : "继续"}
  </button>
</div>