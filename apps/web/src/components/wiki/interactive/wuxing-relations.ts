export const WUXING = ["木", "火", "土", "金", "水"] as const;

export type WuxingName = (typeof WUXING)[number];

export interface WuxingRelation {
  name: WuxingName;
  sheng: WuxingName;
  ke: WuxingName;
  shengBy: WuxingName;
  keBy: WuxingName;
}

function at(index: number): WuxingName {
  const n = WUXING.length;
  return WUXING[((index % n) + n) % n]!;
}

/** 生：下一位；克：隔一位。 */
export function relationOf(name: WuxingName): WuxingRelation {
  const i = WUXING.indexOf(name);
  return {
    name,
    sheng: at(i + 1),
    ke: at(i + 2),
    shengBy: at(i - 1),
    keBy: at(i - 2),
  };
}

export const SHENG_EDGES: [WuxingName, WuxingName][] = WUXING.map((name, i) => [name, at(i + 1)]);
export const KE_EDGES: [WuxingName, WuxingName][] = WUXING.map((name, i) => [name, at(i + 2)]);
