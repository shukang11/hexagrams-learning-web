// apps/web/src/lib/hexagram-relations.ts
//
// 卦关系的**取数适配层**：把 core 的纯算法结果（卦序 id）解析成 data 层的
// `HexagramDetail`，供页面直接渲染。
//
// 关系判定（错/综/互）与六爻阴阳一律由 @hlw/core 推导，本文件不重算象数，
// 也不持有任何八卦/爻位对照表。契约：docs/topics/knowledge-model/hexagram-dimensions.md
// 「严禁手工重复搬运八卦象数与生克常数」。

import { cuoGuaId, huGuaId, idToBaseLines, linesToBits, zongGuaId, type HexagramDetail } from "@hlw/core";
import { getHexagramById } from "@hlw/data/detail";

/** 由卦序取六爻阴阳（true = 阳，初爻在前）。 */
export function getHexagramBits(id: number): boolean[] {
  return linesToBits(idToBaseLines(id)).map((bit) => bit === 1);
}

/** 错卦（变卦）：六爻阴阳全部取反。 */
export function getCuoGua(id: number): HexagramDetail | null {
  return getHexagramById(cuoGuaId(id));
}

/** 综卦（覆卦）：六爻整体上下倒转。 */
export function getZongGua(id: number): HexagramDetail | null {
  return getHexagramById(zongGuaId(id));
}

/** 互卦（互体）：二三四爻为下互、三四五爻为上互，交错成卦，主事态中程内核。 */
export function getHuGua(id: number): HexagramDetail | null {
  return getHexagramById(huGuaId(id));
}
