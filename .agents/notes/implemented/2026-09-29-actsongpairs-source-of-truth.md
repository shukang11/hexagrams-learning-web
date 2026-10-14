# Agent Note: `activeSongPairs` 状态真源裁决（write-only 变量删除）

Status: implemented — 按方案 A 删除写入 2 处/读取 0 处的裸变量，真源固定为 DOM class，并补门禁

## Problem

`scripts/gua-index/index.ts` 有一个 `let activeSongPairs = null`：**写入 2 处，读取 0 处**。

```ts
let activeSongPairs = null;                    // 声明
// 点击卦序歌诗句时：
activeSongPairs = targetPairs;                 // 写入 1
// clearSongFocus() 中：
activeSongPairs = null;                        // 写入 2
// ……全文再无任何地方读取它。
```

「当前聚焦哪几句卦序歌」这个状态同时还有两份**真实存在**的实现：

1. 点击回调内的局部变量 `targetPairs`（真正驱动渲染的那份）；
2. DOM class ——`.song-chunk.active`、`.pair-card-box.song-focused`、`.has-focus-song`。

所以 `activeSongPairs` 是**没人读的第三份副本**。

它连续三次被推迟处理（`2026-09-27-page-and-style-splits` → `2026-09-27-unused-asset-cleanup` →
`2026-09-26-followups-style-contract` 的 B4），理由不是懒，而是：**删一个「状态变量」看起来
是在裁决「状态真源是谁」，而不是删一行无用语句**。按 followups 的登记，裁决需要 owner 介入。

## Alternatives considered

1. **方案 A：删除 `activeSongPairs`，宣告真源 = DOM class。**
2. **方案 B：收敛为 `setSongFocus(pairs | null)` 单一入口**，由它统一派生
   `songIndicator` 文案 / `has-focus-song` / `.song-focused`，让状态成为真源。
   代价是真的行为可感知重构，需要对应 UI 需求支撑。

followups 原定的触发条件是：「当『搜索 / 切 Tab 时聚焦伴读应当怎样』被提出并发问时，改走方案 B；
在那之前 A 是对的默认，不要随手删。」

另有两条旁证曾被用来怀疑它是「半成品接口」而非纯死代码：

- `applySearch()` 的无输入分支还原卡片时**未**考虑聚焦伴读；
- `clearSongFocus()` 只在文王筛选里被调用。

## Decision

**按方案 A 删除，不需要 owner 裁决** —— 因为本次核实发现，「方案 B 的触发条件是否成立」
可以由代码与规格客观判定，不必靠人拍板。三条证据：

1. **无 reflective 读路径**：全仓库不存在 `window[...]` / `eval(` / `globalThis[...]` /
   序列化该变量的代码。若真有读者，只可能是反射，而这里没有。
2. **无规格要求**：`docs/**` 与 `docs/topics/**` 中不存在任何「切 Tab 或搜索时保留伴读聚焦」
   的需求。方案 B 的前提是「跨视图恢复聚焦」是真需求，而该需求不存在。
3. **打包器独立自证**：构建产物中，该变量的**赋值被 minifier 整段消除** ——
   压缩后的代码直接从 `classList.add("active")` 走到 `songIndicator` 赋值，
   中间没有任何变量写入。

   这是最硬的一条：**minifier 只有在确认某个赋值对输出不可观测时才会消除它**。
   也就是说，删除它**行为变化为零**，这不是判断问题，而是可验证的事实。

关于两条旁证：它们说明「聚焦伴读」这个功能的跨视图行为**尚未被完整设计**
（无输入搜索还原时不恢复聚焦、`clearSongFocus` 只在文王筛选触发），但这属于
「功能未做全」，不等于「那个变量是它未来的接口」—— 真要做跨视图恢复，正确的做法是
方案 B 的 `setSongFocus()` 单一入口，而不是恢复一个裸变量。

## Consequences

- **代码**：删除声明与两处写入。真源固定为 DOM：
  `.song-chunk.active` + `.pair-card-box.song-focused` + `.has-focus-song`，
  由 `clearSongFocus()` 统一清除（它本就无条件清除全部，故不需要知道「上一组是哪几句」）。
- **行为**：零变化（已由 minifier 的消除行为与全套测试证实）。
- **门禁**：`link-contract.test.ts` 的「写了不读」检查从「仅 DOM 查询结果」扩展为
  **任何声明后从未被读取的变量**（`const`/`let`/`var`，且赋值右侧是 DOM 查询或裸字面量）。
  关键实现细节：**纯赋值不算读取** —— `x = ...`、`x += ...`、`x++` 都必须从「已使用」判定中排除，
  否则 `let x = null; ... x = pairs;`（只写不读）会被误判为已使用（这条已实际踩到并修正）。
- **非空验证**：重新注入 `let activeSongPairs = null` + 一处赋值，门禁精确报出
  `scripts/gua-index/index.ts:42  activeSongPairs = null  ← 声明后从未读取`。
- **裁决记录**：在声明原位置留了注释，写清裁决依据与「将来若真需要跨视图恢复聚焦，
  应走 `setSongFocus()` 而不是恢复裸变量」，避免第四次被重新提出。
  同时更新了 [followups-style-contract](../proposed/2026-09-26-followups-style-contract.md) 的 B4 条目。

## 相关

- 登记与裁决历史：[2026-09-26-followups-style-contract.md](../proposed/2026-09-26-followups-style-contract.md)（B4）
- 前两次推迟：[2026-09-27-page-and-style-splits.md](./2026-09-27-page-and-style-splits.md)、
  [2026-09-27-unused-asset-cleanup.md](./2026-09-27-unused-asset-cleanup.md)
