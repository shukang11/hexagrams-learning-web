# Agent Note: 卦索引原型改动同步回 Web（规则下沉 core）

Status: implemented — 覆/变与世爻语义已收敛到 core 与 HexagramFigure，原型与生产端文案一致

## Problem

`prototypes/gua-index.html` 作为 64 卦速查的设计参考，做过四处改动，需要回流 Web：

1. 对偶卡片右上角的「关系标签」措辞含糊（`变（错卦·六爻全反）` 读起来像在描述**单个**卦，实际描述的是**两卦之间**的关系），需要补上覆/变的释义；
2. 每个卦画像中有一爻用强调色高亮（**世爻**），但没有图例说明；
3. 卦名下的描述 `天天 (乾乾)` 没有标明上/下卦，应为 `上乾（天）`；
4. 帮助文案缺少世爻图例。

回流时暴露出三类结构性障碍：

- **数据双份且不同源**：原型内嵌 `HEX_FULL_DATA`（已有 `scripts/check-proto-hexdata.test.ts` 用 `packages/core` 校验派生字段）；Web 用 `apps/web/src/lib/gua-index-data.ts`。但**覆/变判定**在原型是运行时由 `bits` 计算、在 Web 是 `WENWANG_PAIRS` 里**手写**的 32 条 `relation`+`desc`，`packages/core` 里没有任何对偶关系算法——同一语义两处独立维护。
- **两条卦形渲染路径**：`components/HexagramFigure.astro`（卡片网格使用，**无世爻概念**）与 `pages/gua/index.astro` 内联 `renderHexagramVisual`（仅搜索结果卡使用，是唯一带 `.h-line-shi` 的地方）。`lib/hexagram-html.ts` 的 `renderHexagramFigureHTML` 全仓库零引用，是死代码。
- **门控不统一**：Web 用 `:global(.show-advanced)` 控制进阶面板，而搜索卡里的 `世X 应Y` 文字无条件显示，世爻高亮两边都无门控。

附带发现四个既有瑕疵：`WENWANG_PAIRS` pairIdx 14 的 `desc` 写成「颐**中孚**对变」而该对实为 颐(27)/大过(28)；`lib/hexagram-relations.ts` 第 63-64 行注释重复；`HexagramFigure.astro` 未声明 `showLabels` 却被三个调用方传入；`lib/hexagram-html.ts` 为死代码。

## Alternatives considered

1. **方案 A：逐处手工 port**——只改 Astro 组件里的文案，世爻单独立项。
   否决——覆/变仍是两份真源，渲染路径仍是两条，下次改动还得手工搬，缺陷依旧。
2. **方案 C：以 Web 为真源，原型改为脚本生成**——用构建脚本从 `gua-index-data.ts`/`@hlw/data` 生成原型内嵌数据块。
   不是否决，而是**延后**——治本但改动面最大，且原型「双击离线可开」约束需要另行设计生成产物形态；先完成规则下沉，方案 C 的生成脚本才有稳定输入契约。
3. **方案 B（采纳）**——把覆/变算法与世爻语义下沉到 `packages/core`（纯算法），Web 与原型各自消费，文案在视图层装配。

## Decision

按方案 B 分五步落地：

1. **规则下沉**：新建 `packages/core/src/pair-relations.ts`——`zongGuaId` / `cuoGuaId` / `pairRelationOf(a,b)` → `"覆" | "变" | null` / `PAIR_RELATION_META`（`label` + `hint`）。按《序卦传》「非覆即变」，既济/未济、泰/否这类同时互为综卦与错卦的卦对取「覆」，不引入第三态。
2. **Web 改为消费 core**：`PairItem` 收敛为 `{ pairIdx, firstId, secondId }`，`WENWANG_PAIRS` 由 `(2k-1, 2k)` 循环生成，**删除手写的 32 条 `relation` + `desc`**；关系标签改为 `↺ 两卦关系：互覆（综卦）`（tooltip 承载覆/变释义 + 本对机械描述），覆/变改用 `--theme-accent` 配实线/虚线边框区分，不再使用硬编码紫 `#c084fc`；上下卦文案统一为 `上乾（天）`。
3. **世爻高亮进 Web**：`HexagramFigure.astro` 新增可选 `shi`（爻位改为携带 `position` 后再反转），命中时输出 `is-shi`；样式**显式 `box-shadow: none`**，仅以强调色区分，不叠加光晕（沿用原型结论）。世爻高亮**默认常驻、不随「进阶象数」开关显隐**，并在页面补常驻图例「卦画像中强调色爻为世爻」；「进阶象数」开关此后只控制数字型标签。
4. **收敛渲染路径**：搜索结果卡改为**服务端预渲染 64 张**并携带 `data-search-text`，内联脚本只按命中显隐；删除内联 `renderHexagramVisual` 与 `.hex-visual-mini` 样式。`/gua` 页从此只剩 `HexagramFigure` 一条卦形渲染路径。
5. **契约测试**：`packages/core/src/pair-relations.test.ts`（32 对基线 + 纯卦对 + 非法输入）；`scripts/check-proto-hexdata.test.ts` 新增「bits 与 `idToBits` 一致」与「文王 32 对偶关系标签与 `pairRelationOf` 一致」两条断言，把原型运行时判定与 core 判定直接锁死。

实施中的三处偏差（均为过程中的发现或必要延伸，已超出原计划）：

- **额外修复一个可见 bug**：`pages/gua/index.astro` 自行拼接卦全名（`${象}${象}${名}`），八纯卦被拼成「天天乾」「地地坤」，页面长期显示错误全名。改为调用 core 的 `hexagramFullName`。
- **额外删除一个死文件**：`lib/hexagram-style.ts` 仅被待删的 `hexagram-html.ts` 引用，随之成为孤立死代码，一并删除。
- **检索面调整**：因卡片新增可见的「上乾（天）」标签，`data-search-text` 补入 `上X` / `下X` 轴词，使新标签可被检索；空状态改为常驻元素并用 `textContent` 注入查询串，消除原先的 `innerHTML` 拼接。

## Consequences

- **单一真源成立**：覆/变判定只有 `packages/core/src/pair-relations.ts` 一处；原型与生产端的判定一致性由契测断言保证，任一侧的 bits 或算法改动都会被门禁拦下。
- **pair14 类错字从构造上消失**：手写 `relation`/`desc` 表被删除后，该类错误不再有产生位置。
- **`HexagramFigure` 成为卦形渲染的唯一出口**：世爻、主题配色、光晕策略只维护一份；原型注释与生产端的对应关系也已更正。
- **行为变化**：`/gua` 页纯卦全名由「天天乾」变为「乾为天」；搜索卡不再由客户端拼 DOM（页面少了一个内嵌 JSON 数据块）；世爻高亮为常驻可见。
- **门禁**：`bun test` 173 pass / 0 fail，`bun run check`（测试 + Astro 生产构建）与 `spec-anchor verify --verbose` 均通过。
- **残余风险与后续**：
  1. 世爻高亮在 8×8 经纬方阵中的可辨识度，以及素宣/玄墨两套主题下的观感，仅做了结构核对（`is-shi` 已渲染、光晕已清），**未做浏览器目视确认**；
  2. `/gua` 页全名修复目前由 core 单测与 `check-proto-hexdata` 间接保护，尚无直接针对该页面的守卫；若要硬约束，需把 `dataMap` 构造抽成可测的纯函数；
  3. 方案 C（从 Web 生成原型内嵌数据块）仍未做，原型与 Web 的静态数据依旧各存一份。
