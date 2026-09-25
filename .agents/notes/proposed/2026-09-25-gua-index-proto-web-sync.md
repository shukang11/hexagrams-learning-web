# Agent Note: 卦索引原型改动同步回 Web（方案 B：规则下沉 core）

Status: proposed — 原型四处改动需回流 Web，同时把覆/变、世爻、上下卦文案收敛为单一真源

## Problem

`prototypes/gua-index.html` 作为 64 卦速查的设计参考，近期做了四处改动：

1. 对偶卡片右上角的「关系标签」措辞含糊（`变（错卦·六爻全反）` 读起来像在描述**单个**卦，实际描述的是**两卦之间**的关系），需要补上覆/变的释义；
2. 每个卦画像中有一爻用强调色高亮（**世爻**），但没有图例说明；
3. 卦名下的描述 `天天 (乾乾)` 没有标明上/下卦，应为 `上乾（天）`；
4. 帮助文案缺少世爻图例。

把这些改动回流 Web 时暴露出三类结构性障碍：

- **数据双份且不同源**：原型内嵌 `HEX_FULL_DATA`（已有 `scripts/check-proto-hexdata.test.ts` 用 `packages/core` 校验派生字段）；Web 用 `apps/web/src/lib/gua-index-data.ts`。但**覆/变判定**在原型是运行时由 `bits` 计算、在 Web 是 `WENWANG_PAIRS` 里**手写**的 32 条 `relation`+`desc`，`packages/core` 里没有任何对偶关系算法——同一语义两处独立维护。
- **两条卦形渲染路径**：`components/HexagramFigure.astro`（卡片网格使用，**无世爻概念**）与 `pages/gua/index.astro` 内联 `renderHexagramVisual`（仅搜索结果卡使用，是唯一带 `.h-line-shi` 的地方）。`lib/hexagram-html.ts` 的 `renderHexagramFigureHTML` 全仓库零引用，是死代码。
- **门控不统一**：Web 用 `:global(.show-advanced)` 控制进阶面板，而搜索卡里的 `世X 应Y` 文字无条件显示，世爻高亮两边都无门控。

附带发现四个既有瑕疵：`WENWANG_PAIRS` pairIdx 14 的 `desc` 写成「颐**中孚**对变」而该对实为 颐(27)/大过(28)；`lib/hexagram-relations.ts` 第 63-64 行注释重复；`HexagramFigure.astro` 未声明 `showLabels` 却被三个调用方传入；`lib/hexagram-html.ts` 为死代码。

## Alternatives considered

1. **方案 A：逐处手工 port**——只改 Astro 组件里的文案，世爻单独立项。
   否决——覆/变仍是两份真源，渲染路径仍是两条，下次改动还得手工搬，缺陷依旧。
2. **方案 C：以 Web 为真源，原型改为脚本生成**——用构建脚本从 `gua-index-data.ts`/`@hlw/data` 生成原型内嵌数据块。
   不是否决，而是**延后**——治本但改动面最大，且原型的「双击离线可开」约束需要另行设计生成产物形态；先完成方案 B 的规则下沉，方案 C 的生成脚本才有稳定的输入契约。
3. **方案 B（采纳）**——把覆/变算法与世爻语义下沉到 `packages/core`（纯算法），Web 与原型各自消费；文案在视图层装配。既消除真源分裂，又不动原型形态。

## Proposal

### 阶段一：`packages/core` 新增对偶关系纯算法（真源）

新建 `packages/core/src/pair-relations.ts`（经 `src/index.ts` 导出）：

- `zongGuaId(id)` / `cuoGuaId(id)`：综卦（6 bits 反转）、错卦（6 bits 取反），基于已有 `idToBits`；
- `type PairRelation = "覆" | "变"`；
- `pairRelationOf(a, b)`：`zongGuaId(a) === b` → `"覆"`；`cuoGuaId(a) === b` → `"变"`；否则 `null`（同时起到数据守卫作用）；
- `pairRelationHint(relation)`：覆/变的释义串（`覆＝综卦·上下倒转`／`变＝错卦·阴阳全反`）。

注意：乾坤、坎离、颐大过、中孚小过等「纯卦对／自综对」按《序卦传》「非覆即变」判定为 `变`，不引入「既覆又变」第三态。

**不改** `apps/web/src/lib/hexagram-relations.ts`（其 `getCuoGua`/`getZongGua` 面向 `HexagramDetail`，属另一条数据链），只修其重复注释。

### 阶段二：Web 消费 core，删掉手写对偶表

- `apps/web/src/lib/gua-index-data.ts`：`PairItem` 收敛为 `{ pairIdx, firstId, secondId }`；`WENWANG_PAIRS` 由 `pairIdx` 循环生成（文王序两两相耦即 `(2k-1, 2k)`），**删除手写的 `relation` 与 `desc` 两个字段**；
- `apps/web/src/components/gua/WenwangPairsView.astro`：
  - `relation` 改由 `pairRelationOf(pair.firstId, pair.secondId)` 推导；
  - 关系标签文案 → `两卦关系：互覆（综卦·上下倒转）`／`互变（错卦·阴阳全反）`，`title` 拼接「覆/变释义 + 本对机械描述（`A倒转为B（全名A/全名B）`）」——`g1`/`g2` 已在视图内，文案就地装配，无需回数据层；
  - `.rel-bian` 的硬编码紫 `#c084fc` 移除：覆/变**统一使用 `--theme-accent`**，仅以 `↺`/`⇋` 字形与边框样式区分，避免新增设计自由度；
  - 上下卦胶囊改为 `上{upper}（{upperNature}）`／`下{lower}（{lowerNature}）`；
  - 传入 `shi`，移除失效的 `showLabels={false}`。
- `apps/web/src/components/gua/PalaceLadderView.astro`、`MatrixCoordView.astro`：传入 `shi`，移除 `showLabels`。`step-adv-panel`／`cell-adv-info` 的进阶门控保持不变（只控数字标签）。
- `apps/web/src/components/HexagramFigure.astro`：新增可选 `shi?: number`（1..6，初爻为 1）。因为 `displayLines` 经过 `reverse()`，需改为携带 `position` 的对象数组再渲染；命中时输出 `is-shi`。
  - **样式**：`.figure-line.is-shi .seg { background: var(--theme-accent); box-shadow: none; }`——必须显式清掉现有 `box-shadow: 0 0 8px var(--theme-accent-glow)`，遵循原型已确立的结论（世爻仅以强调色 + 满不透明度区分，不叠加光晕/描边）。
- 世爻高亮**默认常驻、不受「进阶象数」开关控制**（按决策）。
- 配套：在文王/八宫视图顶部补一行**常驻图例**「强调色爻＝世爻」，让基础模式用户也能读懂高亮（见 Risks）。

### 阶段三：收敛搜索卡的渲染路径

搜索结果卡目前由内联脚本 `renderHexagramVisual` 拼 HTML，是最后一条游离的卦形渲染路径。改为：

- 服务端预渲染 64 张 `flat-search-card`（隐藏），每张内用 `HexagramFigure` 并携带 `data-search-text`（沿用文王卡/八宫卡的既有模式）；
- 内联脚本的搜索从「构建 HTML」改为「按 `data-search-text` 显隐」；
- 删除 `renderHexagramVisual` 及其 `:global(.hexagram-figure` …其实为 `.hex-visual-mini`/`.h-line*`) 样式块，删除死代码 `apps/web/src/lib/hexagram-html.ts`。
- 搜索卡上下卦文案同步为 `上乾（天）下乾（天）`。

### 阶段四：原型对齐与瑕疵清扫

- `prototypes/gua-index.html`：上下卦文案改为 `上乾（天）· 下乾（天）`（与 Web 逐字一致）；世爻高亮保持常驻；帮助文案保留；更新 CSS 注释——不再声称与正式站 `.h-line-shi` 一致，改指 `HexagramFigure` 的 `is-shi`。
- 修四个既有瑕疵：pair14 描述错误（由阶段二删除手写表**从构造上消除**）；`hexagram-relations.ts` 重复注释；三个调用方的失效 `showLabels`；`hexagram-html.ts` 死代码。

### 阶段五：契约测试（防回归）

- `packages/core/src/pair-relations.test.ts`：`pairRelationOf` 覆盖全部 32 对；断言「纯卦对判为 `变`」；非法输入返回 `null`；
- 扩展 `scripts/check-proto-hexdata.test.ts`：新增 `bits` 与 `idToBits(id)` 逐卦一致的断言。由于原型的关系标签由内嵌 `bits` 运行时计算，这一断言**传递性地**保证「原型覆/变判定 == core 判定」，把两处真正锁死；
- 更新 `apps/web/src/lib/gua-index-data.test.ts`：32 对生成后仍严格覆盖 64 卦、`pairIdx` 连续。

## Acceptance criteria

1. 32 对关系标签在原型与 Web 文案一致，hover 可读到覆/变释义；不存在手写的第二份 `relation`/`desc`。
2. Web 卡片与搜索卡的上下卦文案均为 `上X（象）` 形式，与原型逐字一致。
3. 世爻高亮在 Web 的文王卡、八宫阶梯卡、8×8 方阵、搜索结果卡默认可见且无开关；高亮**不叠加**光晕或描边。
4. pair14 描述正确；`hexagram-relations.ts` 重复注释、三个失效 `showLabels`、`hexagram-html.ts` 均已清除。
5. `bun test` 与 `bun run check`（测试 + Astro 生产构建）全绿；`spec-anchor verify --verbose` 通过。

## Risks

1. **8×8 方阵的可辨识度**：方阵单元格很小，世爻高亮可能与既有 `--theme-accent-glow` 视觉混淆。缓解：按原型结论在 `is-shi` 上 `box-shadow: none`，并在真机/构建产物上目视核对两种主题（素宣 / 玄墨）。
2. **世爻常驻但无图例**：基础模式用户可能对一条变色爻感到困惑（正是这轮反馈的起因）。缓解：阶段二加常驻图例「强调色爻＝世爻」；若图例位置在讨论中被否，则退化为给世爻爻线加 `title` 提示（原型已具备该提示）。
3. **搜索路径重构的影响面**：阶段三把搜索从「构建 DOM」改为「显隐 DOM」，会改动 `pages/gua/index.astro` 内联脚本的搜索分支。缓解：作为独立一步落地并单独验证搜索（卦名／全称／slug／`#id`／五行／宫位／关键词／上下卦名）。
4. **`PairItem` 结构变更**：`WenwangPairsView` 是唯一消费者，但 `gua-index-data.test.ts` 与 `index.astro` 的 `idToPair` 构建依赖它。缓解：同一次提交内改完并跑测试。
5. **机械描述丢失人文旁注**：原手写 `desc` 含「坎离为上下经界」一类旁注，机械生成会丢失。缓解：`WenwangPairsView` 保留一个可选 `note` 映射（预计不超过 4 条），不属于算法真源。

## Out of scope

- 方案 C（从 Web 生成原型内嵌数据）；
- `apps/web/src/lib/hexagram-relations.ts` 迁移到 core（`getCuoGua`/`getZongGua` 依赖 `@hlw/data` 的 `HexagramDetail`，属独立重构）；
- 世爻在 wiki 交互组件（`HexagramCompareView`/`HexagramView`）中的呈现——`shi` 为可选 prop，这些组件不传即不显示；
- 六爻起卦语境下的动爻/旺衰（与世爻**位置**无关，见讨论记录）。
