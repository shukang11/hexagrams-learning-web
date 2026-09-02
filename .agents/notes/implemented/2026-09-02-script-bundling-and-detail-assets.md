# Agent Note: script 打包失效修复 + detail 按需公开资产化（A+B1 同批）

Status: implemented — 2026-09-02 落地：三页 script 恢复打包、detail 拆 id-keyed 公开资产、入口隔离，测试/构建/verify 全绿

## Problem

1. **P0 故障**：`apps/web/src/pages/result.astro`、`start.astro`、`preview/components.astro` 的 `<script>` 均写死 `type="module"`。最小探针实验证实：Astro 5.17.2 对带 `type="module"` 的 `<script>` 原样透传、不打包不转译（dev/build 皆然）；不带 type 的 `<script>` 才进入构建管线（小脚本转译后内联）。后果：产物 HTML 中 `import ... from "@hlw/core"` 等裸模块名浏览器无法解析，三页交互全部失效——且 `astro build` 成功与否无法暴露此问题（静态构建不执行脚本）。
2. **契约违例风险**：`packages/data/src/index.ts` 顶层 import 全量 `hexagrams.generated.json`（114.6KB；summary 11.7KB），客户端页面 import `@hlw/data` 后，P0 一修即会把 detail 全量带进 result 页 bundle，违反 data-pipeline.md「detail 禁入浏览器 bundle」契约。

## Alternatives considered

1. **只修 P0 不拆数据（reviewer 否决）**：A 落地瞬间违例生效，存在不该出现的中间态 → A 与数据拆分同批执行。
2. **`@hlw/data` 根入口改为 summary-only**：破坏 CLI / `gua/[slug].astro` / 测试的现有 API，违反「业务 API 不变」既有决策 → 改为新增 `./detail`、`./summary` 子路径，root 保持兼容。
3. **from-gua 直接写 `apps/web/public/detail/`**：数据包与 Web 的跨包耦合、多一步拷贝易漏 → 改为 Astro 静态 endpoint（`getStaticPaths` 从 `@hlw/data/detail` 读，构建期产出 64 个 json），单一真源、天然进 dist。
4. **slug-keyed 资产**：share payload 只有数字 `h`，slug-keyed 需额外引入 id→slug 映射 → 采用 **id-keyed**（`/data/hexagrams/{id}.json`），客户端零映射，返回体仍含 slug。
5. **detail 全量单次 fetch**：实现简单，但每卦 2 个小文件首屏更快、符合既有文档形态（detail/{slug} 分层）、长期内容增长更稳 → 维持 64 文件方案。

## Decision

- **P0 修复**：三处 `<script type="module">` → `<script>`，恢复 Astro 打包。
- **契约修订**（data-pipeline.md）：「全量 detail 禁止进 bundle；允许单卦 detail 作为公开静态资产按需获取」；缓存 `public, max-age=3600`（无 hash URL，不用 immutable）。
- **数据分层**：
  - `from-gua.ts` 增产出 `generated/detail/{id}.generated.json`（64 个，id=1..64），并加单卦 size gate（默认 256KB）。
  - `@hlw/data` 拆 `./detail`（服务端/CLI）与 `./summary`（薄索引）子路径，root 保持原 API；CLI 与 `gua/[slug].astro` 迁移到 `./detail`。
  - 新增 Astro 静态 endpoint `apps/web/src/pages/data/hexagrams/[id].json.ts`（`GET` + `getStaticPaths`，404 防护）。
  - 新增客户端加载器 `apps/web/src/lib/hexagram-detail.ts`：`BASE_URL` 拼接、Promise 级去重、字段校验、失败回退 null。
- **页面改造**：`result.astro` 同步渲染改异步（`fetch` 本卦+变卦，fallback 占位保留）；`preview/components.astro` 加请求序号守卫防快速连续提交竞态。
- **守护测试** `apps/web/src/bundle-guard.test.ts`：产物 JS chunk 不含 detail 独有字段（`divinationNote`/`misconceptions`/`essence`/`symbolism`/`examples`）、result HTML 无裸 `@hlw` import、dist 存在 64 个按需 json——防违例无声回潮。
- **验收**：`bun test`（20 pass，含 5 个新增）· `astro build`（71 页 + 64 个数据 json，_astro 出现 7 个正常 JS chunk，result 页 bundle 5KB 无 detail）· CLI 输出不变 · `spec-anchor verify` OK。

## Consequences

- 三页交互恢复（起卦、复制、历史记录、组件沙盒），dev 与生产一致。
- detail 全量（114KB）退出浏览器 bundle：result 页 JS 仅 5KB + 按需 2 个单卦 json（最大 1.9KB/个）。
- `@hlw/data` 根入口 API 不变；今后客户端代码一律禁止 import detail 入口（守护测试兜底）。
- 遗留：`gua/` 基础概念/八卦详解等约 33 篇仍无页面（「内容全量上线」里程碑，与本次无关）；打包行为的版本差异已写进实现记录，后续 Astro 升级需重跑守护测试确认。