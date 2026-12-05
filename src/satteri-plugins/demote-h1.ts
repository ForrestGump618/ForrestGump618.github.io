import { defineMdastPlugin, type MdastNode, type MdastPluginDefinition } from "satteri";

function hasH1Descendant(node: Readonly<MdastNode>): boolean {
  if (node.type === "heading" && node.depth === 1) return true;
  if ("children" in node && Array.isArray(node.children)) {
    for (const child of node.children) {
      if (hasH1Descendant(child as Readonly<MdastNode>)) return true;
    }
  }
  return false;
}

/**
 * demote-h1（satteri 版）：
 * 页面标题已占据唯一 <h1>；若文章正文使用 `#`（h1），将正文所有标题统一降一级（h1→h2 … h5→h6），
 * 保证单页单 <h1> 语义规范，并使 ArticleToc 与 headingAnchors 能完整收录顶层章节。
 */
export default function demoteH1(): MdastPluginDefinition {
  return defineMdastPlugin({
    name: "demote-h1",
    heading(node, ctx) {
      let shouldDemote = ctx.data.__demoteH1 as boolean | undefined;
      if (shouldDemote === undefined) {
        if (node.depth === 1) {
          shouldDemote = true;
        } else {
          let root: Readonly<MdastNode> = node;
          while (true) {
            const parent: Readonly<MdastNode> | undefined = ctx.parent(root);
            if (!parent) break;
            root = parent;
          }
          shouldDemote = hasH1Descendant(root);
        }
        ctx.data.__demoteH1 = shouldDemote;
      }

      if (!shouldDemote) return;
      if (node.depth >= 1 && node.depth < 6) {
        const nextDepth = (node.depth + 1) as 2 | 3 | 4 | 5 | 6;
        ctx.setProperty(node, "depth", nextDepth);
      }
    },
  });
}
