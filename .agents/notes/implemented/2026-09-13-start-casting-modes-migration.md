# Agent Note: /start 原型迁移 + core 卦序对齐（文王卦序 P0 修复）

Status: implemented — 2026-09-13 完成：① core 卦 id 由二进制序修正为文王卦序（63/64 错位修复）；② 数字起卦/时间起卦进 core（castByNumbers/castByTime）；③ share src 扩展 number/time；④ web /start 迁移为 4 模式；⑤ 顺带修复 share 空对象树摇回归

## Problem

1. **（P0，先于迁移发现）core 卦 id 与 data 文王卦序错位**：`bitsToId` 用 6 bits 二进制值+1（坤=1 乾=64），而 data/from-gua/docs 契约是文王卦序（乾=1 坤=2）。起任何卦 → 结果页取错卦（乾卦显示未济、鼎卦显示困）。影响 `/start`、`/result`、历史签名、CLI、共享链接。core 无 hexagram.test.ts，share 测试只测编码往返不自证卦名 —— 潜伏至今。
2. **web /start 只有 2 种模式**（原型有 4 种：铜钱/手工/数字/时间），数字与时间在原型里是 mock（固定火风鼎）。
3. **（迁移前已修）`buildResultHref({lines, question})` 被 Rollup 树摇剪成 `{}`**：encodeShare 只读 h/m/src，未知字段被类型感知裁剪 → 运行时报错，起卦主按钮生产失效（详见当日实现会话）。

## Alternatives considered

- 卦序：改 data 为二进制序？（否决，文王卦序是产品口径）；页面侧加映射救 `/start`？（否决，/result、CLI、share 还原不受控）；core 内置 `WENWANG_BITS` 静态表（采纳，文王卦序 64=8×8 全组合，表已生成且 64/64 验证）。
- share 是否 bump v：新编码是错误修正而非协议演进，旧链接无可挽回价值，v 保持 1（解码按 h/m 复原可自验）。
- 时间起卦农历换算：自写干支表（易错、大）vs lunar-typescript@1.8.6（纯 TS、无依赖、edge 兼容，采纳）；公历简化非梅花正法（否决）。

## Decision

### core `packages/core`

- `wenwang-bits.ts`（新增）：`WENWANG_BITS[64]`（id-1 → 6 bits，初爻→上爻）+ `WENWANG_TAG_TO_ID`（上下卦组合反查）。生成器：`packages/data/scripts/gen-wenwang-bits.ts`（真源 data summary）。
- `hexagram.ts`：`bitsToId` 查表反查（不再用二进制+1）；`idToBits` 查表；`trigramIndex` 修正为「初爻×4 中×2 上×1」（顺带修复 `linesToTrigrams` 上下卦颠倒的隐性 bug）；保留 `TRIGRAM_BY_BITS`。
- `casting.ts`：新增 `castByNumbers(n1, n2)`（先天八卦数：n1%8 上卦、n2%8 下卦、和%6 动爻，余 0→8/6；纯函数）与 `castByTime(date?)`（年支序+农历月+农历日 → 上卦；+时辰序 → 下卦/动爻；依赖 lunar-typescript，动态 import 保持静态优先）。
- `types.ts`：`CastingSource = "random" | "manual" | "number" | "time"`；`CastingResult.source` 与 `SharePayload.src` 同步。
- `share.ts`：encode/decode src 白名单加 number/time（v 不变）。
- 测试：`hexagram.test.ts`（新增，64 卦往返、关键卦、变卦推导）；`casting.test.ts`（数字/时间起卦确定性用例）；`share.test.ts`（新 src 往返 + 卦名对齐断言）。

### web `apps/web/src/pages/start.astro`

- Tab 扩为 4 个；`switchTab` 泛化；新增「数字起卦」「时间起卦」面板（输入+即时预览+完成跳转）。
- 共用 `renderHexagramPair(result, prefix)` 渲染本卦/变卦图。
- 时间面板显示当前农历时空标签；`btn-time-auto`/`btn-number-auto` 触发重算。
- 完成跳转沿用 `buildHrefFromLines(lines, src, question)`（src 在新模式传 "number"/"time"）。

### 顺带修复（同会话）

- share 树摇回归：`buildResultHref` 只收 `{h,m,src}`，问事走 `?q=`；新增 `url.test.ts` + `bundle-guard.test.ts` 守护。
- `coinLines.push(line.value)` → `coinLines.push(line)`（一键摇卦推入 undefined）。

## Consequences

- 64 tests 全绿（含新增 hexagram/casting/share/url 用例）；`bun run check` 通过。
- 起卦链路正确：乾→1、坤→2、鼎静卦→50；数字 38/15→蹇(39)五爻动→谦(15)；时间 2026-09-13 亥→困(47)上爻动→讼(6)（与手算一致）。
- 构建产物：lunar-typescript 独立 chunk（~287KB）按需加载，首屏不受影响；4 tab 全量可交互；share 空对象不再出现。
- 历史旧记录（按旧码 id 签名）与新语义并存，去重签名不受影响（签名独立于卦名），无需迁移；旧分享链接按新语义解码（原本即是错卦）。

## 待办

- data 侧联防守护：`packages/data` 的 generated.test.ts 对照 core 导出的 wenwang 表做一致性校验（防 from-gua 改数据时表过期）。
- CLI 支持 `--number` / `--time`（低优先级）。