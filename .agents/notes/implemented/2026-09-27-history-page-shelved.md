# Agent Note: /history 页面屏蔽（待重新设计）

Status: implemented — `bun test` 226 通过、生产构建 87 → **86 页**；产物零 `/history` 残留链接。

## Problem

Owner 计划重做 `/history`（问卦档案）的逻辑与相关信息架构，要求先屏蔽该页。
明确要求：**不保留直接访问**（即 `/history` 应返回 404，而非仅摘导航入口）。

## 约束调查

本系统是 **Cloudflare Pages 全量 SSG**，无后端、无中间件，`astro.config.mjs` 未配置
`output`（默认 static）。因此「不保留直接访问」**只能靠不生成该路由**——
没有「保留路由但返回 403」这种选项。

另查得一个**必须交代的副作用**：

| 角色 | 位置 | 状态 |
|------|------|------|
| 写入端 | `pages/result.astro` 调 `saveHistory(result)` | **已随本次一并暂停** |
| 读取 / 导出 / 清空端 | `pages/history.astro`（本页，唯一入口） | 已屏蔽 |

两者共用 `lib/storage.ts` + `lib/history-db.ts`。初版只屏蔽读端时，
`/result` 仍会继续写入 → 用户数据静默累积却无 UI 可达。
owner 裁定连写入一并停（见 Decision 4），该缺口已闭合。

## Decision

**共四项改动（第 4 项为追加）：**

1. **移出路由目录而非删除**：`git mv apps/web/src/pages/history.astro → apps/web/src/pages-archived/history.astro`。
   Astro 只把 `src/pages/` 当路由目录，移出即不生成路由 → 直接访问 404。
   源码与全部逻辑原样保留，供后续重设计取用。
   选 `pages-archived/` 而非 `.agents/` 之类：与 `pages/` **同处 `src/` 下一层**，
   相对 import 深度相同，移回时无需改路径。
2. **文件头写明屏蔽状态与重启方式**，避免后人误以为它是活页。
3. **摘掉两处入口**：`Layout.astro` 的 `navItems`（顶栏 6 → 5 项）与 `footer-links`。
4. **停掉 `/result` 的写入端**（owner 裁定，见下「追加决策」）。
5. **门禁调整**：`css-contract.test.ts` + `result-contract.test.ts`。

### 4. 追加决策：为什么连写入也停

初版只做了 1–3，写端仍在跑。owner 确认后追加：**屏蔽期间「既不读也不写」**。

理由：只屏蔽读端而保留写端，会让 `/result` 持续向 IndexedDB 追加记录，
而用户无任何 UI 可读、可导、可删——**等同制造数据黑洞**。
且与产品「本地隐私优先、数据完全在用户浏览器里」的承诺相悖：
数据在用户机器上却拿不出来。

实现：`result.astro` 中把 `await saveHistory(result)` 连同 try/catch
**行注释封存**（非删除），并同步删掉未使用的 `saveHistory` 导入，
两处均写明恢复方式。保留代码文本而非删除，是为了重设计时一眼看到如何接回。

### 5. 门禁调整中的一个隐形陷阱（值得记录）

`result-contract.test.ts` 原有断言：

```js
const code = src.replace(/^---[\s\S]*?---/m, "").replace(/\/\*[\s\S]*?\*\//g, "");
expect(code).toMatch(/saveHistory\(result\)/);
```

它只抠掉**块注释**，**不抠行注释**。而本次是用 `//` 封存调用的，
于是 `saveHistory(result)` 仍能匹配上——**断言会静默假绿，测一个已被注释掉的调用**。
这正是「契约变陈货」。

改为断言「两种合法状态互斥且必然居其一」：

- ⏸️ 暂停态：代码中无生效调用（剥掉行注释后再匹配），且必须带暂停标记
- ✅ 启用态：恰好一处生效调用，且参数必须是 `result`（CastingResult）

**已反向验证其约束力**：注入「恢复调用但忘删暂停标记」与「删了标记但未恢复调用」
两种不一致形态，均被精确拦下。
（不采用「直接删掉这条断言」——那等于放弃契约，下次没人知道这里曾有约定。）

## 为什么门禁要跳过归档目录（非显然项）

删豁免后测试**仍然失败**，报 `src/pages-archived/history.astro:166 .filter-btn.active → font-weight: 600`。
初看像是「豁免路径没对上」，实际机制更微妙：

该断言用 `isInRow(selector)` 查 `.filter-btn` 是否有横向 flex 祖先，而这张父子表
（`parentOf`）是**按类名**从 `dist` 的 HTML 里建的 —— `filter-btn` 这个词在
`/gua` 页也存在，于是**归档文件的样式被套用了生产页 `/gua` 的 DOM 事实**。
豁免清单按 `file` 精确匹配，正是用来区分这种同名跨页情形的。

结论：归档文件已不生成路由、不进产物，**本就不属生产端契约管辖**；
继续扫描它只会以同名类命中生产页事实、产生指向已下线文件的假阳性。
故在 `walk()` 里按目录名后缀 `-archived` 排除。
（不采用「把豁免路径改成 `pages-archived/...`」——那等于给归档代码登记生产端豁免，
把已下线文件永久焊进门禁清单。）

## Consequences

- `/history` 直接访问 → 404；顶栏 5 项、页脚 3 项。
- 构建产物 87 → **86 页**；`dist/history/index.html` 不存在；
  全部产物 HTML 中 `"/history"` 出现 **0** 次；`sitemap-0.xml` 不含 history。
- `/result` 不再写本地记录；**`history-db` / `openDb` 相关代码未被打包进任何 JS**
  （tree-shaking 生效），即客户端产物已实质不携带存储逻辑。
- 既有 IndexedDB 数据未被删除，仅无 UI 可达；重设计后可接管同一库。
- `KNOWN_NO_SHIFT` 少一条；`walk()` 新增目录排除约定（后续归档命名带 `-archived` 即自动跳出门禁）。
- `result-contract` 的留档断言由「单一形态」升级为「两态互斥」，防静默假绿。
- **顶栏项数变化不影响各项布局**：owner 确认导航为自然居中布局，且
  `--sa-navbar-height` 由 `Layout.astro` 的 JS 实测写入（非写死），
  项数变化导致的折行拐点移动会被自动跟随，无需改 CSS。

## Alternatives considered

1. **直接删 `history.astro`** —— 否决。owner 明确是「暂时屏蔽、后续重新设计」；
   删掉后重设计要从 git 历史捞，且会连带删掉 `exportHistory/importHistory` 的唯一 UI。
2. **保留路由、页面内加「重新设计中」提示条** —— 否决。owner 明确「直接访问不保留」。
3. **在 `public/` 放一个 404 覆盖页** —— 否决。Cloudflare Pages 的 `_redirects` / 自定义 404
   可以做到，但这是给**静态托管**加一层兜底，与「不生成路由」相比属额外机制；
   且静态站的 404 页面配置会引入 `astro.config` 之外的部署耦合。
4. **把归档文件放 `.agents/` 或仓库根** —— 否决。会割断与 `src/` 的相对 import，
   移回时需逐个改路径；`pages-archived/` 与原目录同深度，零改动可重启。
5. **只屏蔽读端，保留 `/result` 写入**（初版方案）—— 被 owner 否决。
   会造成用户数据静默累积却无 UI 可达的「数据黑洞」（见 Decision 4）。
6. **删掉 `result-contract` 的留档断言** —— 否决。见 Decision 5：
   直接删等于放弃契约；改为两态互斥断言，恢复时门禁会提醒。
7. **在 `/result` 拆一个最小导出按钮**（owner 曾列为选项 C）—— 未采纳。
   owner 选定 B（连写入一并停）。若日后需保留既有数据，再评估此路。

## 未做 / 待办

- **原型侧未同步**：`prototypes/history.html` 仍在，9 个原型页共 10 处链着它
  （`index.html` 有导航与页脚导航清单两处）。是否摘除待 owner 决定——
  生产已无此页，原型保留入口会让预览时看到「已下线页面」的设计稿。
- **重设计时需一并决定**：是否恢复自动留档、写入时机（仍是「结果页加载即写」吗）、
  以及与新的信息架构如何衔接；既有 IndexedDB 数据（上限 20 条）如何迁移或清理。
- `global.css` 的 `.history-list` 未动（归档页仍引用它，且 `pages-archived/` 已跳出门禁扫描）。
- `lib/storage.ts` / `lib/history-db.ts` 未动，仅失去调用方；留待重设计时复用。
