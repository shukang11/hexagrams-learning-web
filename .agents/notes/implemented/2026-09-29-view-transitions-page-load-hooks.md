# Agent Note: 页面交互模块的 astro:page-load 兜底（View Transitions 静默失效）

Status: implemented — 四个页面模块补齐兜底与幂等守卫，并新增全站门禁防回潮

## Problem

全站启用了 `<ClientRouter />`（`components/Layout.astro`），即 Astro View Transitions。
在这种模式下，**跨页软导航（点击站内链接）只替换 `<body>` 并派发 `astro:page-load` 事件，
不会重新求值页面的 `<script>` 模块**。

但只有 `/gua` 的脚本（`scripts/gua-index/index.ts`）遵守了这条约定 —— 它挂了
`astro:page-load` 兜底并带幂等守卫，且有单页门禁 `lib/gua-index-contract.test.ts` 守护。
其余四个页面模块只在模块顶层调用一次 `init()`，于是出现同一类静默失效：

| 页面 | 模块 | 失效表现 |
|------|------|---------|
| `/start` | `scripts/start/index.ts` | 铜钱 / 手动 / 数字 / 时间四模式与全部按钮无响应（用户报障的正是这条） |
| `/result` | `scripts/result/index.ts` | 永远停在「正在推演卦象，请稍候…」加载态 |
| `/` | `scripts/home/index.ts` | 「开始起卦」与示例问句标签无响应 |
| `/gua/[slug]` | `pages/gua/[slug].astro` + `scripts/gua-detail-client.ts` | 沙盒推演 / 吸顶 Tab / 教学抽屉失效 |

关键在于**这类故障对既有验证手段完全不可见**：页面不报错（没有异常抛出，只是监听器不存在）、
`bun test` 全绿、`astro build` 成功、`astro check` 通过 —— 因为静态分析与构建都不执行浏览器脚本，
更不会模拟「软导航进入」这条路径。

触发条件与视口无关：只要用户是**从站内其它页点链接**进入（而非地址栏直达或刷新），就一定复现。
实际观感会与「用户怎么走到这一页」强相关，看起来像随机故障。

## Alternatives considered

1. **把 `data-astro-transition-persist` 或 `transition:persist` 加在页面根上。**
   否决 —— 那会让整个页面 DOM 在导航间被保留，与「每个页面独立 SSG」的模型冲突，
   还会让页面级状态（如 `/start` 的已摇爻数）在离开后残留。

2. **改用 `is:inline` 脚本，让代码随 `<body>` 一起被重新执行。**
   否决 —— 这是仓库已经刻意淘汰的旧形态（见 `2026-09-27-page-and-style-splits.md`）：
   退回非打包、按位置立即执行的语义，失去类型检查与依赖打包，且时序更脆弱。

3. **统一把兜底写在页面的 `<script>` 里，而不是模块内。**
   部分采纳 —— `/gua/[slug]` 因为需要从 `<body>` 读取 `#gua-detail-config`（配置随新 body 变化），
   兜底确实写在页面里；其余页面兜底写在模块内（与 `/gua` 既有形态一致）。
   门禁两者都认。

4. **只修 `/start`（用户报障那一处）。**
   否决 —— 排查中发现 `/result`、`/`、`/gua/[slug]` 是同一个缺陷的四处实例，
   只修一处等于留下三个已知地雷。

5. **依赖人工目视验收（A1/A4 清单项）兜住这类问题。**
   否决为唯一手段 —— 目视只能发现「当下运气不好撞上的那个」，
   无法阻止下一个新页面重犯。因此必须补机械门禁（见下）。

## Decision

1. **四个页面模块补齐 `astro:page-load` 兜底**，形态与 `/gua` 统一：

   ```ts
   if (document.readyState === "loading") {
     document.addEventListener("DOMContentLoaded", init);
   } else {
     init();
   }
   document.addEventListener("astro:page-load", init);
   ```

2. **每个入口都带幂等守卫**（`readyState` 分支与 `page-load` 可能各触发一次，
   无守卫会重复绑定监听器，表现为「点一下触发两遍」）：
   以页面根容器上的 `data-*-bound` 标记为界 —— `/start` 用 `.start-container`、
   `/` 用 `.home-hero-viewport`、`/result` 用 `.result-page-wrap`、
   `/gua/[slug]` 用 `.gua-detail-page`。选页面专属容器而非 `body`/`main`：
   View Transitions 下 `<body>` 会被替换，标记随之消失，跨页导航进来时能正常重跑。

3. **`scripts/gua-detail-client.ts` 内部补幂等守卫**。它含 11 处 `addEventListener`
   却原本没有任何守卫，而它现在会被页面在首屏与 `page-load` 各调用一次。

4. **`scripts/start/coin-cast.ts` 的空格键监听器加存活判定**。
   该监听器挂在 `document` 上，而 `document` 跨 View Transitions **不会重建**：
   每次重入 `/start` 都会再绑一个，旧的不会消失。改为以闭包捕获的 `coinsPlate.isConnected`
   判定自身是否已随上一次导航作废，否则一次空格会摇两爻。

5. **新增全站门禁**（`link-contract.test.ts`）：扫描 `pages/**/*.astro` 的 `<script>` 中
   对 `scripts/**` 模块的引用（`from "..."` 与副作用 `import "..."` 两种写法都认），
   展开其相对 import 的传递闭包；凡闭包内向 DOM 绑定了监听器或查询了元素的模块，
   必须直接或间接挂上 `addEventListener("astro:page-load", ...)` 兜底。

## Consequences

- **用户可见**：从站内任意页点进 `/start`、`/result`、`/`、`/gua/[slug]`，交互均正常，
  不再需要「刷新一下才好」。
- **门禁盲区关闭**：这是继 `css-contract`（类名/token）、`link-contract`（死链 / 未声明标识符 /
  不可达 id）之后，第三条「运行时才暴露、构建与测试全绿」的缺口。
- **门禁自身有非空验证**：临时移除四个模块的兜底，门禁精确报出四处引用点
  （`index.astro:152` / `start.astro:389` / `result.astro:137` / `gua/index.astro:293`）。
  实现过程中踩到一个假阴性并已修正：**必须剔除注释后再匹配**，
  否则模块文件头「为何要挂 astro:page-load」的说明文字会让断言永远为真。
- **仍然无法机械覆盖的部分**：门禁只能证明「挂了兜底」，无法证明「兜底里做的事是对的」
  （例如幂等守卫的标记元素选错、或兜底时机仍早于 DOM 就绪）。
  这类只能靠实际点击验收，已登记在
  [followups-style-contract](../proposed/2026-09-26-followups-style-contract.md) 的 A4 项。

## 相关

- 同源约定与更早的说明：`scripts/gua-index/index.ts` 文件头 ⚠️ 2/3、
  `lib/gua-index-contract.test.ts`
- `/start` 页面拆分背景：[2026-09-27-page-and-style-splits.md](./2026-09-27-page-and-style-splits.md)
- 待人工验收项：[2026-09-26-followups-style-contract.md](../proposed/2026-09-26-followups-style-contract.md)
