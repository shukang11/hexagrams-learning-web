/**
 * 单卦详情页专属辅助函数库：象传解析、六爻元数据结构化，以及「卦画 → 卦」查找字典。
 * 象数（爻题、爻位名、当位、卦符）一律取自 @hlw/core，本文件不重算也不另存映射表。
 */
import { listHexagrams } from "@hlw/data";
import { hexagramSymbol, isLineDangWei, linePosName, lineTitle, type LinePos } from "@hlw/core";
import { getHexagramBits } from "./hexagram-relations";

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
  /** 卦符（Unicode 卦符区，按文王卦序） */
  symbol: string;
  upperTrigram: string;
  lowerTrigram: string;
  /** 卦性短句（取真源 keywords 拼接） */
  nature: string;
}

export function buildHexagramLookupMap(): Record<string, MiniHexagramLookup> {
  const map: Record<string, MiniHexagramLookup> = {};
  const summaries = listHexagrams();
  for (const s of summaries) {
    const bits = getHexagramBits(s.id);
    const key = bits.map((b) => (b ? "1" : "0")).join("");
    map[key] = {
      id: s.id,
      name: s.name,
      slug: s.slug,
      // 卦符由 core 按卦序推导。此前写的是 s.symbol，而 HexagramSummary 并无该字段，
      // 于是变卦面板永远拿不到卦符，只能降级成 ☯ / ䷀。
      symbol: hexagramSymbol(s.id),
      upperTrigram: s.upperTrigram,
      lowerTrigram: s.lowerTrigram,
      // 原走 `s.nature`，而 HexagramSummary 并无该字段，于是该格永远显示通用降级句。
      // 改为拼接真源 keywords（短标签，如「刚健 · 开创 · 规则」）。
      nature: (s.keywords ?? []).join(" · ")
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
  ci: string; // 爻辞本身（已剔除行内标注）
  note?: string; // 该爻的行内标注（`（note：…）`），缺省表示无
  xiaoxiang?: string;
  natureLabel: string; // "阳刚 · 得正" or "阴柔 · 顺承" 等
  posName: string; // "初爻", "二爻" 等
}

/**
 * 拆分行内标注 `（note：…）`（见 content-standards.md 的专用语法登记表）。
 *
 * 经文真源里 `（note：…）` 是给人看的旁注标记，但它是**行内**语法：
 * 当它出现在 `**卦辞**：…` / `- 初九：…` 这类**行级**结构里时，markdown 渲染器根本走不到，
 * 于是字面量 `（note：…）` 会直接显示给读者。故在单卦页解析层拆开，交给页面按旁注样式渲染。
 * 只取首个标注，其余保留在正文里（不静默丢弃）。
 */
export function splitInlineNote(text: string): { text: string; note?: string } {
  const m = /（note：([\s\S]+?)）/.exec(text);
  if (!m) return { text };
  return {
    text: (text.slice(0, m.index) + text.slice(m.index + m[0].length)).trim(),
    note: m[1]!.trim()
  };
}

export interface ParsedGuaci {
  /** 卦辞原文（已剔除行内标注） */
  text: string;
  /** 卦辞行内标注（`（note：…）`），缺省表示无 */
  note?: string;
}

/** 解析卦辞：拆出行内标注，并把空串（真源缺陷）转为空文本。 */
export function parseGuaci(guaci?: string): ParsedGuaci {
  const { text, note } = splitInlineNote(guaci ?? "");
  return note ? { text, note } : { text };
}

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
  return ([1, 2, 3, 4, 5, 6] as LinePos[]).map((pos) => {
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
      // 爻辞缺前缀属真源异常：按 core 的爻题补齐，不再本地重写一套
      name = lineTitle(yaoValue, pos);
    }

    // 行内标注在爻辞里：拆出来单独渲染，否则字面 `（note：…）` 会漏给读者
    const { text: ciText, note } = splitInlineNote(ci);
    ci = ciText;

    // 时位判定：当位（得正）= 阳居奇位、阴居偶位；规则由 core 提供
    const natureLabel = `${isYang ? "阳刚" : "阴柔"} · ${isLineDangWei(yaoValue, pos) ? "得位" : "失位"}`;

    return {
      pos,
      name,
      bit,
      isYang,
      yaoValue,
      originalText: rawYao,
      ci,
      note,
      xiaoxiang: xiaoxiangMap[pos],
      natureLabel,
      posName: linePosName(pos)
    };
  });
}


