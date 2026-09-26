import { bitsToId, idToBits } from "./hexagram";

/**
 * 对偶关系：《序卦传》「两两相耦，非覆即变」。
 *
 * - `覆`（综卦）：六爻整体上下倒转，初爻与上爻对调；
 * - `变`（错卦）：六爻阴阳全部取反。
 */
export type PairRelation = "覆" | "变";

function assertValidId(id: number): void {
  if (!Number.isInteger(id) || id < 1 || id > 64) {
    throw new Error(`卦序必须在 1..64，收到 ${id}`);
  }
}

function isValidId(id: number): boolean {
  return Number.isInteger(id) && id >= 1 && id <= 64;
}

/** 综卦（覆卦）：六爻整体上下倒转。乾、坤、坎、离、颐、中孚等上下对称卦的综卦是自身。 */
export function zongGuaId(id: number): number {
  assertValidId(id);
  return bitsToId([...idToBits(id)].reverse());
}

/** 错卦（变卦）：六爻阴阳全部取反。 */
export function cuoGuaId(id: number): number {
  assertValidId(id);
  return bitsToId(idToBits(id).map((bit) => (bit ? 0 : 1)));
}

/**
 * 互卦（互体）：由本卦二三四爻为下互、三四五爻为上互，交错成卦，
 * 主事态中程的内在机枢（与综、错并列的第三种关系）。
 *
 * 六爻阴阳相同或上下卦同体时，交错所得与原卦同体（如乾之互卦仍为乾）。
 */
export function huGuaId(id: number): number {
  assertValidId(id);
  const bits = idToBits(id);
  // 下互取 bits[1..3]（二三四爻），上互取 bits[2..4]（三四五爻）
  return bitsToId([bits[1]!, bits[2]!, bits[3]!, bits[2]!, bits[3]!, bits[4]!]);
}

/**
 * 判定两卦的对偶关系：互为综卦为「覆」，互为错卦为「变」，两者皆非返回 null。
 *
 * 少数卦对（如泰/否、既济/未济）同时互为综卦与错卦——它们满足「倒转后等于阴阳全反」。
 * 此时按《序卦传》「非覆即变」的优先序返回「覆」，不引入第三种状态。
 *
 * 传入非法卦序返回 null，不抛异常，便于视图层直接消费。
 */
export function pairRelationOf(firstId: number, secondId: number): PairRelation | null {
  if (!isValidId(firstId) || !isValidId(secondId)) return null;
  if (zongGuaId(firstId) === secondId) return "覆";
  if (cuoGuaId(firstId) === secondId) return "变";
  return null;
}

/** 覆/变的展示文案与释义。视图层直接取用，避免各页面各写一套措辞。 */
export const PAIR_RELATION_META: Record<PairRelation, { label: string; hint: string }> = {
  覆: {
    label: "互覆（综卦）",
    hint: "覆＝综卦：整卦上下倒转，初爻与上爻对调，两卦互为同一局势的翻转视角。"
  },
  变: {
    label: "互变（错卦）",
    hint: "变＝错卦：六爻阴阳全部取反，两卦互为同一问题的正反两极。"
  }
};
