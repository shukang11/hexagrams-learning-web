/** 起卦模式 id；面板只有这四个，字面量集中在此。 */
export const ALL_MODES = ["coin", "manual", "number", "time"] as const;
export type CastMode = (typeof ALL_MODES)[number];

export function parseCastMode(raw: string | null | undefined): CastMode {
  const v = raw ?? "";
  return (ALL_MODES as readonly string[]).includes(v) ? (v as CastMode) : "coin";
}

/** 深链 /start?mode=…；缺失或非法值回落到铜钱模式。 */
export function modeFromUrl(): CastMode {
  if (typeof window === "undefined") return "coin";
  return parseCastMode(new URLSearchParams(window.location.search).get("mode"));
}

/** 把当前模式同步进 URL（只改 mode，保留 q）。 */
export function syncModeToUrl(mode: CastMode): void {
  const url = new URL(window.location.href);
  url.searchParams.set("mode", mode);
  window.history.replaceState(null, "", url);
}

export const CAST_TAB_LABELS: Record<
  CastMode,
  { icon: string; title: string; subtitle: string }
> = {
  coin: {
    icon: "🪙",
    title: "铜钱摇卦 (三钱法)",
    subtitle: "模拟传统铜钱摇掷，体验六次掷币成卦",
  },
  manual: {
    icon: "✍️",
    title: "手动排爻 (指定六爻)",
    subtitle: "已有铜钱、蓍草或梅花起卦结果，直接排爻",
  },
  number: {
    icon: "🔢",
    title: "数字起卦 (二数法)",
    subtitle: "心中默念两数，先天卦数化为卦象",
  },
  time: {
    icon: "⏱️",
    title: "时间起卦 (梅花)",
    subtitle: "依当下农历年月日时数理，一键成象",
  },
};
