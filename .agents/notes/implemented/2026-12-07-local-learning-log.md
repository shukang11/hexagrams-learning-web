# Agent Note: 极简本地学习日志与 .txt 导出

Status: implemented — 三个事件写入 localStorage，页脚可导出成面向大模型可读的纯文本。

## Problem

站上已经有学习内容、练习与起卦结果，但读者一旦关掉页面，就不知道自己做过什么、错过哪几题。
`/history` 页已下线，IndexedDB 里只剩起卦留档，且没有可读入口。读者想「把我这周学了什么贴给 AI」，
只能自己回忆。

同时二期可能接入后端上报服务，若一期的事件形状随手写，二期会因字段不齐而重写一遍埋点。

## Alternatives considered

- **恢复 `/history` 页**：它绑定了完整的起卦结果与签名去重，是「卦档」而不是「学习痕迹」；
  页面已被有意下线（见 [`2026-09-27-history-page-shelved`](./2026-09-27-history-page-shelved.md)），
  为一个极简需求把它拉回来属于反向决策。
- **直接上报到远端**：违反 AGENTS.md §1「无长期后端」，且一期没有接收端。
- **用 IndexedDB**：学习日志是高频小事件，localStorage 的同步读写足够；IndexedDB 留给起卦留档。
- **只在内存里记、导出时现取**：刷新即丢，无法导出「过去一周」。

## Decision

- `packages/web-shared/src/learning-log.ts`：事件形状固定为
  `{ type, at, path, target_id, payload, actor_id: null, device_id }`，三种 type 为
  `page_view` / `drill_submit` / `cast_created`；`device_id` 首次访问生成并持久化。
  读、写、截断、汇总、格式化都是纯函数 + 注入 `StorageLike`，可在 bun 里单测。
- 三个单点埋点：`activity-tracker.tsx`（只记 `/wiki`、`/gua`，离开或切页时结算停留时长）、
  答题壳的判题回调（题组 id、题面、答对位数、错选）、`use-result-page.ts` 结果就绪时（本/变卦、动爻、来源）。
- 导出入口在页脚：客户端按钮读本地日志、格式化、Blob 下载；没有记录时给提示而不是空文件。

## Consequences

- 数据边界仍是「纯本地」：没有网络请求，`actor_id` 恒为 `null`，导出由读者主动触发。
- 事件形状已按上报就绪设计；二期接后端上报服务只需加 sender 与 `actor_id` 回填，不改事件本身。
- 存储不可用（隐私模式 / 配额满）时一律静默降级：埋点失败不能影响答题与结果页。
- 日志上限 300 条，超出丢最旧的；导出文本按 payload 键排序，同一份数据逐字节可复现。
- `page_view` 依赖卸载/隐藏事件，浏览器被强杀时最后一段停留会丢——这是可接受的止损，不额外加心跳。
