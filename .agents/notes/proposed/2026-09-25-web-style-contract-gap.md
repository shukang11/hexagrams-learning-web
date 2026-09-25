# Agent Note: 生产端样式契约缺口（atoms 层缺失与 markup/CSS 漂移）

Status: proposed（代码已全部落地，仅剩双主题/窄屏目视验收未完成）—— 详见「实施进度」

## Problem

## 实施进度（本轮记录）

> 本轮**明确未修**的遗留项已集中登记在
> [2026-09-26-followups-style-contract.md](./2026-09-26-followups-style-contract.md)。

验收清单第 1、2、6 条已达成；第 3、4 条（双主题与 `≤640px` 目视逐屏）需人工在浏览器完成，
第 5 条（铜钱视觉）由门禁豁免固定，本轮未触碰其样式。

### A. `/result` 整体重建（已完成）

**决策：重写而非修补。** 依据 `docs/architecture.md` §3 主链路，`/result` 的规格**不含三维/五维决策看板** ——
只有「本卦/动爻/变卦 图与原文 → 格式选择 → 提示词导出」。原页面的「当下势能定性 / 关键变数 / 行动准则」
三卡是写死鼎卦的演示文案、无任何数据来源，且永远无法反映实际所起之卦（违反 §0 四态与 §4 文案规范），
故**整块删除**；写死的「当前测得 1 个动爻（六五动）」也同样删除，改为按 `changingLines.length` 真实计算。

重建后的契约（`pages/result.astro`，模板与 `<script>` 全部重写）：

| 项 | 重建前 | 重建后 |
|----|--------|--------|
| 六爻排盘 | `.modern-yao-deck` 不存在 → 永远显示硬编码鼎卦 | 绑定 `#primary-yao-list` / `#changed-yao-list`，逐爻由 `core` 的 `lines` / `changingLines` 生成 |
| 卦名 / 卦辞 / 大象 | 硬编码「火风鼎/天风姤」与鼎卦文案 | 本变卦名、卦辞、大象均来自 `/data/hexagrams/{id}.json` |
| 动爻爻辞 | `#moving-yaoci-container` 不存在 | 存在，且取自 `detail.yaoci[动爻位]` |
| 提示词预览 | `#ai-prompt-preview` 不存在 | 存在，text/json/prompt 三档走 `buildPromptTemplate` / `buildJsonTemplate` |
| 内联 handler | 10 处 `onclick/onchange` → 4 个函数全仓库不存在（点击即 ReferenceError） | 全部 `addEventListener`，`css-contract` 新增门禁禁止回潮 |
| 提示反馈 | 6 处阻塞式 `alert()` | 复用 `/history` 的 toast（§4.3） |
| 原型死链 | `href="start.html"` / `href="gua-detail.html"` | `/start` 与动态 `/gua/${slug}` |

**证据**（`h=50&m=5` 实算）：`lines = [8,7,7,7,6,7]`，六五为唯一老阴(6)；本卦
`linesToHexagramId` 回算 = 50 ✓；变卦翻转 `[8,7,7,7,7,7]` 与 `idToBaseLines(44)` 逐位相等 ✓；
静卦场景 `changedHexagramId === primaryHexagramId`，已由 `hasChanged` 分支处理。

`xiang` 字段含 Markdown（`**大象**：…` + `**小象**：- 列表`），直接 `textContent` 会露出字面 `**` 与 `-`；
新增 `extractDaxiang()`（`lib/hexagram-detail.ts`）**复用既有** `parseXiang()` 提取大象一句，不重复解析逻辑。

### B. 分叉裁决：五行/关系语义色 → 新增 token（已完成）

选「新增 token 走双主题」而非「收敛到现有 9 色」。理由：金木水火土是**领域固有语义**，
不是装饰色；硬塞进 ok/warn/danger 会破坏语义映射，且五色无法压进九色而不产生歧义。

新增 `--sa-wuxing-{jin,mu,shui,huo,tu}` 与 `--sa-relation-{chun,youhun,guihun}`，
每个元素带「前景 + `-bg` + `-line`」三件套，浅/暗主题各一套取值（暗色档位整体提亮保对比度）。
替换 11 处硬编码：`PalaceLadderView`(6)、`WenwangPairsView`(5)、`gua/index`(3)。

### C. 补门禁（已完成）

1. **新增 `apps/web/src/link-contract.test.ts`**：扫 `.astro` 静态 `href`/`src`，断言命中 Astro 路由或
   `public/` 资源；并单列一条禁止引用 `prototypes/*.html`。**它确实红了** —— 精确报出
   `result.astro:27 start.html`、`result.astro:242 gua-detail.html`，无其它误报。
2. **`css-contract.test.ts` 新增两条**：
   - 禁止 `alert()` 与内联 `on*=` handler（剔除注释后再判，避免文档说明误报）；
   - 禁止硬编码十六进制颜色，仅按「文件 + 选择器块」精确豁免 `start.astro` 的三枚铜钱
     （`--sa-*` 外的金属明暗阶需刻意不随主题翻转）。已验证：在铜钱块外插入 `#123456` 会被拦下。
3. `KNOWN_UNSTYLED` 清空（10 个类名已随重建补样式或改名）。
4. **`link-contract.test.ts` 新增两条运行时健全性断言**（针对 `start.astro` 的整页死亡缺陷）：
   - **未声明的裸标识符**：找 `<script>` 中 `foo?.` 形式但本文件从未声明的标识符，
     已处理 TS 类型标注、解构、剩余参数、箭头/函数声明参数，避免把参数误报；
   - **不可达的 `#id`**：`getElementById("x")` 的 x 必须存在于**全仓库 `.astro` 的 id 并集**
     （id 可能在子组件里，如 `#guaxuge-banner` 在 `GuaxugeBanner.astro`），
     无 `?.` 容忍的直接使用才拦下。

   两条都已反向验证：重新注入 `tabCoin?.` 会被精确报出 `start.astro:441`。

### D. 清理死代码（已完成）

删除 4 个零引用组件：`ResultActionBar` / `HexagramComparePanel` / `MovingLinesBadgeGroup` / `HexagramSvg`
（全仓库引用数均为 0）。

### E. 顺带修复

`history.astro:279` 的 `alert("导入失败…")` → toast，并按 §4.2 改写为「发生了什么 + 怎么办」。

### 验证结果

- `bun run check`：**192 pass / 0 fail** + **89 page(s) built**，无错误。
  （新增门禁：`link-contract` 4 条 + `css-contract` 2 条 + `result-contract` 5 条 = +11）
- 四项门禁均已验证**不是空断言**：
  - `link-contract` 死链条：曾精确报出 `result.astro` 的两个 `.html` 死链；
  - `link-contract` 未声明标识符条：注入 `tabCoin?.` 后精确报出 `start.astro:441`；
  - `css-contract` 硬编码颜色条：在铜钱块外插入 `#123456` 会被拦下；
  - `result-contract` 的 `saveHistory` 契约条：改回错误对象形态会失败。
- 构建产物 `/result/index.html` 残留扫描：`火风鼎`/`天风姤`/`start.html`/`gua-detail.html`/`alert(`/`onclick=` 均为 **0**；
  新结构 `primary-yao-list`/`changed-yao-list`/`rule-summary`/`ai-prompt-preview`/`moving-yaoci-container` 均存在。
- `/result` 仅加载 **9.2KB** 脚本；`/data/hexagrams/{id}.json` 64 个端点齐全。
- **待人工完成**：双主题与 `≤640px` 逐屏目视验收（Acceptance #3/#4）。

### 发现并修复的额外缺陷（不在原 note 清单内）

除上述 5 条 Proposal 外，重建过程中实测发现三处原本被掩盖的真实缺陷：

0. **`start.astro` 整页脚本死亡（用户可见：点什么都不反应）** ——
   第 439–440 行引用**从未声明**的 `tabCoin` / `tabManual`：

   ```js
   tabCoin?.addEventListener("click", () => switchTab("coin"));
   ```

   `?.` 只保护「值是 null」，**不保护「标识符根本不存在」**——未声明的裸标识符会立即抛
   `ReferenceError`，整个 `<script>` 模块中止，页面上**所有** handler 都不注册。
   起卦页四种模式（铜钱/手动/数字/时间）、掷币、提交全部无响应，而
   `bun test` / `astro build` / `astro check` 全绿（它们不执行浏览器脚本）。

   修复：改为遍历 `tabs` 映射逐个绑定（`tabs[mode].tab?.addEventListener`），
   与已有的 `tabs` 结构同源，不再引入游离变量。
   并新增门禁（见下 C.4）防回潮——已验证：重新注入 `tabCoin?.` 会被精确报出。

1. **`saveHistory` 参数形态错误** —— 原页传的是 `{createdAt, question, payload, …}` 对象，
   而 `lib/storage.ts` 的 `saveHistory(result: CastingResult)` 只收 `CastingResult`；
   即使模板补全，历史保存也会静默失败。已修为 `saveHistory(result)`，并加测试固定该契约。
2. **`xiang` 字段是带 Markdown 的正文**（`**大象**：…` + `**小象**：- 列表`），
   直接 `textContent` 会把字面 `**` 与 `-` 渲染给用户。
   新增 `extractDaxiang()`（`lib/hexagram-detail.ts`），内部**复用既有** `parseXiang()`，不重复解析逻辑。

## Original problem statement (below, 保留供追溯)


`apps/web` 的样式只在「原型 → 生产」的第一跳做对了一半：token 层与主题层搬过来了，**atoms 组件层从未搬过来**。于是出现三类可见缺陷，且 `bun test`（173 pass）与 `bun run check` 全绿——因为没有任何门禁在检查「类名是否有定义」。

审计方法：逐个 `.astro`/`.ts` 收集 `class="..."`（含 JS 模板串里的 `class="..."` 与 `${}` 插值）、`class:list`、`classList.*`、`querySelector('.x')`，与所有 `.css`／`<style>` 块里出现的 `.class` 求差集；再对所有 `var(--x)` 求「无定义且无 fallback」的差集。该脚本已沉淀为 `apps/web/src/styles/css-contract.test.ts` 门禁。

### 1. 组件层整体失效（最严重）

`components/Card.astro`、`Button.astro`、`Badge.astro` 输出 `sa-card`／`sa-btn--primary`／`sa-badge--moving` 等类名，`prototypes/styles/components-atoms.css` 里都有定义，**但 `apps/web/src/styles/` 下一个都没有**。也就是说：全站每一张卡片、每一个按钮、每一个徽章此前都是无样式的裸元素。`Badge.astro` 的四个 variant、`Card.astro` 的 `--subtle/--glow` 在原型层同样没有定义（`prototypes/start.html` 根本不用这些类名），属于 web 侧新造但两处都没实现。

### 2. `/start` 与 `/history` 的 `var()` 全部失效

两个页面的 `<style>` 块消费了 15 个**从未定义过**的 token 名，共 45 处：

| 误用名 | 真源名 |
|--------|--------|
| `--sa-text-muted` | `--sa-muted` |
| `--sa-text-primary` / `--sa-text-secondary` | `--sa-text` / `--sa-muted` |
| `--sa-text-xs` / `--sa-text-sm` / `--sa-text-base` / `--sa-text-3xl` | `--sa-text-meta` / `--sa-text-label` / `--sa-text-copy` / `--sa-text-display` |
| `--sa-motion-fast` / `--sa-motion-normal` / `--sa-motion-snappy` | `--sa-motion-duration-fast` / `--sa-motion-duration-normal` |
| `--sa-space-12` / `--sa-space-3xl` | `--sa-space-8` / `--sa-space-7` |
| `--sa-bg-subtle` / `--sa-border-default` | `--sa-surface-subtle` / `--sa-line` |
| `--sa-color-vermilion` | `--sa-accent` |

`var()` 未定义且无 fallback 时整条声明作废，所以「字号全部回落继承值、动效全部 0ms、当前爻位高亮失效」同时发生。另有 5 处 `var(--sa-accent-soft))`（多一个右括号）语法错误，同样静默丢弃整条声明。

### 3. markup 与 CSS 漂移

- `pages/gua/[slug].astro` 的 markup 用 `chain-cards/chain-card/chain-role/chain-link/chain-jump/chain-empty/chain-name/chain-main-info/chain-curr-name/chain-curr-tuan` 与 `section-label-group/section-sub-title/section-main-title`，但 `styles/gua-detail.css` 里写的是 `.xugua-node/.xugua-role/.xugua-main/.xugua-info/...` 与 `.section-head/.section-title/.section-subtitle`。两侧同在 commit `cbea04e`（解耦单卦详情页）引入，改名只做了一半。`.detail-sticky-tabs/.tabs-inner/.tab-num` 对应的 CSS 则叫 `.sticky-tab-wrapper/.tabs-container`（且没有 `.tab-num`）。结果：「序卦因果链」整块与吸顶维度 Tab 条无样式。
- `/gua`（`header-main-title`、`tab-title`、`lens-main-views-wrapper`、`toggle-label-text`）、`/history`（`banner-right`，左半有定义右半没有）、`/wiki`（`doc-body--mdx`、`lib/markdown.ts` 生成的 `md-mermaid`）同类。
- `my-6` / `not-prose` 是 Tailwind Typography 残留：仓库里既没有 Tailwind 也没有 `.prose`，属死类。
- 其余多为继承型 marker（`guaxuge-icon`、`hex-xiang-text`、`cell-adv-shi`、`empty-cell`、`step-figure-center`、`cast-panel`、`coin-stage-card`、`flat-card-figure` …）；`js-meta-pill`／`sample-tag` 是纯 JS 钩子。

### 4. `/result` 不是「缺样式」，是半迁移的原型页（阻断项）

`pages/result.astro` 的模板是 `prototypes/result.html` 的静态演示稿：硬编码「火风鼎（第 50 卦）／天风姤（第 44 卦）」、三维决策看板写死鼎卦文案、`href="start.html"` 与 `href="gua-detail.html"` 两个原型死链、以及 `onclick="alert(...)"` 占位。

而它的 `<script>` 已按一套**新结构**去更新该模板，两者对不上：

- `#res-daxiang`（大象）、`#res-tuanci`（彖辞）、`#moving-yaoci-container`（动爻爻辞）、`#ai-prompt-preview`（提示词预览）、`#btn-copy-link`／`#btn-copy-ai`／`#btn-format-text`／`#btn-format-json` —— 这些 `getElementById` 目标在模板中**都不存在**；
- `renderYaoDeck(".gua-box-card.primary .modern-yao-deck", …)` 与 `.gua-box-card.secondary` —— `.modern-yao-deck` 不存在，变卦卡也没有 `secondary` 类，所以**六爻排盘永远是硬编码的鼎卦**，与实际所起之卦无关；
- 内联 `onclick="copyCurrentFormat()"` / `onchange="switchFormat(…)"` / `onchange="updatePromptRole(…)` / `onclick="toggleDemoStaticMode()"` 四个函数**在全仓库没有定义**，点击即 `ReferenceError`；
- `.proto-navbar` / `.proto-nav-link` / `.proto-status-banner` 等 CSS 已无任何 markup 使用。

结论：`/result` 需要按 `docs/architecture.md` 的 `/result` 链路整体重建（模板与脚本重新对齐），**不是补 CSS 能解决的**。在重建前，其 10 个仅存在于 JS 字符串中的类名登记在 `css-contract.test.ts` 的 `KNOWN_UNSTYLED` 清单里，既不掩盖问题，也保证该页新增的未定义类仍会被拦下。

### 5. 与 DESIGN.md 的其它已确认偏差（本轮已修）

- `global.css`：`.nav a` 过渡 `220ms`、`.tab-btn` 过渡 `180ms` → 归入 §5.2 档位（`--sa-motion-duration-fast`）；`:focus-visible` `3px` → §6 的 `2px` + `var(--theme-accent)`；`.section-title`／`.card h3,h4` 补宋体（§3.1 heading 角色）；`.brand h1`／`.hero h2` 改用 `var(--sa-font-serif)` 而非硬编码字体栈；`.yao-line__segment` 底色由灰 `--sa-text-faint` 改为 §8 要求的 `--hf-line-color`（接近主文字色）。
- `Layout.astro`：顶栏导航链接与主题切换按钮补 ≥44px 触控热区（§6/§9.2）；`768px` 断点并入 900。
- 15 处越档断点（`1024/860/840/768/720/600/480`）全部收敛到 §9.1 允许的 `900/640/560`。
- 6 处冗余 hex fallback（`var(--sa-danger, #d94b41)` 等）删除——token 已定义，fallback 只会掩盖真实 token 名写错。
- `--sa-radius-xl` 此前只存在于生产端，已回填 `prototypes/styles/tokens-vars.css` 保持两处同源。

### 6. 门禁缺口

- 没有任何测试检查「类名是否有定义」「token 名是否存在」「CSS 声明是否语法完好」——这正是上述问题能长期静默的原因。
- **没有任何页面级死链检查**（`packages/data/scripts/gua-content.test.ts` 的 `DeadLinkIssue` 只管 `gua/` 正文里的链接），所以 `result.astro` 的 `start.html` / `gua-detail.html` 一直没被发现。AGENTS.md 声称 `bun test` 覆盖「死链」，实际不覆盖页面 `href`。
- 四个从未被引用的组件：`ResultActionBar.astro`、`HexagramComparePanel.astro`、`MovingLinesBadgeGroup.astro`、`HexagramSvg.astro`。

### 已落地的修复（fork A：以 markup 为准改名 CSS）

1. **新增 `apps/web/src/styles/components.css`**：把原型 atoms 层落成生产端真源，覆盖 `.sa-card`（`--subtle/--glow/--link`）、`.sa-btn`（primary/secondary/ghost/danger/sm/lg/disabled）、`.sa-btn-group`（§8.2）、`.sa-badge`（primary/secondary/accent/moving/empty/sm）、`.sa-field`、`.sa-tabs`、`.sa-alert`、`.sa-empty`、`.sa-stepper`；只消费 token，无 cyber-zen 分支，卡片悬浮位移只对可交互卡片生效（§7）。
2. `global.css` 接入该层，并把 `.btn`／`.btn.secondary` 对齐 §8（accent 渐变底 + 白字 + radius-md；禁用态 opacity 0.58）。
3. 修掉 `/start` 5 处 `var(...))`；15 个误用 token 名在 4 个文件内收敛到真源（46 处）。
4. `/gua/[slug]` 的序卦链与吸顶 Tab 按 markup 改名并补样式（`.chain-*`、`.section-label-group/.section-main-title/.section-sub-title`、`.detail-sticky-tabs/.tabs-inner/.tab-num`，含 44px 热区）；删掉成片的死 `.xugua-*`／`.arrow-*`。
5. `/gua`、`/history`、`/start`、`/wiki`、gua 组件的缺样式类逐处补齐或给出真实职责；`ladder-footer`/`stage-actions`/`manual-actions` 按 §8.2 统一 16px 间距。
6. 纯 JS 钩子改 `js-` 前缀约定（`js-sample-tag`），Tailwind 残留（`my-6`/`not-prose`）删除。
7. **新增 `apps/web/src/styles/css-contract.test.ts`** 门禁七条：token 无定义无 fallback、class 无定义（`js-` 钩子与已知缺口除外）、声明括号平衡、冗余 hex fallback、断点只有 900/640/560、页内不得新增 `--theme-*` 真源、生产端与原型基础令牌同源；并含「已知缺口清单不许变陈货」的自检。
8. 三枚铜钱的视觉（`.coin-item/.coin-inner/.coin-char/.coin-hole` 及金色渐变）**一字未动**，按裁决保留。

## Alternatives considered

1. **把 `prototypes/styles/components-atoms.css` 直接拷进生产端。**
   否决——原型里带 `cyber-zen` 分支（§1.3 已废弃）、卡片一律 hover 位移（§7 拒绝装饰性动效）、`--sa-warn` 被当作提示条文字色（§1.1 明确禁止 warn 承载正文）。改为同源改写。
2. **重写三个组件改用 `.card` / `.btn` 旧体系，废弃 `sa-*`。**
   否决——§8.2 已把 `.sa-btn-group` 写进契约，`sa-btn` 的 variant 集更全；且要改全站 markup。保持 `sa-*` 为准，`.btn` 退化为兼容别名。
3. **给 15 个误用 token 名补一组 `--sa-text-xs` 之类别名，不动页面。**
   否决——`--sa-space-12`／`--sa-text-3xl` 这类别名等于在 §2.3／§3.1 之外新增尺度档位，把「不许造新值」从规则降格为建议。改为就地收敛到真源名。
4. **只删掉没有定义的类名，不补样式。**
   部分采纳——`my-6`/`not-prose` 确属死类已删；但 `.chain-*`／`yaoci-*`／`yao-strip-item` 承载页面主内容结构（序卦链、动爻辞），删类名等于放弃这些区块的版式。
5. **为 `/result` 补上那 10 个类的样式，让门禁转绿。**
   否决——该页的 4 个内联 handler 函数不存在、8 处 `getElementById` 目标不存在，六爻排盘与卦辞/彖辞根本不更新。补 CSS 会让页面「看起来能用」，是最坏结果。
6. **把 `/result` 的未定义类也塞进门禁的全局豁免。**
   否决——那会让门禁在该页完全失效。改为**按类名精确登记** 10 个 `KNOWN_UNSTYLED`，并加一条「清单不许变陈货」的自检，新增类名仍会被拦下。

## Proposal

1. **`/result` 整体重建（阻断项，需先定规格）**：模板与 `<script>` 对齐——六爻排盘改为绑定存在的容器（`modern-yao-deck` + 变卦卡 `secondary`）、补 `#res-daxiang`/`#res-tuanci`/`#moving-yaoci-container`/`#ai-prompt-preview` 与格式/复制按钮，四个内联 handler 改为 `addEventListener` 或恢复为 `window.*`；同时移除硬编码的鼎卦演示文案、两个原型死链与 `alert()` 占位。重建后清空 `KNOWN_UNSTYLED` 并同步补样式。
2. **裁决分叉 B：11 处五行/关系语义色**（`PalaceLadderView`、`WenwangPairsView` 的 `#eab308/#22c55e/#60a5fa/#f87171/#d97706` 与 `gua/index` 的 `#2b72ba/#8e44ad/#27ae60`）是否新增 token（如 `--sa-element-*` 等 + 双主题取值，需同步改 DESIGN.md §1.1 与 `prototypes/styles/tokens-*.css`），还是收敛到现有 9 个语义色。现状是违反 §1.2「禁止硬编码十六进制」且在暗色主题下不跟随翻转。
3. **补页面级死链门禁**：扫描 `apps/web/src/**/*.astro` 的静态 `href`/`src`，断言指向存在的页面或静态资源；先把 `start.html`/`gua-detail.html` 暴露出来。
4. **清理死代码**：`ResultActionBar.astro`、`HexagramComparePanel.astro`、`MovingLinesBadgeGroup.astro`、`HexagramSvg.astro`，以及 `global.css` 中已无 markup 使用的 `.container`／`.page-header`／`.hero`／`.grid`／`.split` 等遗留类。
5. **`--sa-space-*` 快捷别名收敛**：`--sa-space-xs/sm/md/lg/xl/2xl` 与 `--sa-font-xs/sm/md/lg/xl` 在原型与生产端都有，属「同一档位两个名字」，建议统一到 `--sa-space-N`／`--sa-text-*`。

## Acceptance criteria

1. `css-contract.test.ts` 全绿；注入一个未定义类名能让它失败（已验证）；`KNOWN_UNSTYLED` 清空。
2. `bun test` 181 pass / 0 fail；`bun run --cwd apps/web build` 89 pages 通过。
3. `/`、`/start`（四种起卦模式）、`/result`、`/gua`、`/gua/[slug]`（三个 Tab）、`/wiki/[slug]`、`/history` 在 light 与 zen-dark 两主题下目视确认无裸元素、无未定义声明。
4. `≤640px` 下无横向滚动、可点元素 ≥44px、并排结构转纵排（§9）。
5. 三枚铜钱的渲染与动效保持不变。
6. `/result` 重建后：六爻排盘随所起之卦变化，卦辞/彖辞/动爻爻辞/提示词预览均来自 `@hlw/core` 计算结果，页面内无 `alert()`、无原型死链。

## Risks

- **视觉变化面**：`.btn` 由墨黑底改为沉香 accent 渐变（§8 要求），影响 `/`、`/result`、`ResultActionBar`、`EvolutionSandbox`、`YaoSandboxView`；`/start` 与 `/history` 的字号与动效从「继承默认值」变为「按角色生效」；各页在 641–900px 平板区间的布局会提前收窄（断点收敛的必然结果）。
- **`/result` 仍是阻断项**：该页当前功能上不可用（六爻与卦辞不随起卦变化、按钮全部失效），不是样式问题；不重建就无法从 `KNOWN_UNSTYLED` 摘出。

- `/start` 与 `/history` 是全站触面最大的两个页面，token 名收敛后字号与动效会**同时**变化，需在双主题下逐屏确认，尤其是 `/start` 的四种起卦模式与 `/history` 的列表与危险操作。
- `.btn` 由墨黑改 accent 渐变会明显改变多个页面的主按钮观感。这是 §8 的要求，但若 owner 认为深色主按钮是刻意选择，应回退并改 §8。
- 补 `.chain-*`／`.banner-right`／`.flat-card-figure` 等版式属新增设计，需与 `docs/topics/` 对应 topic 的意图对齐；若仅按现状「看起来还行」补，等于把临时方案写进契约。
- 断点收敛（`1024/860/840/768/720/600/480` → `900/640/560`）会让 641–900px 区间的布局提前切换，需在平板宽度实测，尤其 `PalaceLadderView`（原 1024）与 `Layout` 顶栏（原 768）。
- 五行/关系色维持硬编码期间，暗色主题下这 11 处颜色不会跟随翻转，属已知未修项。
- `KNOWN_UNSTYLED` 清单是临时登记，若 `/result` 重建被无限期推迟，清单会变成「永久豁免」的先例；靠「清单不许变陈货」自检只能防一半。
