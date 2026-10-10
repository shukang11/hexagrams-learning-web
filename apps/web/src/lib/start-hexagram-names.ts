import { listHexagrams } from "@hlw/data/summary";

const summaryMap = new Map(listHexagrams().map((h) => [h.id, h.name]));

export function hexagramNameOf(id: number): string {
  return summaryMap.get(id) ?? `第${id}卦`;
}
