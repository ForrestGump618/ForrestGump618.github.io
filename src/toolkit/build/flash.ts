import { z } from "astro/zod";

const failure = z.object({
  error: z.object({
    code: z.unknown().optional(),
    type: z.unknown().optional(),
    message: z.unknown().optional(),
  }),
});
const completion = z.object({
  choices: z.array(
    z.object({ finish_reason: z.string(), message: z.object({ content: z.string() }) }),
  ),
});

// 仅在静态生成脚本中导入。由调用方传入凭据，避免把环境变量编入浏览器代码。
const backupModel = "deepseek-v4.1-flash";
const depleted =
  /insufficient[ _-](?:quota|balance|credits?|funds)|(?:quota|credits?|balance)[ _-](?:exhausted|depleted|insufficient)|billing_hard_limit_reached|exceeded your current quota|余额不足|(?:额度|配额)(?:已)?(?:不足|耗尽|用完)/i;

async function noCredit(res: Response) {
  if (res.status === 402) return true;
  if (![400, 403, 429].includes(res.status)) return false;
  try {
    const { error } = failure.parse(await res.json());
    return [error?.code, error?.type, error?.message].some(
      (s) => typeof s === "string" && depleted.test(s),
    );
  } catch {
    return false;
  }
}

type Send = (url: string, options: RequestInit) => Promise<Response>;
export function createFlash(primary: string, backup: string, send: Send = fetch) {
  let useBackup = false;
  let stopped = false;
  async function complete(
    system: string,
    text: string,
    maxTokens: number,
    json = false,
  ): Promise<string> {
    if (!primary || stopped) throw new Error("AI service unavailable");
    // 每个并发请求记住发出时的服务。已在途的主服务 402 仍然可以重试一次。
    const secondary = useBackup;
    const token = secondary ? backup : primary;
    const res = await send(
      secondary
        ? "https://ciyuanweb.cn/v1/chat/completions"
        : "https://api.deepseek.com/chat/completions",
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(60000),
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: secondary ? backupModel : "deepseek-flash",
          thinking: { type: "disabled" },
          temperature: 0.15,
          max_tokens: maxTokens,
          ...(json ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: system },
            { role: "user", content: text },
          ],
        }),
      },
    );
    if (!res.ok) {
      if (await noCredit(res)) {
        if (!secondary && backup) {
          if (!useBackup) console.info("主服务额度耗尽，本次构建剩余请求使用备用 Flash");
          useBackup = true;
          return complete(system, text, maxTokens, json);
        }
        stopped = true;
      } else if ([401, 403].includes(res.status)) stopped = true;
      throw new Error("AI HTTP " + res.status);
    }
    const data = completion.parse(await res.json());
    const first = data.choices?.[0];
    const value = first?.message?.content;
    if (
      first?.finish_reason !== "stop" ||
      typeof value !== "string" ||
      value.includes(primary) ||
      (backup && value.includes(backup)) ||
      /sk-[a-z0-9_-]{16,}|ghp_/i.test(value)
    )
      throw new Error("Invalid AI output");
    return value.trim();
  }
  return {
    complete,
    get available() {
      return Boolean(primary) && !stopped;
    },
  };
}
