// 生成 WENWANG_BITS 静态表（真源：data summary 文王卦序）
// 运行: bun scripts/gen-wenwang-bits.ts > ../../core/src/wenwang-bits.ts  （所在处调整路径）
import { listHexagrams } from "../src/index";

const all = listHexagrams();

// 八卦名 → 3 bits（初爻、中爻、上爻；阳=1）。先天八卦：
const TRIGRAM_BITS: Record<string, [number, number, number]> = {
  乾: [1, 1, 1],
  兑: [1, 1, 0],
  离: [1, 0, 1],
  震: [1, 0, 0],
  巽: [0, 1, 1],
  坎: [0, 1, 0],
  艮: [0, 0, 1],
  坤: [0, 0, 0]
};

const sorted = all.sort((a, b) => a.id - b.id);
const rows: string[] = [];
const tagToId = new Map<string, number>();

for (const h of sorted) {
  const lower = TRIGRAM_BITS[h.lowerTrigram];
  const upper = TRIGRAM_BITS[h.upperTrigram];
  if (!lower || !upper) {
    throw new Error(`未知八卦名: ${h.name} (${h.upperTrigram}${h.lowerTrigram})`);
  }
  const bits = [...lower, ...upper];
  const tag = `${h.upperTrigram}${h.lowerTrigram}`;
  if (tagToId.has(tag)) {
    throw new Error(`上下卦组合重复: ${tag}`);
  }
  tagToId.set(tag, h.id);
  rows.push(`  [${bits.join(", ")}], // ${h.id}. ${h.name}（${tag}）`);
}

const out = `// 文王卦序 64 卦 à 6 bits 表（索引 = 卦序 id - 1；每项 [初爻, 二, 三, 四, 五, 上]，阳=1 阴=0）。
// 真源：packages/data 的 hexagrams.summary.generated.json（upperTrigram/lowerTrigram）。
// 由 scripts/gen-wenwang-bits.ts 生成 —— 勿手改；data 卦序变更时重新生成并跑 hexagram.test.ts。
export const WENWANG_BITS: ReadonlyArray<readonly number[]> = [
${rows.join("\n")}
];

/** 上下卦组合（上卦名+下卦名）→ 文王卦序 id 反查表。 */
export const WENWANG_TAG_TO_ID: Readonly<Record<string, number>> = {
${[...tagToId.entries()]
  .map(([tag, id]) => `  "${tag}": ${id},`)
  .join("\n")}
};
`;

console.log(out);