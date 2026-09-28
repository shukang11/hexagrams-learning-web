/**
 * 提示条（toast）—— 全站唯一的瞬时反馈出口。
 *
 * 由来：`/result` 与 `/history` 各有一份逐字相同的 `showToast`（2500ms + `.show` 类切换），
 * CSS 也有两份 `.toast-msg`（`/result` 那份的注释自己写着「对齐 /history 的 toast 交互」）。
 * `/history` 归档后只剩一个消费者，但该页计划重新设计后恢复，届时即为第二份拷贝复活。
 * 故在此收敛为唯一实现。
 *
 * 契约：
 *   - 容器由 `components/Toast.astro` 渲染（`#toast`），样式在 `styles/components.css`；
 *   - 容器缺失时静默返回（页面可能未挂载提示条），不抛错、不阻断主流程；
 *   - 文案规范遵循 DESIGN.md §4.2 / §4.3：先说发生了什么，完成提示不加「成功」。
 */

/** 提示条停留时长。两份历史实现均为 2500ms，此值不得随意改动（属观感契约）。 */
export const TOAST_DURATION_MS = 2500;

/** 容器 id。与 `components/Toast.astro` 的 `id` 必须一致。 */
export const TOAST_ELEMENT_ID = "toast";

let hideTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * 显示一条提示。重复调用会重置计时（后一条覆盖前一条，而不是排队）。
 *
 * 每次调用现查元素（而非模块加载时查一次）：脚本可能早于容器挂载执行。
 */
export function showToast(text: string): void {
  const el = document.getElementById(TOAST_ELEMENT_ID);
  if (!el) return;

  el.textContent = text;
  el.classList.add("show");

  // 重置计时：连续两次提示不会出现「前一条的 timer 提前收走后一条」。
  if (hideTimer !== null) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    el.classList.remove("show");
    hideTimer = null;
  }, TOAST_DURATION_MS);
}
