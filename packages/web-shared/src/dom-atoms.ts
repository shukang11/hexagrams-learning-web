/**
 * 组件类名映射 —— `.astro` 组件与运行时脚本的**唯一共享真源**。
 *
 * 为什么需要这个文件：`Badge.astro` / `Button.astro` 在构建期拼类名，
 * 而 `/start` 预览与 `/result` 空态/错误态需要在**运行时**用 `innerHTML` 注入同样形态的
 * 徽章与按钮。`.astro` 组件在构建期就渲染完了，运行时够不着，于是脚本里出现了
 * 手写的 `"sa-badge sa-badge--secondary"` 字面量——同一套变体名散落两处，
 * 改一处忘一处即静默失配（类名有定义、样式不生效）。
 *
 * 本模块只做**纯字符串构造**：不碰 DOM、不 import 任何有副作用的模块，
 * 因此可被 `.astro`（构建期）与 `.ts`（运行时）同时安全引用。
 *
 * 与 `css-contract.test.ts` 的关系：该门禁要求类名以**完整静态字符串**出现。
 * 这里用模板拼接（`sa-badge--${variant}`）会让门禁看到残缺的 `sa-badge--`，
 * 故各变体的完整类名在此**逐条显式列出**，由本文件的表作为门禁可达性的锚点。
 */

/** 徽章变体。与 `components/Badge.astro` 的 `variant` 取值域必须一致。 */
export type BadgeVariant = "primary" | "secondary" | "accent" | "moving";

/** 徽章尺寸档。 */
export type BadgeSize = "sm" | "md";

/** 按钮变体。与 `components/Button.astro` 的 `variant` 取值域必须一致。 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

/** 按钮尺寸档。 */
export type ButtonSize = "sm" | "md" | "lg";

/** 变体 → 完整类名。显式列全，不做前缀插值（见文件头说明）。 */
const BADGE_VARIANT_CLASS: Record<BadgeVariant, string> = {
  primary: "sa-badge--primary",
  secondary: "sa-badge--secondary",
  accent: "sa-badge--accent",
  moving: "sa-badge--moving",
};

const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "sa-btn--primary",
  secondary: "sa-btn--secondary",
  ghost: "sa-btn--ghost",
  danger: "sa-btn--danger",
};

/** 徽章类名：`sa-badge` + 变体 + 可选尺寸。语义等同 `Badge.astro` 的 `classes`。 */
export function badgeClass(variant: BadgeVariant = "secondary", size: BadgeSize = "md"): string {
  return ["sa-badge", BADGE_VARIANT_CLASS[variant], size === "sm" ? "sa-badge--sm" : ""]
    .filter(Boolean)
    .join(" ");
}

/** 按钮类名：`sa-btn` + 变体 + 可选尺寸。语义等同 `Button.astro` 的 `classes`。 */
export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md"): string {
  return ["sa-btn", BUTTON_VARIANT_CLASS[variant], size !== "md" ? `sa-btn--${size}` : ""]
    .filter(Boolean)
    .join(" ");
}

/**
 * 转义要插入 HTML 文本位的字符串。
 *
 * 运行时用 `innerHTML` 拼结构时，任何来自数据的部分都必须过这里：
 * 当前调用点传的都是数字与本地常量（安全），但把口子封住的成本极低，
 * 而「今天安全」不等于「明天安全」——`changingLines` 这类数组一旦改为接受外部输入即成注入点。
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** 徽章 HTML 片段（运行时 `innerHTML` 用）。文案自动转义。 */
export function badgeHtml(text: string, variant: BadgeVariant = "secondary", size: BadgeSize = "md"): string {
  return `<span class="${badgeClass(variant, size)}">${escapeHtml(text)}</span>`;
}

/** 按钮/链接 HTML 片段（运行时 `innerHTML` 用）。文案自动转义。 */
export function buttonHtml(
  text: string,
  options: { href: string; variant?: ButtonVariant; size?: ButtonSize } = { href: "#" },
): string {
  const classes = buttonClass(options.variant ?? "primary", options.size ?? "md");
  return `<a class="${classes}" href="${escapeHtml(options.href)}">${escapeHtml(text)}</a>`;
}
