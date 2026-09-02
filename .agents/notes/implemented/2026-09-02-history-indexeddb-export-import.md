# Agent Note: 本地记录迁移 IndexedDB + JSON 导出/导入备份

Status: implemented — 2026-09-02 落地：hlw-history DB + localStorage 一次性迁移，结果页导出/导入按钮

## Problem

历史记录存储于 `localStorage`（键 `hlw.history.v1`，上限 20 条）：有容量与类型限制、无备份能力，换浏览器/清缓存即丢。roadmap V1 项「本地记录迁移 IndexedDB，提供 JSON 导出/导入备份」未实现。

## Alternatives considered

1. **维持 localStorage 仅加导出/导入**：代价最小，但未解决存储本质问题（容量、结构性限制），与 roadmap 不符。
2. **直接换 IndexedDB 并让调用方感知异步**：storage API 全异步，result 页调用需改造（既成事实：页面已异步化）。
3. **IndexedDB 主存储 + localStorage 一次性迁移（采纳）**：`hlw-history` DB（store `entries`，keyPath `id`）；首次读取时把旧 localStorage 数据并入 DB 后删除（幂等）；`readHistory/saveHistory` 名称保留下，但变 async。导出/导入为独立备份格式（`hlw-history-backup` 头 + version + 全量条目），换设备可恢复。
4. **增量同步式备份**：超出范围（无账号、不做跨端同步是硬边界），不做。

## Decision

- 新增 `apps/web/src/lib/history-db.ts`：IndexedDB 薄封装（open/getAll/putMany/clear），仅浏览器可用。
- 重构 `apps/web/src/lib/storage.ts`：
  - `readHistory/saveHistory` 变 async（读/写 DB，内部先 `initHistory` 迁移旧 localStorage）；`trimHistory/sortByNewest/makeHistorySignature/safeParseHistory` 保持纯函数可测试。
  - `exportHistory()` → 备份文本（`buildBackupText`：format/version/exportedAt/entries）；`importHistory(text)` → 解析（`parseBackup`，拒绝非备份格式）合并去重限长，返回导入条数。
  - 容量策略：去重（signature）+ 最多 20 条，写入时全量重写（量小无性能问题）。
- `result.astro`：历史区新增「导出备份 / 导入备份」按钮（Blob 下载 + file 读取），`renderHistory` 异步化。
- 测试：仅测纯逻辑（trim/sort/备份往返/格式拒绝/非法条目过滤），IndexedDB 层无测试环境依赖，由浏览器冒烟覆盖。

## Consequences

- 记录存储升级为 IndexedDB；老用户首次访问自动迁移 localStorage 数据，无感知。
- 备份闭环成立：导出拿走（JSON 文件）→ 换设备/清缓存后导入拿回（合并去重）。
- 兼容性：`readHistory/saveHistory` 名称不变（变 async），调用方仅 result 页；CLI/SSG 不受影响。
- 遗留：单条删除/清空 UI 未做（MVP 级仅备份恢复）；IndexedDB 容量上限远大于需求，20 条截断策略不变。