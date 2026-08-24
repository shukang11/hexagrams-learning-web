---
nav:
  title: AI 输出格式
---

# 输出格式

## 范围

面向"一键复制给外部大模型解卦"的产物格式。本 topic 解决：起卦结果如何以文本模板 / JSON / 纯 URL 三种形式呈现，以及各自契约。

不解决：大模型如何解卦（本站不内置模型）、账户体系、云端存储。

## 行为契约

用户在 `/result` 选择格式，产物以**自然语言卦名**（而非内部 id）为优先，便于大模型理解。

- **文本模板**：`core.buildPromptTemplate(result, detail)` 生成提示模板，含本卦、动爻、变卦、卦辞、爻辞。直接复制给 AI。
- **JSON**：`buildJsonTemplate()` 生成结构化对象，含卦名、上下卦象征、卦辞、爻辞、动爻位置、八卦象意（Phase 2 起）。供程序调用。
- **纯 URL**：`core.encodeShare(payload)` 只编码卦结构（本卦、动爻、变卦、来源），用于分享复现。`decodeShare` 反向恢复 `CastingResult`。

## 失败与边界

- 输入爻线不合法（非 6 条、值不在 6-9）：`casting` 抛错，边界在函数入口校验。
- `decodeShare` 参数非法（缺参、越界）：返回 `null`，调用方降级提示。
- URL 不携带任何用户敏感文本；只编码结构。
- 变卦缺失（无可推导）：`changedHexagramId` 即本卦，动爻为空列表。

## 相关链接

- [分享与隐私](../privacy-share/) — 分享编码的隐私边界
- [数据模式](../data-mode/) — 卦象数据来源
- `packages/core/src/share.ts` / `template.ts`
