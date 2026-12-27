import { createHash } from "node:crypto";
import { toReadableText } from "./readingStats";
import cohorts from "../../data/cohorts.json";

type Meta = {
  title: string;
  draft?: boolean;
  encrypted?: boolean;
  password?: string;
  atlas?: boolean;
  kind?: string;
  description?: string;
  summaryFromDescription?: boolean;
};
export function summarySource(data: Meta, body: string) {
  if (data.draft || data.encrypted || data.password) return null;
  const article = data.summaryFromDescription ? data.description || "" : body;
  const cleaned = toReadableText(
    article.replace(/<!--[\s\S]*?-->|<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, " "),
  )
    .replace(/https?:\/\/\S+|(?:sk-|ghp_)[a-z0-9_-]{16,}|[\w.+-]+@[\w.-]+\.\w+|&(?:#?\w+);/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;
  const text = [data.title, data.kind, cleaned, data.atlas ? JSON.stringify(cohorts) : ""].join(
    "\n",
  );
  const hash = createHash("sha256").update(text).digest("hex");
  return {
    hash,
    text:
      text.length <= 24000
        ? text
        : Array.from({ length: 8 }, (_, i) => {
            const n = Math.floor((i * (text.length - 3000)) / 7);
            return text.slice(n, n + 3000);
          }).join("\n…\n"),
  };
}
