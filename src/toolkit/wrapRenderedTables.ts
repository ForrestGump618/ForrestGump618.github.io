/**
 * 表格后处理：
 * - 非 figure/figcaption 内的 <table> 用 <div class="table-container" tabindex="0"> 包裹
 *   （支持键盘左右滚动，满足 WCAG scrollable-region-focusable）
 */
const TABLE_TAG_RE = /(<table(?:\s[^>]*)?>)([\s\S]*?)(<\/table>)/gi;

export function wrapRenderedTables(html: string): string {
  return html.replace(TABLE_TAG_RE, (_match, open, body, close) => {
    return `<div class="table-container" tabindex="0" aria-label="可横向滚动的数据表格">${open}${body}${close}</div>`;
  });
}
