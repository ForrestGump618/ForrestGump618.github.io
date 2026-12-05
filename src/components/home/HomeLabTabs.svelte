<script lang="ts">
  import AuroraCanvas from "@/components/home/AuroraCanvas.svelte";
  import ReactionTest from "@/components/home/ReactionTest.svelte";
  import StatSimulator from "@/components/home/StatSimulator.svelte";
  import DropoutLab from "@/components/home/DropoutLab.svelte";

  let activeTab = $state<"play" | "science">("play");
</script>

<div class="lab-head">
  <div>
    <h2 class="lab-head__title" id="lab-heading">实验室</h2>
    <p class="lab-head__sub">
      {activeTab === "play"
        ? "一点可玩的小交互：粒子随指针流动，反射弧测一测。"
        : "把统计检验效能与神经网络 Dropout 做成可调参数的直觉实验。"}
    </p>
  </div>
  <div class="lab-tabs" role="tablist" aria-label="实验室分类">
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === "play"}
      class="lab-tab"
      class:is-active={activeTab === "play"}
      onclick={() => (activeTab = "play")}
    >
      趣味交互
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === "science"}
      class="lab-tab"
      class:is-active={activeTab === "science"}
      onclick={() => (activeTab = "science")}
    >
      科研直觉
    </button>
  </div>
</div>

{#if activeTab === "play"}
  <div class="lab-grid" role="tabpanel">
    <article class="lab-card glass glass--interactive">
      <h3 class="lab-card__title">光晕粒子</h3>
      <AuroraCanvas />
      <p class="lab-card__hint">移动指针扰动星轨粒子，右下角可暂停。</p>
    </article>
    <article class="lab-card glass glass--interactive">
      <h3 class="lab-card__title">反应速度</h3>
      <ReactionTest />
      <p class="lab-card__hint">成绩保存在本机，随时再来一次。</p>
    </article>
  </div>
{:else}
  <div class="lab-grid" role="tabpanel">
    <article class="lab-card glass">
      <div class="lab-card__row">
        <h3 class="lab-card__title">假设检验与统计效能</h3>
        <a class="lab-card__link" href="/posts/常见的随机变量分布/">相关笔记 →</a>
      </div>
      <StatSimulator />
    </article>
    <article class="lab-card glass">
      <div class="lab-card__row">
        <h3 class="lab-card__title">Dropout 随机失活</h3>
        <a class="lab-card__link" href="/posts/深度学习笔记六暂退法/">相关笔记 →</a>
      </div>
      <DropoutLab />
    </article>
  </div>
{/if}
