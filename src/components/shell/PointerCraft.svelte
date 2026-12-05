<script lang="ts">
  import { onMount } from "svelte";

  onMount(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function spawnClickRing(event: PointerEvent) {
      if (event.button !== 0) return;
      if (!finePointer.matches || reducedMotion.matches) return;
      if (event.pointerType === "touch") return;

      const ring = document.createElement("span");
      ring.className = "pointer-click-ring";
      ring.setAttribute("aria-hidden", "true");
      ring.style.setProperty("--cx", `${event.clientX}px`);
      ring.style.setProperty("--cy", `${event.clientY}px`);
      document.body.append(ring);

      const cleanup = () => ring.remove();
      ring.addEventListener("animationend", cleanup, { once: true });
      setTimeout(cleanup, 420);
    }

    document.addEventListener("pointerdown", spawnClickRing, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", spawnClickRing);
    };
  });
</script>
