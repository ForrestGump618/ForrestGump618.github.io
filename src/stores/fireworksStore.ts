import { writable } from "svelte/store";

const STORAGE_KEY = "echo-fireworks";

function readInitial(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

/** 点击烟花开关：默认关闭，避免干扰科研/长文阅读；可在命令面板（Ctrl+K）按需开启 */
export const fireworksEnabled = writable(readInitial());

export function toggleFireworks() {
  fireworksEnabled.update((enabled) => {
    const next = !enabled;
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      /* 存储不可用时仅影响本次会话 */
    }
    window.dispatchEvent(new CustomEvent("echo:fireworks", { detail: next }));
    return next;
  });
}
