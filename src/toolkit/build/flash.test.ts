import { rejects } from "node:assert/strict";
import { describe, expect, it } from "bun:test";
import { createFlash } from "./flash";

const success = () =>
  Response.json({ choices: [{ finish_reason: "stop", message: { content: "完成" } }] });
describe("静态 Flash", () => {
  it("额度耗尽才切换，同批复用备用服务", async () => {
    const calls: string[] = [];
    const ai = createFlash("main-test", "backup-test", async (url, options) => {
      const main = new URL(url).hostname === "api.deepseek.com";
      if (typeof options.body !== "string") throw new Error("Missing JSON body");
      const body = JSON.parse(options.body);
      calls.push(body.model);
      expect(options.redirect).toBe("error");
      expect(new Headers(options.headers).get("Authorization")).toBe(
        main ? "Bearer main-test" : "Bearer backup-test",
      );
      expect(body.messages[1].content).toBe("题名");
      return main
        ? Response.json({ error: { code: "insufficient_quota" } }, { status: 429 })
        : success();
    });
    expect(await ai.complete("翻译", "题名", 120)).toBe("完成");
    await ai.complete("翻译", "题名", 120);
    expect(calls).toEqual(["deepseek-flash", "deepseek-v4.1-flash", "deepseek-v4.1-flash"]);
  });
  it("并发请求遇到 402 均可重试，备用额度耗尽停止", async () => {
    let count = 0;
    const ai = createFlash("main-test", "backup-test", async () => {
      count++;
      return count <= 2 || count > 4 ? new Response(null, { status: 402 }) : success();
    });
    expect(await Promise.all([ai.complete("", "", 1), ai.complete("", "", 1)])).toEqual([
      "完成",
      "完成",
    ]);
    await rejects(ai.complete("", "", 1));
    expect(ai.available).toBe(false);
    expect(count).toBe(5);
  });
  it.each([400, 401, 403, 429, 503])("普通错误 %i 不换服务", async (status) => {
    let count = 0;
    const ai = createFlash("main-test", "backup-test", async () => {
      count++;
      return Response.json({ error: { code: "rate_limit_exceeded" } }, { status });
    });
    await rejects(ai.complete("", "", 1));
    expect(count).toBe(1);
  });
  it("没有主密钥不动用备用，响应不可带出凭据", async () => {
    const ai = createFlash("", "backup-test", async () => success());
    await rejects(ai.complete("", "", 1));
    const echo = createFlash("main-test", "完成", async () => success());
    await rejects(echo.complete("", "", 1));
  });
});
