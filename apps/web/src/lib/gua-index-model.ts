import {
  TRIGRAM_NAMES,
  getTrigramMeta,
  hexagramFullName,
  idToBaseLines,
  linesToBits,
  listPalaces,
  palaceRankOf,
  xiaoXiOf,
} from "@hlw/core";
import { listHexagrams } from "@hlw/data";
import { WENWANG_PAIRS, type HexagramEnriched } from "@/lib/gua-index-data";

export function flatSearchText(g: HexagramEnriched): string {
  return [
    g.name,
    g.fullName,
    g.slug,
    g.palace,
    g.wuxing,
    g.upper,
    g.lower,
    g.upperNature,
    g.lowerNature,
    String(g.id),
    `#${g.id}`,
    `第${g.id}卦`,
    `上${g.upper}`,
    `下${g.lower}`,
    ...(g.keywords || []),
  ]
    .join(" ")
    .toLowerCase();
}

export interface GuaIndexModel {
  pairs: typeof WENWANG_PAIRS;
  dataMap: Record<number, HexagramEnriched>;
  bitsMap: Record<number, number[]>;
  matrix: (HexagramEnriched | null)[][];
}

/** 静态构建 /gua 索引页所需的全部展示数据（与 Astro `gua/index.astro` frontmatter 同构）。 */
export function buildGuaIndexModel(): GuaIndexModel {
  const summaries = listHexagrams();
  const dataMap = new Map<number, HexagramEnriched>();
  const bitsMap = new Map<number, number[]>();

  const idToPalace = new Map<
    number,
    { palace: string; wuxing: string; rank: ReturnType<typeof palaceRankOf> }
  >();
  for (const group of listPalaces()) {
    for (const gid of group.guaIds) {
      idToPalace.set(gid, {
        palace: group.palaceName,
        wuxing: group.palaceElement,
        rank: palaceRankOf(gid),
      });
    }
  }

  const idToPair = new Map<number, number>();
  for (const pair of WENWANG_PAIRS) {
    idToPair.set(pair.firstId, pair.pairIdx);
    idToPair.set(pair.secondId, pair.pairIdx);
  }

  for (const s of summaries) {
    const bits = linesToBits(idToBaseLines(s.id));
    bitsMap.set(s.id, bits);

    const pal = idToPalace.get(s.id);
    const rank = pal?.rank;
    if (!pal || !rank) {
      throw new Error(`八宫归属缺失：id=${s.id} ${s.name}`);
    }

    dataMap.set(s.id, {
      id: s.id,
      slug: s.slug,
      name: s.name,
      fullName: hexagramFullName(s.name, s.upperTrigram, s.lowerTrigram),
      upper: s.upperTrigram,
      lower: s.lowerTrigram,
      upperNature: getTrigramMeta(s.upperTrigram)?.nature ?? s.upperTrigram,
      lowerNature: getTrigramMeta(s.lowerTrigram)?.nature ?? s.lowerTrigram,
      keywords: s.keywords || [],
      palace: pal.palace,
      wuxing: pal.wuxing,
      rank: rank.rank,
      shi: rank.shi,
      ying: rank.ying,
      isChun: rank.isChun,
      isYouHun: rank.isYouHun,
      isGuiHun: rank.isGuiHun,
      xiaoXi: xiaoXiOf(s.id)?.label ?? null,
      pairIdx: idToPair.get(s.id) ?? 1,
    });
  }

  const matrix: (HexagramEnriched | null)[][] = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null),
  );

  summaries.forEach((s) => {
    const rIdx = TRIGRAM_NAMES.indexOf(s.upperTrigram as never);
    const cIdx = TRIGRAM_NAMES.indexOf(s.lowerTrigram as never);
    if (rIdx !== -1 && cIdx !== -1) {
      matrix[rIdx][cIdx] = dataMap.get(s.id)!;
    }
  });

  const toRecord = <T>(m: Map<number, T>): Record<number, T> => Object.fromEntries(m.entries());

  return {
    pairs: WENWANG_PAIRS,
    dataMap: toRecord(dataMap),
    bitsMap: toRecord(bitsMap),
    matrix,
  };
}
