"use client";

/**
 * 逐爻两态壳（题组 `zhong-zheng`）：每一爻分别标「居中」与「得正」，与做题人的
 * 「中正」概念（教学节 3.6）对上。
 *
 * 为什么单独一个壳：当位题只问一件事（标不标），中正题每一爻要同时答两件事。
 * 塞进同一个标定板会把「标当位」与「标居中」混成一种动作。
 *
 * 判定仍全部来自 `@hlw/core`（`isLineZhong` / `isLineDangWei`），本文件只负责
 * 画爻、收两个开关、把 core 的结果读成依据句。
 */
import {
  isLineDangWei,
  isLineZhong,
  isYangLine,
  isYangPosition,
  linePosName,
  type DrillVerdict,
  type LinePos,
  type LineValue,
  type ZhongZhengItem,
} from "@hlw/core";
import { useCallback, useState } from "react";
import { hexagramLabel } from "./labels";
import { trackDrillSubmit } from "./learning-log-bridge";
import type { LinePairViewSpec } from "./drill-specs";

const LINE_ORDER = [6, 5, 4, 3, 2, 1] as const;

interface Mark {
  zhong: boolean;
  zheng: boolean;
}

const EMPTY_MARKS: Mark[] = Array.from({ length: 6 }, () => ({ zhong: false, zheng: false }));

function reasonOf(value: LineValue, pos: LinePos): string {
  const zhong = isLineZhong(pos) ? "居中之位" : "不在中位";
  const where = isYangPosition(pos) ? "阳位" : "阴位";
  const what = isYangLine(value) ? "阳爻" : "阴爻";
  const zheng = isLineDangWei(value, pos) ? "得正" : "失正";
  return `${linePosName(pos)}：${zhong}；${what}居${where}，${zheng}。`;
}

export function LinePairShell({ spec }: { spec: LinePairViewSpec }) {
  const { drill } = spec;
  const [item, setItem] = useState<ZhongZhengItem>(() => drill.itemOf(spec.initialHexagramId));
  const [marks, setMarks] = useState<Mark[]>(() => EMPTY_MARKS.map((mark) => ({ ...mark })));
  const [verdict, setVerdict] = useState<DrillVerdict | null>(null);

  const toggle = useCallback((index: number, key: keyof Mark) => {
    setMarks((prev) =>
      prev.map((mark, i) => (i === index ? { ...mark, [key]: !mark[key] } : mark)),
    );
  }, []);

  const next = useCallback(() => {
    setItem(drill.gen());
    setMarks(EMPTY_MARKS.map((mark) => ({ ...mark })));
    setVerdict(null);
  }, [drill]);

  const judge = useCallback(() => {
    const response = marks.map((mark) => ({ zhong: mark.zhong, zheng: mark.zheng }));
    const result = drill.check(item, response);
    setVerdict(result);
    const wrong = LINE_ORDER.filter((pos) => result[pos - 1] === false).map((pos) =>
      linePosName(pos as LinePos),
    );
    trackDrillSubmit({
      drillId: drill.id,
      item: hexagramLabel(item.prompt.hexagramId),
      correct: result.filter(Boolean).length,
      total: result.length,
      wrong,
    });
  }, [drill, item, marks]);

  const hits = verdict ? verdict.filter(Boolean).length : 0;
  const total = item.answer.length;
  const marked = marks.filter((mark) => mark.zhong || mark.zheng).length;

  return (
    <div className="sa-drill">
      <div className="sa-drill-bar">
        <span className="sa-drill-badge">{drill.title}</span>
        <span className="sa-drill-title">{hexagramLabel(item.prompt.hexagramId)}</span>
        <button type="button" className="sa-drill-btn" onClick={next}>
          换一卦
        </button>
      </div>

      <div className="sa-drill-pair-board">
        {LINE_ORDER.map((pos) => {
          const index = pos - 1;
          const value = item.prompt.lines[index]!;
          const mark = marks[index]!;
          const ok = verdict ? verdict[index] : null;
          const isYang = isYangLine(value);

          return (
            <div
              key={pos}
              className={[
                "sa-drill-pair-row",
                ok === true ? "is-correct" : "",
                ok === false ? "is-wrong" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="sa-drill-pair-pos">{linePosName(pos as LinePos)}</span>
              <span className="sa-drill-pair-line">
                <span className="line-visual" aria-hidden="true">
                  <span className="bar bar-yang" />
                  <span className="bar bar-yin">
                    <span />
                    <span />
                  </span>
                </span>
                <span className="sa-yaopin-polarity">{isYang ? "阳" : "阴"}</span>
              </span>
              <span className="sa-drill-pair-toggles">
                {(["zhong", "zheng"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={["sa-drill-toggle", mark[key] ? "is-on" : ""].filter(Boolean).join(" ")}
                    onClick={() => toggle(index, key)}
                    aria-pressed={mark[key]}
                  >
                    {key === "zhong" ? "中" : "正"}
                  </button>
                ))}
              </span>
            </div>
          );
        })}
      </div>

      <div className="sa-drill-foot">
        <button type="button" className="sa-drill-btn is-primary" onClick={judge}>
          对答案
        </button>
        <span className="sa-drill-summary" aria-live="polite">
          {verdict === null ? `已标 ${marked} 爻` : `${total} 爻标对 ${hits} 爻`}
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
