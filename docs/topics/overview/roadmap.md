---
nav:
  title: 路线图
---

# 路线图

产品口径的分阶段目标与**当前进度**。勾选态反映实际落地状态，随开发推进更新。具体实现契约见各 topic 与 `.agents/notes/`。

## MVP：起卦闭环 + AI 友好

- [x] bun workspace + monorepo 骨架（`apps/web`、`packages/core`、`packages/data`、`apps/cli`）
- [x] Astro 静态站：`/`、`/start`、`/result`、`/gua`、`/gua/[slug]`、`/learn` 页面
- [x] 64 卦基础数据随代码发布（基础 + 样本详情补全，`sample-json` 模式）
- [x] 起卦闭环可用：本卦 / 动爻 / 变卦 + 原文展示
- [x] 文本模板（一键复制给 AI）
- [x] 本地最近卦例（`localStorage`，最近 20 条）
- [x] 分享链接只编码卦结构（本卦/动爻/变卦/来源），不落敏感文本
- [x] **JSON 格式**（结构化对象 + 自然语言卦名，`buildJsonTemplate`）——已实现
- [x] **格式选择器**（文本 / JSON 二选 + 预览；纯 URL 保持独立"复制复现链接"按钮）——已实现（口径：当前阶段仅两种给 AI 的格式，其余不扩展）

## V1：记录、分享、数据统一与学习路径

- [x] 本地记录迁移 IndexedDB，提供 JSON 导出/导入备份（`hlw-history` DB + localStorage 一次性迁移；结果页“导出备份/导入备份”按钮）
- [x] 复现分享稳定可还原同一次卦象（卦象级回归已覆盖：真实起卦 → encode → decode → 还原逐字段一致；分享协议加版本位 `v`，未知版本拒绝）
- [x] **以 `gua/` MD 为唯一真源**，由 `from-gua.ts` 构建期生成 JSON（已落地，替换手工 `hexagrams.json`/`sample-json`），业务 API 不变（见 [数据管线](../knowledge-model/data-pipeline.md)）
- [ ] 学习路径三点打通：起卦结果页 ↔ 单卦页 ↔ 知识地图
- [~] `/learn` 新手说明完善 — 首批落地：概念类文章按 `kind` 上线，第 1 站「阴阳」已可读（`/learn/yin-yang`）；其余站排队
- [x] 八卦象意数据（乾/坤/震/巽/坎/离/艮/兑 象征）进入 JSON 模板（`from-gua` 解析 `gua/02_八卦/` → `trigrams.generated.json` → `buildJsonTemplate` 输出上下卦象意）

## 内容上线与搜索（延后）

- [ ] 内容全量上线：`01_基础概念`、`02_八卦/` 等 MD 渲染成页面（目前未被 web 消费）
- [ ] 全文搜索（候选 Pagefind）——前置是内容全量上线，属独立里程碑，不作为 MVP

## 后续批次（明确延后）

- 应用系统（起卦/梅花/六爻/奇门，覆盖 3-5 层）与沉淀（实践/工具箱）。
- 可选无服务器扩展（匿名聚合统计、只读 API）——默认静态优先，仅在需要时按需启用。

> **说明**：MVP 起卦闭环、文本模板、JSON 输出、格式选择器、分享、本地历史均已完成，MVP 全部收尾。

## 更新记录

将完成项 `[ ]` 勾为 `[x]` 并在此表追加一行（日期 + 变更说明）。

| 日期 | 变更 |
|------|------|
| 2026-09-15 | 学习路径首批：frontmatter 解析器加固（BOM/CRLF/嵌套报错 + 12 项守护测试）；契约新增 `kind` 分层与专用语法登记制；概念类文章上线管道（`learn-content` + 极简 Markdown 渲染器）落地，第 1 站「阴阳」上线 |
| 2026-09-02 | 复现分享回归落地：卦象级还原测试（全动爻/无动爻/来源透传）+ 分享协议版本位 `v=1`（未知版本拒绝，旧链接缺省兼容） |
| 2026-09-02 | 本地记录迁 IndexedDB（hlw-history DB + localStorage 一次性迁移），结果页新增导出/导入备份按钮 |
| 2026-09-02 | 八卦象意进 JSON 模板：`gua/02_八卦/` 解析为 `trigrams.generated.json`；core 类型对齐生成物；`buildJsonTemplate` 输出 `trigramSymbols`（上下卦象意） |
| 2026-09-02 | MVP 收尾：`buildJsonTemplate` JSON 输出 + 格式选择器（文本/JSON 二选 + 预览）落地，纯 URL 保持独立按钮；测试 15 pass |
| 2026-08-31 | 数据回炉：`gua/` MD 真源 + `from-gua.ts` 生成 json 落地；`packages/data/AGENTS.md`/`architecture.md` 同步 |

## 相关链接

- [产品总览](../overview/)
- 归档历史路线图：[`.agents/notes/archived/2026-03-13-roadmap.md`](../../../.agents/notes/archived/2026-03-13-roadmap.md)
