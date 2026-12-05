import { defineMdastPlugin, type MdastPluginDefinition } from "satteri";

/**
 * katex（satteri 版）：
 * 将 math/inlineMath 节点通过 KaTeX 渲染为 mdast html 节点（{ type: "html", value }），
 * 避免 rawHtml 被重新按块级解析导致行内公式拆段。
 *
 * 等价于 remark 管线中的 remark-math + rehype-katex 组合
 * 需要 features.math: true 在 satteri 配置中开启解析
 */
export interface KatexOptions {
  /** KaTeX 渲染出错时是否抛出异常（默认 false，渲染为错误提示） */
  throwOnError?: boolean;
}

export default function katex(options: KatexOptions = {}): MdastPluginDefinition {
  const throwOnError = options.throwOnError ?? false;

  async function render(value: string, displayMode: boolean): Promise<string> {
    const katexLib = (await import("katex")).default;
    try {
      const rendered = katexLib.renderToString(value, { displayMode, throwOnError });
      if (displayMode) {
        return rendered.replace(
          '<span class="katex-display">',
          '<span class="katex-display" tabindex="0">',
        );
      }
      return rendered;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return `<span class="katex-error">${message}</span>`;
    }
  }

  return defineMdastPlugin({
    name: "katex",
    async math(node) {
      return { type: "html", value: await render(node.value, true) };
    },
    async inlineMath(node) {
      return { type: "html", value: await render(node.value, false) };
    },
  });
}
