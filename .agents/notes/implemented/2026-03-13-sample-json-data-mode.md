# Agent Note: 采用 sample-json 数据模式（MVP）

Status: implemented — 合并两份数据并用样本详情补全，业务 API 恒定

## Problem

64 卦完整详细信息（卦辞、爻辞）尚未全量解析，需要在 MVP 阶段先跑通页面与流程。

## Alternatives considered

1. 直接引入全量解析后的 JSON——尚未完成，阻塞 MVP。
2. 只保留 8 卦样本数据——页面可构建但 /gua 索引不完整。
3. **sample-json 合并模式（采纳）**：`hexagrams.json`（64 卦基础）+ `hexagrams-sample.json`（样本详情）合并输出统一 `HexagramDetail`。

## Decision

`packages/data/src/index.ts` 以完整基础数据为骨架，用样本详情补全 `keywords`/`guaci`/`yaoci`，导出统一数据查询 API。`DATA_MODE` 标识当前模式。

## Consequences

- 64 卦索引与详情页均可构建；样本卦有完整原文。
- 迁移到全量解析时**不改业务 API**，只需替换数据源。
- 引入"数据可能仅部分有详情"的边界，查询需容忍缺省。
