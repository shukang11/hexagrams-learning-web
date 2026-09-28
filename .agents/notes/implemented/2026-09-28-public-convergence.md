# Agent Note: 公共收敛（爻值语义 / Toast / 组件类名）

Status: implemented — 三类重复实现已收敛到 core / lib / components 三层，门禁全绿，分两个提交落地。

## Problem

页面拆分轮次（见 [start-page-split](./2026-09-27-start-page-split.md) 等五篇）把行为从 markup 里剥了出来，
但**只解决了「文件太长」，没解决「同一件事写了几遍」**。拆分收尾后做全库盘点，发现三类跨模块重复：

### 1. 爻值语义判定散落 5 处（最严重）

「7/9 是阳爻」「6/9 是动爻」这两条最基础的判定，全站各自重写：

| 位置 | 写法 |
|------|------|
| `components/HexagramFigure.astro` | `new Set([1, 7, 9])`（还混进了二进制 1） |
| `scripts/start/coin-cast.ts` | `lineVal === 7 \|\| lineVal === 9` |
| `scripts/start/hexagram-pair-preview.ts` | 同上 + 本地 `changedValue()` |
| `scripts/result/index.ts` | 同上 + 本地 `changedLinesOf()` |
| `lib/result-contract.test.ts` | 测试里也抄一份翻转逻辑 |

**根因是「够不着」而非「不知道」**：`packages/core/src/hexagram.ts` 第 4–5 行**早就有**
`YIN_VALUES` / `YANG_VALUES` 两个集合，但**未导出**。消费者拿不到，只好各自重写。
这是典型的「真源存在但不可达」导致的分叉。

`changedLineValue` 的缺失尤其值得记：`/start` 与 `/result` 各有一份同逻辑、**写法还不同**的变卦翻转实现——
正是 `start-page-split` 那轮「本变对照三处实现」教训的**翻版**：当时只修了 `/start` 内部三处，
没发现 `/result` 还有第四处。

### 2. Toast 两份逐字相同的实现

`/result` 与 `/history` 各有一份 `showToast`（2500ms + 切 `.show` 类），CSS 也各有一份 `.toast-msg`。
`/result` 那份的 CSS 注释**自己写着**「对齐 /history 的 toast 交互」——即已承认是同一份。

`/history` 已归档（见 [history-page-shelved](./2026-09-27-history-page-shelved.md)），
短期只剩一个消费者，但该页计划重新设计后恢复，**恢复那天就是第二份拷贝复活**。

### 3. 运行时手拼组件类名

`Badge.astro` / `Button.astro` 在构建期拼类名，而 `/start` 预览与 `/result` 空态/错误态
需要在**运行时**用 `innerHTML` 注入同形态的徽章与按钮。`.astro` 组件构建期就渲染完了，
运行时够不着，于是脚本里出现手写的 `"sa-badge sa-badge--secondary"` 字面量（4 处）。

同一套变体名散落两处，**改一处忘一处即静默失配**——类名有定义、`css-contract` 能查到、
但样式不生效。这正是本仓库反复出过的那类故障形状。

## Alternatives considered

1. **都封装成 `components/*.astro` 组件** —— 否决，且部分已由历史裁决。`.astro` 组件只在构建期执行：
   - `/start` 的爻线是**用户点一下才画一根**（运行时 `innerHTML` 注入），组件够不着；
   - 脚本需要的是**类名/HTML 字符串**，不是组件实例。
   本仓库已试过且删除了 `components/YaoLine.astro`（见 [unused-asset-cleanup](./2026-09-27-unused-asset-cleanup.md)），
   正是因为它运行时不可达。

2. **把 4 条爻线渲染路径合并成一个组件** —— 否决。`HexagramFigure`（64–100px 方框）、
   `.mini-yao-line`（80×8px 横条）、`.yao-graphic`（grid 双栏）的**尺寸与布局语义确实不同**，
   强行合并会毁掉各自的版式。本次只收敛**语义判定**，不收敛样式。

3. **`HexagramFigure` 改为只接受爻值**（把 `bits → 7/8` 推到调用方） —— 本次未采纳。
   能让 core API 更纯，但要碰 6 个调用点；owner 裁定保留二进制兼容，风险更低。

4. **改 `prototypes/components.html` 里的 `isYang`/`isMoving`** —— 否决（owner 裁定）。
   原型有自己的令牌门禁（`check-design-tokens`），属另一套契约，留给原型回流时一并处理。

5. **把 toast 样式放进 `styles/global/` 分片** —— 否决。`toast` 是组件层样式，
   且 `components.css` 已被 `global/00-imports.css` 全站引入，零新增 import。

## Decision

按「纯逻辑 → core / 运行时行为 → lib / 静态 markup → components」三层归属，**只做前两层与一项 components**：

### 第 1 批（commit `5f57200`）：爻值语义下沉 core

`packages/core/src/hexagram.ts` **就地导出**（不新建文件，因为集合本就在此）：

```ts
isYangLine(value)        // 7/9 → true
isYinLine(value)         // 6/8 → true
isMovingLine(value)      // 6/9 → true
changedLineValue(value)  // 9→8、6→7、静爻原样
```

7 个消费点（含测试）全部改用之。`HexagramFigure` 保留二进制入参兼容，
**兼容归一化只留在组件内一行**（`1→7`、`0→8`），core API 保持 `LineValue` 类型纯净。

### 第 2 批（commit `89383c6`）：Toast 与组件类名

- `lib/toast.ts`：`showToast` + `TOAST_DURATION_MS` / `TOAST_ELEMENT_ID`
- `components/Toast.astro`：容器（`role="status" aria-live="polite"`）
- `.toast-msg` 从 `styles/result.css` **上移**到 `styles/components.css`
- `lib/dom-atoms.ts`：`badgeClass` / `buttonClass` / `badgeHtml` / `buttonHtml` / `escapeHtml`
- `Badge.astro` / `Button.astro` 改为 **import 同一份映射**，构建期与运行时同源

**两处非纯搬家的改进**（已在代码注释中说明）：

1. **计时器重置**：原实现连续两次提示时，前一条的 `setTimeout` 会提前收走后一条。
2. **补 `aria-live`**：取 `/history` 版与 `/result` 版的并集（后者只有 `role="status"`）。

**`dom-atoms.ts` 的变体→类名逐条显式列出**而非 `sa-badge--${variant}` 前缀插值——
目的是保住 `css-contract.test.ts`「类名须以完整静态字符串出现」的可达性判定
（该门禁对插值拼接会看到残缺的 `sa-badge--` 而误报）。

## Consequences

### 收益

- 爻值语义、变卦翻转、Toast、组件类名**各只有一处实现**。
- `HexagramFigure` 的「卦形渲染唯一出口」承诺不再被 `/start` 与 `/result` 各自绕开。
- Toast 收敛为 `/history` 恢复铺好了路（届时直接复用，不会产生第三份）。
- 类名映射同源后，「组件改了变体名、脚本没跟上」这类静默失配**从构造上消失**。

### 补上的一处门禁缺口（**本次最重要的教训**）

`lib/result-contract.test.ts` 有一条「脚本不得出现 `alert()`」的断言，
原先只扫 `pages/result.astro` + `scripts/result/index.ts`。

**`showToast` 搬进 `lib/toast.ts` 后，这个注入点脱离了扫描面**——
若有人在 `showToast` 里写 `alert()`，门禁不再拦下。这正是本仓库反复记过的**「真空绿灯」**：
门禁还在、还在绿，但已不再覆盖它声称覆盖的东西。

已于同一提交修正为扫三处，并**做了反向验证**：临时往 `toast.ts` 注入 `alert("x")` → 被拦下；
还原 → 通过。**搬家类改动必须复查「被搬走的东西原来受哪条门禁保护」**。

同样的复核也应用在了 `HexagramFigure` 与 `Badge`/`Button` 上：用 64 卦 × 两种输入形态
（774 断言）与全变体 × 尺寸 × 附加类（43 断言）证明与旧实现逐字等价。临时验证文件用后即删。

### 验证

- `bun test`：232 → **240 pass / 0 fail**（4499 断言）
- `bun run --cwd apps/web build`：**86 页通过**
- 产物复核（**不止看源码**，遵循 [start-page-split](./2026-09-27-start-page-split.md) 的 `:global()` 教训）：
  - `id="toast" class="toast-msg"` 已在 `dist/result/index.html` 渲染
  - `.toast-msg` / `.toast-msg.show` 完整保留在产物 CSS
  - `Badge`/`Button` 产物类名与改前**逐字一致**

### 未做（登记待办）

| 项 | 原因 |
|----|------|
| `GuaBoxCard.astro`（`/result` 本变卦卡） | 形态正确但**复用率 = 1**，不满足 `components/` 现有「≥2 页消费」的准入标准 |
| Tabs 抽取 | `/start` 是 WAI-ARIA tabs（roving tabIndex + `aria-controls`），`/gua` 是 `data-lens` 属性切换——**两种交互模型**，合并会破坏 `/start` 的无障碍实现 |
| `prototypes/components.html` 的 `isYang`/`isMoving` | owner 裁定不动，留给原型回流 |
| `link-contract` 补四组 prefix 的 id 全集断言 | 规划第 6 步，尚未做 |

### 归类判断口诀（供后续复用）

> 要在 `.astro` 的 `<script>` 或 `scripts/*.ts` 里 `import` 它 → 它**不可能**是 `.astro` 组件。

| 判据 | 归属 |
|------|------|
| 纯逻辑、无 DOM（CLI 也需） | `packages/core/src/` |
| 运行时行为、有 DOM、无 markup | `apps/web/src/lib/` |
| 静态 markup、构建期渲染、**被 ≥2 页消费** | `apps/web/src/components/` |
