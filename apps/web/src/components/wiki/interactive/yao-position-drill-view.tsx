"use client";

/**
 * 爻位标定题：教学节 3.5「爻位当位」配的练习，也是本站第一个真实 drill。
 *
 * 分工（见 docs/topics/learning-path/drills.md §2.1）：
 *   - **交互形态**归 DESIGN.md §8（爻位标定，`.sa-yaopin-row`）；
 *   - **出题内容**归 drills.md：题面与答案都由 `@hlw/core` 的题组注册表现算
 *     （`packages/core/src/drills.ts`）。本组件**不持有任何阴阳与位属的对照表**，
 *     只负责画出来、收作答、把 core 算出的结果读成人话。
 *
 * 反馈口径（drills.md §4）：判定档 A → **即时判对错 + 给出正确依据**。
 *
 * 文案属课文，不属装饰：`初九：阳爻居阳位，相符，当位。` 这类依据句是教案的
 * L2 素材（见 lesson-format.md §7.2），多语言时每语言重选，不是翻译。
 */
import {
  yaoDangWeiDrill,
  isLineDangWei,
  isYangLine,
  isYangPosition,
  linePosName,
  type LinePos,
  type LineValue,
  type DrillItem,
  type DrillVerdict,
} from "@hlw/core";
import { listHexagrams } from "@hlw/data/summary";
import { useCallback, useState } from "react";

interface YaoPositionDrillViewProps {
  /** 题组 id，须在 `@hlw/core` 的 `DRILLS` 里登记 */
  drill?: string;
}

/** 首题固定为泰卦（六爻当位与否混杂），构建期可预渲染，不依赖随机数。 */
const INITIAL_HEXAGRAM_ID = 11;
const DEFAULT_DRILL_ID = "yao-dangwei";
const LINE_ORDER = [6, 5, 4, 3, 2, 1] as const;

/**
 * 爻为何当位／不当位的依据句。**判定本身来自 core**，这里只负责读成人话。
 *
 * 有意不用爻题（初九 / 六二）：那套命名属教学节 3.1 的模型，本篇只讲位属与相符，
 * 不抢下一个模型的活。位名 + 阴／阳两个字就足够把依据说完。
 */
function reasonOf(value: LineValue, pos: LinePos): string {
  const where = isYangPosition(pos) ? "阳位" : "阴位";
  const what = isYangLine(value) ? "阳爻" : "阴爻";
  const fits = isLineDangWei(value, pos);
  return `${linePosName(pos)}：${what}居${where}，${fits ? "相符，当位" : "不相符，不当位"}。`;
}

function labelOf(hexagramId: number): string {
  const found = listHexagrams().find((h) => h.id === hexagramId);
  if (!found) return `第 ${hexagramId} 卦`;
  return `${found.name} · ${found.upperTrigram}上 ${found.lowerTrigram}下`;
}

export function YaoPositionDrillView({ drill = DEFAULT_DRILL_ID }: YaoPositionDrillViewProps) {
  const active = drill === yaoDangWeiDrill.id ? yaoDangWeiDrill : undefined;
  const [item, setItem] = useState<DrillItem | null>(
    () => active?.itemOf(INITIAL_HEXAGRAM_ID) ?? null,
  );
  const [marked, setMarked] = useState<LinePos[]>([]);
  const [verdict, setVerdict] = useState<DrillVerdict | null>(null);

  const toggle = useCallback((pos: LinePos) => {
    setMarked((prev) => (prev.includes(pos) ? prev.filter((p) => p !== pos) : [...prev, pos]));
  }, []);

  const next = useCallback(() => {
    if (!active) return;
    setItem(active.gen());
    setMarked([]);
    setVerdict(null);
  }, [active]);

  const judge = useCallback(() => {
    if (!active || !item) return;
    // 未标的爻 = 读者认为它不当位，所以每一位都必须给出明确作答，不留 null。
    const response = item.prompt.lines.map((_, index) => marked.includes((index + 1) as LinePos));
    setVerdict(active.check(item, response));
  }, [active, item, marked]);

  if (!active || !item) {
    return (
      <div className="sa-drill">
        <p className="sa-drill-missing">
          题组「{drill}」未登记。请先在 packages/core/src/drills.ts 里登记该题组。
        </p>
      </div>
    );
  }

  const hits = verdict ? verdict.filter(Boolean).length : 0;
  const total = item.answer.length;

  return (
    <div className="sa-drill">
      <div className="sa-drill-bar">
        <span className="sa-drill-badge">爻位标定</span>
        <span className="sa-drill-title">{labelOf(item.prompt.hexagramId)}</span>
        <button type="button" className="sa-drill-btn" onClick={next}>
          换一卦
        </button>
      </div>

      <div className="sa-yaopin-board">
        {LINE_ORDER.map((pos) => {
          const index = pos - 1;
          const value = item.prompt.lines[index]!;
          const isYang = isYangLine(value);
          const isMarked = marked.includes(pos as LinePos);
          const ok = verdict ? verdict[index] : null;
          const tag =
            verdict === null
              ? isMarked
                ? "当位"
                : "未标"
              : ok
                ? "✓ 标对"
                : "✗ 标错";

          return (
            <button
              key={pos}
              type="button"
              className={[
                "sa-yaopin-row",
                isYang ? "is-yang" : "is-yin",
                isMarked ? "is-selected" : "",
                ok === true ? "is-correct" : "",
                ok === false ? "is-wrong" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => toggle(pos as LinePos)}
              aria-pressed={isMarked}
              aria-label={`${linePosName(pos as LinePos)}，${isYang ? "阳爻" : "阴爻"}，${
                isMarked ? "已标为当位" : "未标"
              }`}
            >
              <span className="sa-yaopin-pos">{linePosName(pos as LinePos)}</span>
              <span className="sa-yaopin-line">
                <span className="line-visual" aria-hidden="true">
                  <span className="bar bar-yang" />
                  <span className="bar bar-yin">
                    <span />
                    <span />
                  </span>
                </span>
                {/* 阴／阳两个字必须有：本节的难点是「位属对不对得上」，不涉及认爻画。
                    只给爻画，读者答不出来时无法区分是「不懂当位」还是「认不出阴爻阳爻」。 */}
                <span className="sa-yaopin-polarity">{isYang ? "阳" : "阴"}</span>
              </span>
              <span className="sa-yaopin-tag">{tag}</span>
            </button>
          );
        })}
      </div>

      <div className="sa-drill-foot">
        <button type="button" className="sa-drill-btn is-primary" onClick={judge}>
          对答案
        </button>
        <span className="sa-drill-summary" aria-live="polite">
          {verdict === null
            ? `已标 ${marked.length} 爻`
            : `${total} 爻标对 ${hits} 爻`}
        </span>
      </div>

      {verdict && (
        <ol className="sa-drill-reasons">
          {LINE_ORDER.map((pos) => {
            const index = pos - 1;
            const value = item.prompt.lines[index]!;
            return (
              <li key={pos} className="sa-drill-reason">
                {reasonOf(value, pos as LinePos)}
                <span className="sa-drill-verdict">
                  {verdict[index] ? "你标对了" : "这里标错了"}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
