---
nav:
  title: 架构总图
---

# 架构总图

薄总图：只导航，不压缩细则。操作级规则写在 `docs/topics/<topic>/` 或 `.agents/notes/`。

## 1. 系统是什么

面向 AI 工具用户的**易经起卦工具**。核心是把起卦过程做成清晰、可复现、AI 友好的结构化数据，用户可一键复制给 ChatGPT/Claude 等外部大模型解卦。本站不直接解卦、不内置大模型、不做账号体系。

边界：静态优先、无长期后端；基础数据（64 卦）随代码发布；用户数据仅本地保存。

## 2. 组成

```text
apps/web  Next.js 静态站（`output: export`，唯一生产 Web：Cloudflare Pages）
  ├─ pages/     / /about /start /result /gua /gua/[slug] /wiki /wiki/[slug] 等
  ├─ components/ 卦象 SVG、动爻徽章、结果操作区、对比面板
  └─ lib/       Next 专属 model + 契约测试；业务逻辑见 `@hlw/web-shared`

packages/web-shared  站点共享逻辑（存储、URL、卦详解析、Wiki 聚合；无 React）
packages/core   核心六爻逻辑库（纯 TS，可依赖底层）
  ├─ casting    起卦（random/manual）、变卦计算
  ├─ hexagram   卦象换算
  ├─ share      分享编码/解码（复现协议，最小重建要素 + 版本位 `v`，旧链接兼容）
  ├─ template   生成给大模型的提示模板
  └─ types      LineValue / LinePos / CastingResult / SharePayload

packages/data   卦象数据包（依赖 core 类型）
  ├─ generated/hexagrams.generated.json      64卦详情（由 from-gua.ts 从 gua/ 生成）
  ├─ generated/hexagrams.summary.generated.json  薄索引（可进前端 bundle）
  ├─ generated/detail/{id}.generated.json   单卦按需文件（→ /data/hexagrams/{id}.json）
  └─ 入口隔离：root（兼容）· /detail（服务端/CLI）· /summary（薄索引）

apps/cli        命令行起卦工具（读 core，经 @hlw/data/detail 读详情）
```

依赖方向：`apps/*` → `packages/data` → `packages/core`。数据包由 `from-gua.ts` 从 `gua/` Markdown 生成 json 产物，业务 API 不变。管线契约见 [topics/knowledge-model/data-pipeline](topics/knowledge-model/data-pipeline.md)。

## 3. 主链路

一次典型起卦（`/start → /result → 复制给 AI`）：

```text
用户 /start 起卦
  → core.castRandom/castManual 生成 CastingResult（本卦/动爻/变卦）
  → 取本卦与变卦详情（SSG 页用 @hlw/data/detail；result 页浏览器按需 fetch /data/hexagrams/{id}.json，无 bundle 内全量数据）
  → 页面渲染：本卦/动爻/变卦 图与原文
  → 排版 SVG 卦象、动爻徽章
  → 选择输出格式（文本模板 / JSON / 纯 URL）
      模板  → core.buildPromptTemplate 拼装
      JSON  → buildJsonTemplate 结构（含自然语言卦名与八卦象意）
      URL   → core.encodeShare 仅编码结构
  → 本地存储最近卦例（lib/storage，IndexedDB；支持 JSON 导出/导入备份），复制给外部大模型
```

分享复现：`decodeShare` 解析 URL 参数恢复 `CastingResult`，不落敏感文本。

## 4. 新行为挂哪

| 目标 | 机制 / 目录 | 细节见 |
|------|-------------|--------|
| 产品定位与边界（出发点/北极星/路线图） | —（产品口径总览） | [topics/overview/](./topics/overview/) |
| 知识库与路线引导（两层划分、路由、左树与封面布局） | `gua/` frontmatter + 聚合工具 | [topics/learning-path/](./topics/learning-path/) |
| 知识关系数据模型 / 数据管线（簇/依赖/速查/内容规范；MD真源→JSON） | `gua/` frontmatter + `packages/data` + from-gua | [topics/knowledge-model/](./topics/knowledge-model/) |
| | | |
