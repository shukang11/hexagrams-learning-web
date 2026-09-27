// 起卦模式 Tab 切换：面板显隐 + URL 深链同步。
import { byId } from "./dom";

/** 起卦模式 id；面板只有这四个，字面量集中在此。 */
export const ALL_MODES = ["coin", "manual", "number", "time"] as const;
export type CastMode = (typeof ALL_MODES)[number];

/** 切换到某个模式。`syncUrl=false` 用于首屏按 URL 落位（避免把默认值又写回 URL）。 */
export function switchTab(mode: CastMode, onEnter?: (mode: CastMode) => void, syncUrl = true): void {
  for (const m of ALL_MODES) {
    const tab = byId(`tab-${m}`);
    const panel = byId(`panel-${m}`);
    const active = m === mode;
    tab?.classList.toggle("active", active);
    tab?.setAttribute("aria-selected", String(active));
    // roving tabIndex：整个 tablist 在 Tab 键序列中只占一个停留点，
    // 组内移动交给左右方向键（WAI-ARIA Tabs 模式）。
    if (tab) tab.tabIndex = active ? 0 : -1;
    if (panel) panel.hidden = !active;
  }
  onEnter?.(mode);
  if (syncUrl) syncModeToUrl(mode);
}

/** 把当前模式同步进 URL（只改 mode，保留 q），使刷新与转发能落回同一模式。 */
function syncModeToUrl(mode: CastMode): void {
  const url = new URL(window.location.href);
  url.searchParams.set("mode", mode);
  window.history.replaceState(null, "", url);
}

/** 深链 /start?mode=number|time|manual|coin；缺失或非法值回落到铜钱模式。 */
export function modeFromUrl(): CastMode {
  const raw = new URLSearchParams(window.location.search).get("mode") ?? "";
  return (ALL_MODES as readonly string[]).includes(raw) ? (raw as CastMode) : "coin";
}

/** 绑定四个 Tab 按钮与左右方向键。 */
export function initTabs(onEnter?: (mode: CastMode) => void): void {
  for (const mode of ALL_MODES) {
    byId(`tab-${mode}`)?.addEventListener("click", () => switchTab(mode, onEnter));
  }

  // 左右方向键在四个模式间循环移动（WAI-ARIA Tabs 模式）
  document.querySelector('.cast-tabs-nav[role="tablist"]')?.addEventListener("keydown", (e) => {
    const ev = e as KeyboardEvent;
    if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
    const i = ALL_MODES.indexOf(modeFromUrl());
    const next =
      ev.key === "ArrowRight"
        ? ALL_MODES[(i + 1) % ALL_MODES.length]
        : ALL_MODES[(i - 1 + ALL_MODES.length) % ALL_MODES.length];
    byId(`tab-${next}`)?.focus();
    switchTab(next, onEnter);
    ev.preventDefault();
  });

  // 深链：/start?mode=number|time 直接落在对应模式；后续点击由 switchTab 同步 URL
  switchTab(modeFromUrl(), onEnter, false);
}
