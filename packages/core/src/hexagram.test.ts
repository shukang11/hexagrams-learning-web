import { describe, expect, test } from "bun:test";
import {
  bitsToId,
  idToBaseLines,
  idToBits,
  linesToHexagramId,
  linesToTrigrams,
  changedHexagramId,
  lineTitle,
  linePosName,
  isLineDangWei,
  isLineZhong,
  isLineZhongZheng,
  isYangLine,
  isYinLine,
  isMovingLine,
  changedLineValue,
  hexagramSymbol
} from "./hexagram";
import type { LinePos, LineValue } from "./types";
import { WENWANG_BITS, WENWANG_TAG_TO_ID } from "./wenwang-bits";
import { castManual } from "./casting";

describe("文王卦序编码（与 data 契约对齐）", () => {
  test("WENWANG_BITS 有 64 项且每项 6 bits", () => {
    expect(WENWANG_BITS).toHaveLength(64);
    WENWANG_BITS.forEach((bits) => expect(bits).toHaveLength(6));
  });

  test("WENWANG_TAG_TO_ID 覆盖 64 个上下卦组合", () => {
    expect(Object.keys(WENWANG_TAG_TO_ID)).toHaveLength(64);
  });

  test("id ↔ bits 往返一致（64 卦全量）", () => {
    for (let id = 1; id <= 64; id++) {
      const bits = idToBits(id);
      expect(bitsToId(bits), `id=${id} 往返失败`).toBe(id);
    }
  });

  test("关键卦抽查：乾=1 坤=2 屯=3 鼎=50 泰=11", () => {
    expect(linesToHexagramId([7, 7, 7, 7, 7, 7])).toBe(1); // 乾
    expect(linesToHexagramId([8, 8, 8, 8, 8, 8])).toBe(2); // 坤
    expect(linesToHexagramId([7, 8, 8, 8, 7, 8])).toBe(3); // 屯（震下坎上）
    expect(linesToHexagramId([8, 7, 7, 7, 8, 7])).toBe(50); // 鼎（巽下离上）
    expect(linesToHexagramId([7, 7, 7, 8, 8, 8])).toBe(11); // 泰（乾下坤上）
  });

  test("爻线 → 上下卦 → id 与文王卦序表一致", () => {
    for (let id = 1; id <= 64; id++) {
      const lines = idToBaseLines(id);
      const { lower, upper } = linesToTrigrams(lines);
      const tag = `${upper}${lower}`;
      expect(WENWANG_TAG_TO_ID[tag], `id=${id} ${tag} 不在表内`).toBe(id);
    }
  });
});

describe("爻题（lineTitle）", () => {
  const ALL_POS: LinePos[] = [1, 2, 3, 4, 5, 6];

  test("六爻爻题全量：初九/九二/九三/九四/九五/上九 与 初六/六二/六三/六四/六五/上六", () => {
    expect(ALL_POS.map((pos) => lineTitle(7, pos))).toEqual(["初九", "九二", "九三", "九四", "九五", "上九"]);
    expect(ALL_POS.map((pos) => lineTitle(8, pos))).toEqual(["初六", "六二", "六三", "六四", "六五", "上六"]);
  });

  test("老少不分：爻题只取阴阳（6/8 → 六，7/9 → 九）", () => {
    for (const pos of ALL_POS) {
      expect(lineTitle(6, pos)).toBe(lineTitle(8, pos));
      expect(lineTitle(7, pos)).toBe(lineTitle(9, pos));
      expect(lineTitle(7, pos)).not.toBe(lineTitle(8, pos));
    }
  });

  test("初爻与上爻的位置字前置，中间四爻后置（写反会得到「九初」「六上」）", () => {
    expect([lineTitle(7, 1), lineTitle(8, 1)]).toEqual(["初九", "初六"]);
    expect([lineTitle(7, 6), lineTitle(8, 6)]).toEqual(["上九", "上六"]);
    for (const pos of [2, 3, 4, 5] as LinePos[]) {
      expect(lineTitle(7, pos).startsWith("九")).toBe(true);
      expect(lineTitle(8, pos).startsWith("六")).toBe(true);
    }
  });

  test("12 个爻题互不相同（防位置字排错导致重名）", () => {
    const all = ([7, 8] as LineValue[]).flatMap((value) => ALL_POS.map((pos) => lineTitle(value, pos)));
    expect(new Set(all).size).toBe(12);
  });
});

describe("爻位名与当位（linePosName / isLineDangWei）", () => {
  const ALL_POS: LinePos[] = [1, 2, 3, 4, 5, 6];

  test("爻位名：初爻 / 二爻 / … / 上爻", () => {
    expect(ALL_POS.map(linePosName)).toEqual(["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"]);
  });

  test("当位（得正）：阳居奇位、阴居偶位", () => {
    expect(ALL_POS.map((pos) => isLineDangWei(7, pos))).toEqual([true, false, true, false, true, false]);
    expect(ALL_POS.map((pos) => isLineDangWei(8, pos))).toEqual([false, true, false, true, false, true]);
  });

  test("老少不影响当位判定（6 同 8、9 同 7）", () => {
    for (const pos of ALL_POS) {
      expect(isLineDangWei(9, pos)).toBe(isLineDangWei(7, pos));
      expect(isLineDangWei(6, pos)).toBe(isLineDangWei(8, pos));
    }
  });
});

describe("居中与中正（isLineZhong / isLineZhongZheng）", () => {
  test("乾：居中只在二五，得正是阳居奇位", () => {
    const lines = idToBaseLines(1);
    expect(lines).toEqual([7, 7, 7, 7, 7, 7]);
    expect(lines.map((_, index) => isLineZhong((index + 1) as LinePos))).toEqual([
      false,
      true,
      false,
      false,
      true,
      false,
    ]);
    expect(lines.map((value, index) => isLineDangWei(value, (index + 1) as LinePos))).toEqual([
      true,
      false,
      true,
      false,
      true,
      false,
    ]);
    expect(lines.map((value, index) => isLineZhongZheng(value, (index + 1) as LinePos))).toEqual([
      false,
      false,
      false,
      false,
      true,
      false,
    ]);
  });

  test("坤：居中只在二五，得正是阴居偶位", () => {
    const lines = idToBaseLines(2);
    expect(lines).toEqual([8, 8, 8, 8, 8, 8]);
    expect(lines.map((_, index) => isLineZhong((index + 1) as LinePos))).toEqual([
      false,
      true,
      false,
      false,
      true,
      false,
    ]);
    expect(lines.map((value, index) => isLineDangWei(value, (index + 1) as LinePos))).toEqual([
      false,
      true,
      false,
      true,
      false,
      true,
    ]);
    expect(lines.map((value, index) => isLineZhongZheng(value, (index + 1) as LinePos))).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  test("初位不是居中，爻值 6、7、8、9 都不改变这一点", () => {
    for (const value of [6, 7, 8, 9] as const) {
      expect(isLineZhong(1), `爻值 ${value}`).toBe(false);
    }
  });

  test("九五、六二得正且中正；七二、八五居中不得正；初九得正不居中", () => {
    expect(isLineDangWei(9, 5)).toBe(true);
    expect(isLineDangWei(6, 2)).toBe(true);
    expect(isLineZhongZheng(9, 5)).toBe(true);
    expect(isLineZhongZheng(6, 2)).toBe(true);
    expect(isLineZhongZheng(7, 2)).toBe(false);
    expect(isLineZhongZheng(8, 5)).toBe(false);
    expect(isLineZhongZheng(9, 1)).toBe(false);
  });
});

describe("爻值语义（isYangLine / isYinLine / isMovingLine / changedLineValue）", () => {
  const ALL_VALUES: LineValue[] = [6, 7, 8, 9];

  test("阴阳判定全量：7/9 为阳，6/8 为阴，且每个值恰属一方", () => {
    expect(ALL_VALUES.map(isYangLine)).toEqual([false, true, false, true]);
    expect(ALL_VALUES.map(isYinLine)).toEqual([true, false, true, false]);
    for (const value of ALL_VALUES) {
      expect(isYangLine(value), `爻值 ${value} 阴阳判定互斥性失败`).toBe(!isYinLine(value));
    }
  });

  test("老少不影响阴阳：6 同 8、9 同 7（与 lineTitle / isLineDangWei 同一口径）", () => {
    expect(isYangLine(9)).toBe(isYangLine(7));
    expect(isYinLine(6)).toBe(isYinLine(8));
  });

  test("动爻判定：只有 6 / 9 动（老变少不变）", () => {
    expect(ALL_VALUES.map(isMovingLine)).toEqual([true, false, false, true]);
  });

  test("阴阳与动不动正交：老阳与少阳同为阳但只有老阳动", () => {
    expect(isYangLine(7) && isYangLine(9)).toBe(true);
    expect(isMovingLine(7)).toBe(false);
    expect(isMovingLine(9)).toBe(true);
  });

  test("变卦爻值：老阳 9→7、老阴 6→8，静爻原样返回", () => {
    expect(ALL_VALUES.map(changedLineValue)).toEqual([7, 7, 8, 8]);
  });

  test("变卦只由动爻驱动：动爻阴阳翻转，静爻原样", () => {
    for (const value of ALL_VALUES) {
      const changed = changedLineValue(value);
      if (isMovingLine(value)) {
        // 动爻：阴阳必须翻转
        expect(isYangLine(changed), `动爻 ${value} 变卦后阴阳未翻转`).toBe(!isYangLine(value));
      } else {
        // 静爻：原值返回（不是「翻转后看上去一样」，而是确实没动）
        expect(changed, `静爻 ${value} 不应改变`).toBe(value);
      }
    }
  });

  test("changedLineValue 与 changedHexagramId 口径一致（爻值翻转 = bits 翻转）", () => {
    // 逐爻两两组合，覆盖「有动爻 / 无动爻」两种情形。
    for (const value of ALL_VALUES) {
      const lines: LineValue[] = [value, 7, 8, 7, 8, value];
      const byValue = lines.map(changedLineValue);
      const moving = [1, 6].filter((pos) => isMovingLine(lines[pos - 1]!)) as LinePos[];
      expect(linesToHexagramId(byValue)).toBe(
        changedHexagramId(lines, moving),
      );
    }
  });
});

describe("卦符（hexagramSymbol）", () => {
  test("按文王卦序取 Unicode 卦符区 U+4DC0..U+4DFF", () => {
    expect(hexagramSymbol(1)).toBe("䷀"); // 乾
    expect(hexagramSymbol(2)).toBe("䷁"); // 坤
    expect(hexagramSymbol(50)).toBe("䷱"); // 鼎
    expect(hexagramSymbol(63)).toBe("䷾"); // 既济
    expect(hexagramSymbol(64)).toBe("䷿"); // 未济
    expect(hexagramSymbol(1).codePointAt(0)).toBe(0x4dc0);
    expect(hexagramSymbol(64).codePointAt(0)).toBe(0x4dff);
  });

  test("64 卦互不相同，非法卦序返回空串", () => {
    const all = [...Array(64)].map((_, i) => hexagramSymbol(i + 1));
    expect(new Set(all).size).toBe(64);
    for (const bad of [0, 65, -1, 1.5, Number.NaN]) {
      expect(hexagramSymbol(bad)).toBe("");
    }
  });
});

describe("变卦计算（文王卦序下）", () => {
  test("乾卦九二动 → 变同人？乾(111111) 二爻变阴 → 110111 上乾下离？→ id=13 同人", () => {
    const result = castManual([7, 9, 7, 7, 7, 7]); // 二爻为老阳(9)
    expect(result.primaryHexagramId).toBe(1); // 乾
    expect(result.changingLines).toEqual([2]);
    // 乾二爻变 → 同人（天火同人）
    expect(result.changedHexagramId).toBe(13);
  });

  test("坤卦上六动 → 变剥？坤(000000) 上爻变阳 → 100000 上艮下坤 → id=23 剥", () => {
    const result = castManual([8, 8, 8, 8, 8, 6]);
    expect(result.primaryHexagramId).toBe(2); // 坤
    expect(result.changingLines).toEqual([6]);
    expect(result.changedHexagramId).toBe(23); // 剥
  });

  test("鼎卦六五动 → 变姤（天风姤）", () => {
    // 鼎 = 巽下离上。静卦爻线：巽[8,7,7] + 离[7,8,7]；六五（pos 5）为老阴动
    const lines = [8, 7, 7, 7, 6, 7];
    expect(linesToHexagramId(lines)).toBe(50); // 鼎
    const result = castManual(lines);
    expect(result.changingLines).toEqual([5]);
    // 五爻 6(阴) 变阳 → 上卦 离→换阳？离[7,8,7] 五爻变 → [7,7,7]=乾、下卦巽 → 天风姤 id=44
    expect(result.changedHexagramId).toBe(44);
  });
});