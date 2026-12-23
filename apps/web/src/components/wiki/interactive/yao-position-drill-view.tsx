"use client";

/**
 * 答题组件的唯一入口（正文里写作 `<YaoPositionDrill drill="…" />`）。
 *
 * 职责：**把题组 id 分发到对应交互壳**，不再假定只有「爻位当位」一种题。
 * 题面与答案仍全部由 `@hlw/core` 的题组注册表现算（见 `packages/core/src/drills.ts`），
 * 本文件与各壳都不持有阴阳、五行、干支或卦象的对照表。
 *
 * 五种落点：
 *   1. 已接线 → 按 `specForDrill()` 给出的壳渲染（逐爻标定 / 逐爻两态 / 逐爻下拉 / 十五对标签 / 枚举选择）；
 *   2. 已登记但留待二期 → 给出「二期开放」说明，**不静默渲染成空白或假题板**；
 *   3. 注册表里没有这个 id → 明确报出 id，便于作者定位拼写错误。
 *
 * 覆盖对账见 `wiki-interactive-contract.test.ts`：`DRILLS` 里每个 id 都必须有明确落点。
 */
import { getDrill } from "@hlw/core";
import { ChoiceShell } from "./drills/choice-shell";
import { LineChoiceShell } from "./drills/line-choice-shell";
import { LineMarkShell } from "./drills/line-mark-shell";
import { LinePairShell } from "./drills/line-pair-shell";
import { RelationBoardShell } from "./drills/relation-board-shell";
import { PENDING_DRILL_REASONS, specForDrill } from "./drills/drill-specs";

interface YaoPositionDrillViewProps {
  /** 题组 id，须在 `@hlw/core` 的 `DRILLS` 里登记 */
  drill?: string;
}

const DEFAULT_DRILL_ID = "yao-dangwei";

export function YaoPositionDrillView({ drill = DEFAULT_DRILL_ID }: YaoPositionDrillViewProps) {
  const registered = getDrill(drill);

  if (!registered) {
    return (
      <div className="sa-drill">
        <p className="sa-drill-missing">
          题组「{drill}」未登记。请先在 packages/core/src/drills.ts 里登记该题组。
        </p>
      </div>
    );
  }

  const spec = specForDrill(drill);
  if (!spec) {
    return (
      <div className="sa-drill">
        <div className="sa-drill-bar">
          <span className="sa-drill-badge">{registered.title}</span>
        </div>
        <p className="sa-drill-pending">
          这组练习正在做，二期开放。{PENDING_DRILL_REASONS[drill] ?? ""}
        </p>
      </div>
    );
  }

  if (spec.shell === "line-mark") return <LineMarkShell spec={spec} />;
  if (spec.shell === "line-pair") return <LinePairShell spec={spec} />;
  if (spec.shell === "line-choice") return <LineChoiceShell spec={spec} />;
  if (spec.shell === "relation-board") return <RelationBoardShell spec={spec} />;
  return <ChoiceShell spec={spec} />;
}
