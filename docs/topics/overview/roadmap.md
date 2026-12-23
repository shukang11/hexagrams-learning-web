# 路线图

产品口径的分阶段目标与**当前进度**。勾选态反映实际落地状态，随开发推进更新。具体实现契约见各 topic 与 `.agents/notes/`。

## MVP：起卦闭环 + AI 友好

- [x] bun workspace + monorepo 骨架（`apps/web`、`packages/core`、`packages/data`、`apps/cli`）
- [x] 静态 Web：`/`、`/start`、`/result`、`/gua`、`/gua/[slug]`、`/wiki`（现为 Next.js `output: export`，见 [architecture](../../architecture.md)）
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
- [ ] 学习路径三点打通：起卦结果页 ↔ 单卦页 ↔ 知识库左树
- [x] 知识库（`/wiki`）骨架：左树 + 封面 + 正文；知识页 23 篇上线（哲学 4、符号 13、时空 2、文本 1、推演 3）。64 卦卡走单卦页，不在这 23 篇里
- [x] 展示树与物理目录解耦：分组由 frontmatter 的 `tree` 声明（缺省 `cluster`）且支持一篇归多组；分组表只声明「有哪些组」；内容扫全库、按 `kind` 选渲染器，站点不读物理目录
- [ ] 知识库内容补齐：速查页（错综复杂 / 爻位 / 五行生克 / 京房八宫），跨簇归入「可查」分组
- [ ] 路线引导（`/learn`）：首批为知识库封面上的入口卡，升格为独立区排在知识库内容补齐之后
- [x] 八卦象意数据（乾/坤/震/巽/坎/离/艮/兑 象征）进入 JSON 模板（`from-gua` 解析 `gua/01_周易本体/八卦/` → `trigrams.generated.json` → `buildJsonTemplate` 输出上下卦象意）
- [x] 八卦 8 篇标注上线 `/wiki`（`kind: trigram`），并清掉 `[[]]`；基线白名单降至 82 项

## 内容上线与搜索（延后）

- [ ] 内容全量上线：`03_推演系统/` 里动爻、纳甲装卦、六亲与六神、八宫与世爻、断卦规则已上线。梅花、奇门、实践、工具箱仍未进站点
- [ ] 全文搜索（候选 Pagefind）——前置是内容全量上线，属独立里程碑，不作为 MVP
- [x] MDX 交互式推演支持：Wiki 双轨内容（`@next/mdx` + 交互组件 `HexagramView` / `HexagramCompareView` / `YaoSandboxView`），试点 `.mdx` 上线（历史方案见 [2026-09-22-mdx-dual-track-phase-plan](../../../.agents/notes/implemented/2026-09-22-mdx-dual-track-phase-plan.md)）

## 后续批次（明确延后）

- 应用系统（起卦/梅花/六爻/奇门，覆盖 3-5 层）与沉淀（实践/工具箱）。
- 可选无服务器扩展（匿名聚合统计、只读 API）——默认静态优先，仅在需要时按需启用。

> **说明**：MVP 起卦闭环、文本模板、JSON 输出、格式选择器、分享、本地历史均已完成，MVP 全部收尾。

## 教程：装卦链

- [x] core 函数与题组：居中与中正、承乘比应、干支阴阳五行与方位季节、六十甲子、旬空、冲合害刑、六神、纳甲、六亲、六冲六合
- [x] 课文上线：中正、承乘比应、天干地支、纳甲装卦、六亲与六神
- [x] 六冲六合写在 `gua/03_推演系统/六爻预测/断卦规则.mdx`，随 `/wiki/duan-gua-gui-ze/` 上线，配 `liu-chong-he` 练习
- [x] 逐爻装卦壳：`cheng-cheng-bi-ying` / `liu-shen` / `liu-qin` / `najia` 已接线（新增「逐爻下拉」与「十五对标签」两个壳），十二个题组全部可点、判卷统一写本地学习日志
- [ ] 还缺旺衰、河洛数理、洛书九宫、取用神。生肖与时辰未写。旬空有函数，没有题组

## 更新记录

将完成项 `[ ]` 勾为 `[x]` 并在此表追加一行（日期 + 变更说明）。

| 日期 | 变更 |
|------|------|
| 2026-12-07 | 二期（方案 A）：`cheng-cheng-bi-ying` / `liu-shen` / `liu-qin` / `najia` 接通，新增逐爻下拉壳（六神 / 六亲 / 纳甲，含干支装卦）与十五对标签壳；十二个题组全部可交互，判卷统一调 `trackDrillSubmit`；契约测试改为断言 12/12 已接线、0 pending；冒烟新增三页真实交互（承乘比应 / 纳甲 / 六亲与六神）并核对本地日志 |
| 2026-12-07 | 一期调整：答题页接通 8 个题组（2 个逐爻壳 + 6 个枚举题，`branch-relations` 含在内），4 个逐爻装卦题组显式登记二期；`/wiki` 上线八卦速查总表、八宫与世爻、断卦规则三篇并点亮「可查」组，顶部加 4 阶上手路线卡；新增本地学习日志（`page_view` / `drill_submit` / `cast_created`）与页脚 .txt 导出 |
| 2026-10-25 | 《阴阳的三条判断》与《爻》写成课。知识页 23 篇。三画成卦还没有文件 |
| 2026-10-25 | 装卦链落地。core 与题组补上中正、承乘比应、干支、六十甲子、旬空、冲合害刑、六神、纳甲、六亲、六冲六合。课文上线中正、承乘比应、天干地支、纳甲装卦、六亲与六神。六冲六合写入断卦规则，篇未上线。答题页仍只跑当位，旺衰仍缺 |
| 2026-10-15 | 《阴阳》按「一篇一个任务」收窄为只做 `1.1`：删掉「傍晚算哪边」「这个月太闲了吗」两节与收尾句（`1.2` 的三条判断拆出，另成一节），正文 302 字 → 约 120 字，`estimatedMinutes` 15 → 2；教案按正文重写（拆掉收成总纲 / 三步 / 收在判断句），`syllabus` / `assessment` / `lesson-format` / `review` 四份规格里残留的「收尾写一句可用于判断的话」旧口径一并清掉，并写明「时长预算上限」与「实测体量折算」是两个量；新增 `packages/data/scripts/author-note-anchors.test.ts`（教案「对应」列引用的 `## 小节` 必须存在，已反向验证会红） |
| 2026-10-13 | 《阴阳》《五行》过一轮去 AI 味（`anti-vibe-writing` / `humanizer-zh`）：破折号 5→0、正文箭头 1→0、粗体 21→5（去掉整句加粗与五连短句），领域事实零变动；渲染产物 gate 全绿 |
| 2026-10-13 | **Wiki 正文收敛为单一真源**：删除按 slug 硬编码的预渲染组件（`YinYangWikiArticle` / `WuxingWikiArticle` / `MovingLinesWikiArticle`），`.mdx` 改由 `next-mdx-remote/rsc` 构建期服务端编译（`wiki-mdx.tsx` + 免 import 组件映射）；连带修好《动爻与变卦推演》正文从未上市的问题；新增 `scripts/wiki-single-source.test.ts` 守卫 |
| 2026-10-13 | 《阴阳》《五行》两篇样板课重写：换掉口号式开篇与表格当课文，改为"先看见再命名→给关系→能判断"；同步重写 React 预渲染组件（站点实际渲染路径）；新增头部元信息条（`estimatedMinutes` / `difficulty` 渲染为 `第一阶 · 哲学本源 · 15 分钟 · ● 入门`） |
| 2026-10-13 | 学习路径新增两份教学规格：`syllabus.md`（九阶 45 节课时粒度知识点总表、时长预算、缺口清单）与 `lesson-format.md`（单篇课程体例：头部/开篇/主体与交互/收尾/推荐阅读）；新增 `estimatedMinutes`、`difficulty` 两个 frontmatter 字段约定（待补 schema） |
| 2026-09-28 | 样式契约轮次收尾：`/result` 整体重建、五行/关系语义色新增双主题 token、`link-contract`/`css-contract` 补运行时健全性门禁（共 240 pass）；MDX 双轨制四阶段全部落地，笔记迁入 `implemented/` |
| 2026-09-21 | 知识内容分两层：知识库（`/wiki`，左树 + 封面 + 正文）与路线引导（`/learn`，精选子集）；`/learn/[slug]` 迁至 `/wiki/[slug]`，学习路径 topic 按两层重写 |
| 2026-09-21 | `01_基础概念/` 8 篇知识篇目补齐 frontmatter 并清除 Obsidian `[[]]`，全部上线 `/wiki`；基线白名单从 97 项降至 90 项 |
| 2026-09-21 | 展示树与物理目录解耦：分组归属改由 frontmatter 的 `tree`（可多个，缺省 `cluster`）声明；分组表退化为「有哪些组」；内容扫全库、按 `kind` 选渲染器；新增「线上篇目无归属 / `tree` 键不存在」两类 gate |
| 2026-09-21 | `02_八卦/` 8 篇标注上线 `/wiki`（`kind: trigram`），四阶主干齐备（16 篇）；全局 `order` 重排为依赖序（symbol 组插在天干地支之前） |
| 2026-09-15 | 学习路径首批：frontmatter 解析器加固（BOM/CRLF/嵌套报错 + 12 项守护测试）；契约新增 `kind` 分层与专用语法登记制；概念类文章上线管道（`learn-content` + 极简 Markdown 渲染器）落地，第 1 站「阴阳」上线 |
| 2026-09-02 | 复现分享回归落地：卦象级还原测试（全动爻/无动爻/来源透传）+ 分享协议版本位 `v=1`（未知版本拒绝，旧链接缺省兼容） |
| 2026-09-02 | 本地记录迁 IndexedDB（hlw-history DB + localStorage 一次性迁移），结果页新增导出/导入备份按钮 |
| 2026-09-02 | 八卦象意进 JSON 模板：`gua/02_八卦/` 解析为 `trigrams.generated.json`；core 类型对齐生成物；`buildJsonTemplate` 输出 `trigramSymbols`（上下卦象意） |
| 2026-09-02 | MVP 收尾：`buildJsonTemplate` JSON 输出 + 格式选择器（文本/JSON 二选 + 预览）落地，纯 URL 保持独立按钮；测试 15 pass |
| 2026-08-31 | 数据回炉：`gua/` MD 真源 + `from-gua.ts` 生成 json 落地；`packages/data/AGENTS.md`/`architecture.md` 同步 |

## 相关链接

- [产品总览](../overview/)
- 归档历史路线图：[`.agents/notes/archived/2026-03-13-roadmap.md`](../../../.agents/notes/archived/2026-03-13-roadmap.md)
