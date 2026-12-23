/**
 * 题目里出现的卦名（如「泰 · 坤上 乾下」）。
 *
 * 取 `@hlw/data` 的薄索引，不读单卦详情——答题卡只需要名字与上下卦。
 */
import { listHexagrams } from "@hlw/data/summary";

export function hexagramLabel(hexagramId: number): string {
  const found = listHexagrams().find((h) => h.id === hexagramId);
  if (!found) return `第 ${hexagramId} 卦`;
  return `${found.name} · ${found.upperTrigram}上 ${found.lowerTrigram}下`;
}
