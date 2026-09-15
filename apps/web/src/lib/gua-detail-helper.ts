/**
 * 单卦详情页专属辅助函数库：负责象传解析、六爻元数据结构化、八宫与辟卦归属推导
 */
import { listHexagrams } from "@hlw/data";
import { getHexagramBitsFromSummary } from "./hexagram-relations";
import { PALACE_INFOS, TRIGRAM_PALACES, PALACE_RANKS, XIAO_XI_GUA } from "./gua-index-data";

export interface ParsedXiang {
  daxiang: string;
  xiaoxiang: Record<number, string>; // pos (1..6) -> xiaoxiang text
}

/**
 * 轻量 64 卦查表项（用于浏览器端快速反查变卦）
 */
export interface MiniHexagramLookup {
  id: number;
  name: string;
  slug: string;
  symbol: string;
  upperTrigram: string;
  lowerTrigram: string;
  nature: string;
}

export function buildHexagramLookupMap(): Record<string, MiniHexagramLookup> {
  const map: Record<string, MiniHexagramLookup> = {};
  const summaries = listHexagrams();
  for (const s of summaries) {
    const bits = getHexagramBitsFromSummary(s);
    const key = bits.map((b) => (b ? "1" : "0")).join("");
    map[key] = {
      id: s.id,
      name: s.name,
      slug: s.slug,
      symbol: s.symbol,
      upperTrigram: s.upperTrigram,
      lowerTrigram: s.lowerTrigram,
      nature: s.nature || ""
    };
  }
  return map;
}

export interface ParsedYao {
  pos: number; // 1..6
  name: string; // e.g. "初九", "六二"
  bit: number; // 1 for yang, 0 for yin
  isYang: boolean;
  yaoValue: 7 | 8;
  originalText: string;
  ci: string; // 爻辞本身
  xiaoxiang?: string;
  natureLabel: string; // "阳刚 · 得正" or "阴柔 · 顺承" 等
  posName: string; // "初爻", "二爻" 等
}

const POS_NAMES: Record<number, string> = {
  1: "初爻",
  2: "二爻",
  3: "三爻",
  4: "四爻",
  5: "五爻",
  6: "上爻"
};

/**
 * 解析 data 里的 xiang 字段：
 * 格式通常为：
 * **大象**：木上有火，鼎；君子以正位凝命。
 * 
 * **小象**：
 * - 初六：鼎颠趾，未悖也...
 * - 九二：...
 */
export function parseXiang(xiangRaw?: string): ParsedXiang {
  const result: ParsedXiang = {
    daxiang: "",
    xiaoxiang: {}
  };

  if (!xiangRaw) return result;

  const parts = xiangRaw.split(/\*\*小象\*\*[：:]?/i);
  
  // 提取大象传
  if (parts[0]) {
    const daxiangMatch = parts[0].match(/\*\*大象\*\*[：:]?\s*([\s\S]*)/i);
    result.daxiang = (daxiangMatch ? daxiangMatch[1] : parts[0]).trim();
  }

  // 提取小象传逐爻
  if (parts[1]) {
    const lines = parts[1].split("\n");
    let currentPos = 1;
    for (const rawLine of lines) {
      const line = rawLine.trim().replace(/^[-*•]\s*/, "");
      if (!line) continue;

      // 尝试匹配 "初九：..."、"六二：..."、"用九：..." 等
      const colonIdx = line.search(/[:：]/);
      if (colonIdx > 0) {
        const prefix = line.substring(0, colonIdx).trim();
        const content = line.substring(colonIdx + 1).trim();
        let matchedPos = 0;
        if (prefix.includes("初")) matchedPos = 1;
        else if (prefix.includes("二")) matchedPos = 2;
        else if (prefix.includes("三")) matchedPos = 3;
        else if (prefix.includes("四")) matchedPos = 4;
        else if (prefix.includes("五")) matchedPos = 5;
        else if (prefix.includes("上")) matchedPos = 6;
        else if (prefix.includes("用")) matchedPos = 7;
        else matchedPos = currentPos;

        if (matchedPos >= 1 && matchedPos <= 7) {
          result.xiaoxiang[matchedPos] = content;
          if (matchedPos <= 6) currentPos = matchedPos + 1;
        }
      }
    }
  }

  return result;
}

/**
 * 结构化解析六爻数据
 * yaoci 数组为 6 项（从初爻到上爻）
 * bits 数组为 6 项（从初爻到上爻，true 为阳，false 为阴）
 */
export function parseYaoList(
  yaoci: string[] = [],
  bits: boolean[] = [],
  xiaoxiangMap: Record<number, string> = {}
): ParsedYao[] {
  return [1, 2, 3, 4, 5, 6].map((pos) => {
    const idx = pos - 1;
    const rawYao = yaoci[idx] || "";
    const isYang = bits[idx] ?? true;
    const bit = isYang ? 1 : 0;
    const yaoValue = isYang ? 7 : 8;

    let name = "";
    let ci = rawYao;

    const colonIdx = rawYao.search(/[:：]/);
    if (colonIdx > 0) {
      name = rawYao.substring(0, colonIdx).trim();
      ci = rawYao.substring(colonIdx + 1).trim();
    } else {
      const defaultYaoChar = isYang ? "九" : "六";
      const posChar = pos === 1 ? "初" : pos === 6 ? "上" : ["二", "三", "四", "五"][pos - 2];
      name = pos === 1 ? `初${defaultYaoChar}` : pos === 6 ? `上${defaultYaoChar}` : `${defaultYaoChar}${posChar}`;
    }

    // 时位阴阳判定
    // 阳爻居奇数位(1, 3, 5)为当位/得正，居偶数位(2, 4, 6)为不当位
    // 阴爻居偶数位(2, 4, 6)为当位/得正，居奇数位(1, 3, 5)为不当位
    const isOddPos = pos % 2 === 1;
    const isDangWei = (isYang && isOddPos) || (!isYang && !isOddPos);
    const natureLabel = isYang
      ? (isDangWei ? "阳刚 · 得位" : "阳刚 · 失位")
      : (isDangWei ? "阴柔 · 得位" : "阴柔 · 失位");

    return {
      pos,
      name,
      bit,
      isYang,
      yaoValue,
      originalText: rawYao,
      ci,
      xiaoxiang: xiaoxiangMap[pos],
      natureLabel,
      posName: POS_NAMES[pos]
    };
  });
}

/**
 * 获取京房八宫信息
 */
export function getPalaceInfo(hexagramId: number) {
  for (const palace of PALACE_INFOS) {
    const list = TRIGRAM_PALACES[palace.code];
    if (list) {
      const rankIdx = list.indexOf(hexagramId);
      if (rankIdx !== -1) {
        const rank = PALACE_RANKS[rankIdx];
        return {
          palace: palace.name,
          wuxing: palace.wuxing,
          rankName: rank.rank,
          shi: rank.shi,
          ying: rank.ying,
          nature: `${palace.name}第${rankIdx + 1}阶 · ${rank.rank} (世在${rank.shi}爻，应在${rank.ying}爻)`
        };
      }
    }
  }
  return null;
}

/**
 * 获取十二辟卦（消息卦）信息
 */
export function getXiaoXiGuaInfo(hexagramId: number): string | null {
  return XIAO_XI_GUA[hexagramId] || null;
}

