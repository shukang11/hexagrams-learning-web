import { getHexagramById, listHexagramDetails } from "@hlw/data/detail";
import type { HexagramDetail, HexagramSummary } from "@hlw/core";
import { TRIGRAM_NATURE } from "./gua-index-data";

// 八卦三爻序列（下爻到上爻）：阳1，阴0
const TRIGRAM_BITS: Record<string, boolean[]> = {
  坤: [false, false, false],
  艮: [false, false, true],
  坎: [false, true, false],
  巽: [false, true, true],
  震: [true, false, false],
  离: [true, false, true],
  兑: [true, true, false],
  乾: [true, true, true]
};

export function getHexagramBitsFromSummary(summary: HexagramSummary): boolean[] {
  const lower = TRIGRAM_BITS[summary.lowerTrigram] || [true, true, true];
  const upper = TRIGRAM_BITS[summary.upperTrigram] || [true, true, true];
  return [...lower, ...upper];
}

// 提取六爻阴阳序列 (true 为阳 1，false 为阴 0)
// 根据爻辞名称判断：九为阳，六为阴
export function getHexagramBitsFromDetail(detail: HexagramDetail): boolean[] {
  const bits: boolean[] = [];
  // 仅取前 6 条爻
  for (let i = 0; i < 6; i++) {
    const text = detail.yaoci[i] || "";
    // 初九、九二、九三、九四、九五、上九 -> 阳
    // 初六、六二、六三、六四、六五、上六 -> 阴
    if (text.includes("九")) {
      bits.push(true);
    } else {
      bits.push(false);
    }
  }
  return bits;
}

// 缓存 bits 到 HexagramDetail 的映射
let bitsMap: Map<string, HexagramDetail> | null = null;

function ensureBitsMap() {
  if (!bitsMap) {
    bitsMap = new Map();
    const all = listHexagramDetails();
    for (const h of all) {
      const bits = getHexagramBitsFromDetail(h);
      const key = bits.map((b) => (b ? "1" : "0")).join("");
      bitsMap.set(key, h);
    }
  }
  return bitsMap;
}

export function findHexagramByBits(bits: boolean[]): HexagramDetail | null {
  const map = ensureBitsMap();
  const key = bits.map((b) => (b ? "1" : "0")).join("");
  return map.get(key) ?? null;
}

// 错卦：全爻变反（阴阳全变，对立面的视角）
// 错卦：全爻变反（阴阳全变，对立面的视角）
export function getCuoGua(detailOrId: HexagramDetail | number): HexagramDetail | null {
  const detail = typeof detailOrId === "number" ? getHexagramById(detailOrId) : detailOrId;
  if (!detail) return null;
  const bits = getHexagramBitsFromDetail(detail);
  const cuoBits = bits.map((b) => !b);
  return findHexagramByBits(cuoBits);
}

// 综卦：上下反转（颠倒视角看局势）
export function getZongGua(detailOrId: HexagramDetail | number): HexagramDetail | null {
  const detail = typeof detailOrId === "number" ? getHexagramById(detailOrId) : detailOrId;
  if (!detail) return null;
  const bits = getHexagramBitsFromDetail(detail);
  const zongBits = [...bits].reverse();
  return findHexagramByBits(zongBits);
}

// 互卦：由二三四爻组成下卦，三四五爻组成上卦（事态发展的内在核心机枢）
export function getHuGua(detailOrId: HexagramDetail | number): HexagramDetail | null {
  const detail = typeof detailOrId === "number" ? getHexagramById(detailOrId) : detailOrId;
  if (!detail) return null;
  const bits = getHexagramBitsFromDetail(detail);
  if (bits.length < 6) return null;
  // 索引 0..5 对应初爻到上爻
  // 下互卦：二(1)、三(2)、四(3)
  // 上互卦：三(2)、四(3)、五(4)
  const huBits = [bits[1], bits[2], bits[3], bits[2], bits[3], bits[4]];
  return findHexagramByBits(huBits);
}

// Unicode 六十四卦符号 (U+4DC0 ~ U+4DFF)
export function getHexagramUnicode(id: number): string {
  if (id < 1 || id > 64) return "䷀";
  return String.fromCodePoint(0x4dc0 + (id - 1));
}
