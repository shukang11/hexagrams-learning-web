# Agent Note: 八卦象意数据进入 JSON 模板

Status: implemented — 2026-09-02 落地：from-gua 解析 02_八卦 → trigrams.generated.json，buildJsonTemplate 输出上下卦象意

## Problem

roadmap V1 项「八卦象意数据（乾/坤/震/巽/坎/离/艮/兑 象征）进入 JSON 模板」未实现：`gua/02_八卦/*.md` 已含丰富象意（卦象信息/核心象义/类象扩展），但未接入任何产物，JSON 模板只输出本卦 id/名称/keywords，缺少上下卦象意上下文；同时 `core/types.ts` 的 `HexagramDetail` 未声明生成物真实字段（`tuan/xiang/essence/...`），类型落后于数据。

## Alternatives considered

1. **象意硬编码进 core**：简单，但违背「`gua/` MD 唯一真源」契约，双处维护。
2. **从 detail json 派生八卦象意**：64 卦 detail 无八卦级汇总数据，且重量不符。
3. **八卦象意进 data 包 + MD 真源解析（采纳）**：`from-gua.ts` 解析 `gua/02_八卦/` 固定小节 → `generated/trigrams.generated.json`（8 条 ~4KB）；经 `@hlw/data/trigrams` 子入口供给；`buildJsonTemplate` 以可选参数接收上下卦象意并输出 `trigramSymbols`。
4. **客户端再走一次 fetch**：为 4KB 薄数据多发请求不值 → 直接 import 薄入口（契约允许薄数据进 bundle）。

## Decision

- `from-gua.ts` 新增解析：八卦文件「卦象信息」表（自然/五行/方位/家人/爻性）+「核心象义」列表 +「类象扩展」键值对 → `trigrams.generated.json`；缺失 8 卦或数据不完整则 build 阻断。
- `packages/data` 新增 `./trigrams` 子入口（`listTrigramSymbols` / `getTrigramSymbols`），薄数据可进客户端 bundle。
- `core/types.ts`：新增 `TrigramSymbol`/`TrigramCategories`；`HexagramDetail` 补齐生成物真实字段（wuxing/cluster/dependsOn/relatedTo/tuan/xiang/essence/symbolism/divinationNote/misconceptions/examples），还清「类型对齐生成物」欠账。
- `buildJsonTemplate(result, detail, changedDetail?, trigramSymbols?)`：有八卦数据时输出 `primary.trigramSymbols = { lower, upper }`（无则省略，向后兼容）。
- `result.astro` 客户端 import `@hlw/data/trigrams`，按本卦上下卦名取象意传入模板。
- 测试：template 携带/省略象意；generated 断言 8 条齐全与字段完整。

## Consequences

- 复制的 JSON 现含本卦上下卦象意（名称/自然/五行/方位/家人/爻性/核心象义/类象），AI 解卦上下文更丰富（roadmap V1 此勾完成）。
- 类型与生成物对齐，SSG/CLI/模板消费字段有类型保障；bundle-guard 未受影响（trigrams 字段不进 detail 独有字段清单）。
- 遗留：`gua/02_八卦/` 数据基于现有 MD 内容，字段口径（方位取后天、类象 5 类）后续如调整需同步解析与测试。