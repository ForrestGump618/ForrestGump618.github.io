/**
 * 渲染层剥离内联文本颜色：作者手写 style="color:…" 在暗色主题下会不可读，
 * 文本颜色交还给主题令牌；背景色与字号等其余声明保留。
 * 同时保护 <code-block> 与 <pre> 代码块，避免误伤 Shiki 浅色语法高亮色值。
 */
const PROTECTED_CODE_BLOCK_RE = /(<code-block\b[\s\S]*?<\/code-block>|<pre\b[\s\S]*?<\/pre>)/gi;
const STYLE_ATTR_PATTERN = /\sstyle\s*=\s*(["'])(?<style>.*?)\1/gi;
const COLOR_DECL_PATTERN = /(^|;)\s*color\s*:[^;]*/gi;

function stripColorsInFragment(fragment: string): string {
  return fragment.replace(STYLE_ATTR_PATTERN, (_match, _quote: string, style: string) => {
    const cleaned = style
      .replace(COLOR_DECL_PATTERN, "")
      .replace(/;\s*;/g, ";")
      .replace(/^\s*;\s*/, "")
      .replace(/\s*;\s*$/, "")
      .trim();
    return cleaned.length > 0 ? ` style="${cleaned}"` : "";
  });
}

export function stripInlineTextColors(html: string): string {
  return html
    .split(PROTECTED_CODE_BLOCK_RE)
    .map((segment, index) => (index % 2 === 1 ? segment : stripColorsInFragment(segment)))
    .join("");
}
