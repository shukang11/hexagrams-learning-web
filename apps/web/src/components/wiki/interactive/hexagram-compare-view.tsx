import { idToBits } from "@hlw/core";
import { HexagramView } from "./hexagram-view";

interface HexagramCompareViewProps {
  /** 本卦：卦序（1..64）。与 primaryLines 二选一。 */
  primaryId?: number | string;
  /** 变卦：卦序（1..64）。与 changedLines 二选一。 */
  changedId?: number | string;
  /** 本卦爻画（如 "111111" 或 [1,1,1,1,1,1]）。优先于 primaryId。 */
  primaryLines?: string | number[];
  /** 变卦爻画。优先于 changedId。 */
  changedLines?: string | number[];
  primaryTitle?: string;
  changedTitle?: string;
  /** 动爻位（1..6）。省略时按本变卦差异自动推导。 */
  moving?: number[];
  /** 说明文字。`note` 为其别名。 */
  desc?: string;
  note?: string;
}

/** 爻画归一为 6 位 0/1 数组；无法解析时返回 null。 */
function toBits(value: string | number[] | undefined): number[] | null {
  if (!value) return null;
  const arr = typeof value === "string" ? value.split("").map((c) => (c === "1" ? 1 : 0)) : value.map((n) => (n ? 1 : 0));
  return arr.length === 6 ? arr : null;
}

/** 卦序 → bits；越界或非整数返回 null（`idToBits` 会抛错，不能直接调）。 */
function idToBitsSafe(id: number | string | undefined): number[] | null {
  const n = Number(id);
  return Number.isInteger(n) && n >= 1 && n <= 64 ? idToBits(n) : null;
}

/**
 * 本卦 ⇄ 变卦对比板。
 *
 * 两种写法等价，取其一即可（见 docs/topics/learning-path/lesson-format.md 的免 import 组件约定）：
 *   <HexagramCompare primaryId={1} changedId={44} />
 *   <HexagramCompare primaryLines="111111" changedLines="110110" />
 * 两者都缺时回落到乾 ⇄ 坤，保证页面不崩。
 */
export function HexagramCompareView({
  primaryId,
  changedId,
  primaryLines,
  changedLines,
  primaryTitle,
  changedTitle,
  moving,
  desc,
  note,
}: HexagramCompareViewProps) {
  const pBits = toBits(primaryLines) ?? idToBitsSafe(primaryId) ?? [1, 1, 1, 1, 1, 1];
  const cBits = toBits(changedLines) ?? idToBitsSafe(changedId) ?? [0, 0, 0, 0, 0, 0];

  // 动爻：显式传入优先，否则按本变差异推导。
  const derived: number[] = [];
  pBits.forEach((b, i) => {
    if (b !== cBits[i]) derived.push(i + 1);
  });
  const movingPositions = moving && moving.length > 0 ? moving : derived;
  const caption = note ?? desc;

  return (
    <div className="hexagram-compare-wrap">
      <HexagramView lines={pBits} caption={primaryTitle} moving={movingPositions} />
      <span aria-hidden="true">➔</span>
      <HexagramView lines={cBits} caption={changedTitle} />
      {caption && <p className="compare-note">{caption}</p>}
    </div>
  );
}
