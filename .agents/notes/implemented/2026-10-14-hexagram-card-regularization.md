# Agent Note: 64 卦卡正规化与 slug 方案收敛

Status: implemented — 64 张卦卡已加 frontmatter、清 `[[]]` 债务并脱离基线；卦卡 slug 统一为 `<卦序>-<拼音>`、经卦卡为 `bagua-<拼音>`；270 测试与生产构建全绿

## Problem

`gua/01_周易本体/六十四卦/` 下 64 张卦卡虽已是**成品内容**（卦象信息 / 经文原文 / 彖传 / 象传 / 卦义要点 / 象义扩展 / 断卦提示 / 常见误区 / 简短示例 九段齐全），但存在四个问题：

1. **无 frontmatter**。同族的 8 张经卦卡（`gua/01_周易本体/八卦/`）有 `kind` / `cluster` / `slug` / `title`，64 张卦卡一个都没有，两族不对称。卦卡靠 `from-gua.ts` 的「frontmatter 若有则用、否则回退解析正文表格」这句话活着。
2. **`[[]]` 债务**。`legacy-obsidian-baseline.json` 共 66 条，其中 **64 条是卦卡**（另 2 条是 `八宫与世爻.md` / `断卦规则.md`）。每张卡含 `**向上**：[[README|返回64卦目录]]`。
3. **slug 有 6 个靠拼卦序去重的丑值**：`qian15`（谦）、`bi22`（贲）、`yi42`（益）、`kun47`（困）、`jian53`（渐）、`lv56`（旅）。于是谦的地址是 `/gua/qian15/`，对读者毫无意义。
4. **两族共用 8 个 slug**：`qian/kun/kan/li/zhen/xun/gen/dui` 在经卦卡与 64 卦卡各用一份。路由不同（`/wiki/` 与 `/gua/`）故不冲突，但 slug 在仓库内不唯一，与 [nodes-and-links](../../../docs/topics/knowledge-model/nodes-and-links.md) 把 slug 当身份字段的意图相悖——`from-gua.ts` 那句「待 frontmatter 阶段收敛唯一性」正指此事。

约束：`gua-content.test.ts` 把「加 frontmatter」与「脱离基线」硬绑定——基线**不得**收录已带 frontmatter 的文件，且带 frontmatter 的文件不得含 `[[]]`。三者必须同一原子操作完成。

## Alternatives considered

1. **只改 `[[]]` 链接、不加 frontmatter。** 否决：门禁要求基线内文件必须两种都做才能移除；只改链接会让条目变成「已无 `[[]]` 却仍在基线」的 stale 状态，被 L167 检查拦住。
2. **只修那 6 个丑 slug。** 否决：得为它们另设计命名（如 `qian-modesty`），与其余 58 个的风格不统一，等于制造第二套约定。
3. **统一 `<卦序>-<拼音>`（采纳）。** 卦序唯一，故构造上不可能冲突；顺带解决丑值问题。经卦卡改用 `bagua-<拼音>`——`bagua-` 是仓库已有前缀（`bagua-fangwei` / `bagua-yaobian`），且与卦卡彻底分家。
4. **移除重建卦卡。** 否决：72 张卡（64 + 8）是最大的一块成品资产，含《周易》原文，删掉等于毁掉它们。
5. **把 `keywords` / `upperTrigram` / `lowerTrigram` / `guaci` 也写进 frontmatter。** 否决：`parseHexagramFile` 里每个字段都是 `str(键, 回退)`，frontmatter 优先——写进去等于把正文表格抄第二份，**制造双头**。正文表格保持唯一真源。

## Decision

**frontmatter 形态**（64 张卦卡统一）：

```yaml
---
kind: hexagram
cluster: symbol
order: <卦序>
slug: <两位卦序>-<拼音>
title: <卦名>
---
```

只写身份与导航元信息；`keywords` / 上下卦 / `guaci` 一律留给正文表格。

**slug 方案**：

| 族 | 旧 | 新 |
|----|----|----|
| 64 卦卡 | `qian` / `qian15` / `kun47` … | `01-qian` / `15-qian` / `47-kun` … |
| 8 经卦卡 | `qian` / `kun` / `dui` … | `bagua-qian` / `bagua-kun` / `bagua-dui` … |

新 slug 由脚本从 `from-gua.ts` 的 `HEXAGRAM_SEQ` **现算**（`<两位序号>-<去掉尾部数字的旧拼音>`），不做人工转写。`HEXAGRAM_SEQ` 的 slug 同步更新，避免表与 frontmatter 说谎。

**链接**：`[[README|返回64卦目录]]` → `[返回64卦目录](./README.md)`。必须写 `./README.md` 而非裸名 `README.md`——门禁规定裸名要求 basename 全局唯一，而仓库内有多个 README，会用 `ambiguous` 拦下。

**同步更新的消费方**：`from-gua.ts`（slug 表）、`generated.test.ts`（硬编码 `"qian"` → `"01-qian"`）、`prototypes/gua-index.html`（内嵌 64 条 slug，按 id 定点替换以不破坏 `check-proto-hexdata` 的正则）、`legacy-obsidian-baseline.json`（66 → 2）。

## Consequences

- **旧 URL 失效**：`/gua/qian/`、`/gua/qian15/` 等 64 个地址不再存在。**分享与复现链接不受影响**——`encodeShare` 用 `h=<卦序>` 而非 slug。
- **生成产物新增 `cluster` 字段**：`from-gua.ts` 的 `cluster: data.cluster ? … : undefined` 之前恒为 `undefined`（JSON 里省略），现 64 条卦卡写入 `cluster: symbol`。产物 66 个文件变更，**diff 只有这一个新增字段**，已逐项核对。
- **baseline 从 66 降到 2**：`[[ ]]` 债务清掉 64 条，剩 `03_推演系统/六爻预测/八宫与世爻.md` 与 `断卦规则.md`（属"提纲待改判形态"的 C 类，需单独立项）。
- **卦卡仍不进 wiki 左树**：`listWikiArticles()` 里的 `!KINDS_WITH_DEDICATED_PAGE.includes(a.kind)` 把 `kind: hexagram` 过滤掉。已按特征核对（`/wiki/*` 有「卦象信息/类象扩展」而无「彖传/爻辞」），确认 `/wiki` 17 页未变。
- **`HEXAGRAM_SEQ` 的 slug 成为冗余**：frontmatter 已持有 slug，该表只剩回退作用。将来收敛唯一性时应删表，本次仅为「不让表说谎」而同步。
- **门禁边界**：`check-proto-hexdata.test.ts` 只校验派生算法字段（八宫/世应/辟卦/爻画），**不校验 slug**——原型的 slug 靠本次手工同步，无门禁守护。

## 相关链接

- 字段契约 [nodes-and-links.md](../../../docs/topics/knowledge-model/nodes-and-links.md)
- 数据管线 [data-pipeline.md](../../../docs/topics/knowledge-model/data-pipeline.md)
- 承载形态分诊 [assessment.md](../../../docs/topics/learning-path/assessment.md)
- 内容结构讨论 [.agents/research/content-structure/](../../research/content-structure/)
