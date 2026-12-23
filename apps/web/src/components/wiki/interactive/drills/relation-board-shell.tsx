"use client";

/**
 * 十五对爻位关系壳（题组 `cheng-cheng-bi-ying`）：题面一卦，题板列出全部十五对，
 * 每一对多选成立的标签（比 / 承 / 乘 / 应 / 敌应），也可以一个都不带。
 *
 * 为什么必须独立成壳：这是唯一「同一题里十五个作答组、每组还多选」的题型。
 * 塞进枚举壳（一组选项一次作答）会把十五对压成一道选择题，读者就没法逐对标了；
 * 逐爻标定壳则是「一爻一个开关」，也放不下成对关系。
 *
 * 判定仍全部来自 `@hlw/core`（`lineRelations`）：本文件只给出标签的书写顺序与题板形态，
 * 不判断哪一对该带什么标签。
 */
import { linePosName, type LinePairRelation, type LineRelationTag, type LinePos } from "@hlw/core";
import { useCallback, useState } from "react";
import { trackDrillSubmit } from "./learning-log-bridge";
import type { RelationBoardViewSpec } from "./drill-specs";

/** 十二字标签的短位名：题板上「初·二」比「初爻·二爻」好读，也放得下五个标签。 */
const POS_CHAR = ["初", "二", "三", "四", "五", "上"] as const;

function pairLabel(pair: LinePairRelation): string {
  return `${pair.lower}-${pair.upper}`;
}

function pairPositionText(pair: LinePairRelation): string {
  return `${POS_CHAR[pair.lower - 1]}·${POS_CHAR[pair.upper - 1]}`;
}

export function RelationBoardShell({ spec }: { spec: RelationBoardViewSpec }) {
  const { drill } = spec;
  const [item, setItem] = useState(() => drill.itemOf(spec.initialHexagramId));
  const [picks, setPicks] = useState<string[][]>(() =>
    item.answer.map(() => []),
  );
  const [verdict, setVerdict] = useState<boolean[] | null>(null);

  const options = [...spec.tagOptions, spec.noneOption];
  const pairs = item.answer;

  const toggle = useCallback(
    (index: number, option: string) => {
      setPicks((prev) =>
        prev.map((current, i) => {
          if (i !== index) return current;
          if (option === spec.noneOption) return [option];
          const withoutNone = current.filter((value) => value !== spec.noneOption);
          return withoutNone.includes(option)
            ? withoutNone.filter((value) => value !== option)
            : [...withoutNone, option];
        }),
      );
      setVerdict(null);
    },
    [spec.noneOption],
  );

  const next = useCallback(() => {
    const fresh = drill.gen();
    setItem(fresh);
    setPicks(fresh.answer.map(() => []));
    setVerdict(null);
  }, [drill]);

  const judged = picks.filter((tags) => tags.length > 0).length;

  const judge = useCallback(() => {
    // 标签按 core 的书写顺序交回，逐对复用题面给出的 lower/upper：
    // 这样「同一对」由题组本身确定，壳不靠下标猜。
    const response: LinePairRelation[] = pairs.map((pair, index) => {
      const picked = picks[index] ?? [];
      const tags = spec.tagOptions.filter((tag) => picked.includes(tag)) as LineRelationTag[];
      return { lower: pair.lower, upper: pair.upper, tags };
    });
    const result = drill.check(item, response);
    setVerdict(result);
    trackDrillSubmit({
      drillId: drill.id,
      item: spec.itemLabel(item),
      correct: result.filter(Boolean).length,
      total: result.length,
      wrong: pairs
        .filter((_, index) => result[index] === false)
        .map((pair) => `${pairLabel(pair)} 漏标或标错`),
    });
  }, [drill, item, pairs, picks, spec]);

  const hits = verdict ? verdict.filter(Boolean).length : 0;

  return (
    <div className="sa-drill">
      <div className="sa-drill-bar">
        <span className="sa-drill-badge">{drill.title}</span>
        <span className="sa-drill-title">{spec.itemLabel(item)}</span>
        <button type="button" className="sa-drill-btn" onClick={next}>
          换一卦
        </button>
      </div>

      <p className="sa-drill-prompt">{spec.prompt(item)}</p>

      <div className="sa-drill-relations">
        {pairs.map((pair, index) => {
          const expected = pair.tags;
          const ok = verdict ? verdict[index] : null;
          const picked = picks[index] ?? [];
          return (
            <div
              key={pairLabel(pair)}
              className={[
                "sa-drill-relation-row",
                ok === true ? "is-correct" : "",
                ok === false ? "is-wrong" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="sa-drill-relation-pair" title={pairPositionText(pair)}>
                {pairLabel(pair)}
              </span>
              <span className="sa-drill-relation-tags">
                {options.map((option) => {
                  const selected = picked.includes(option);
                  const isAnswer =
                    option === spec.noneOption
                      ? expected.length === 0
                      : expected.includes(option as LineRelationTag);
                  return (
                    <button
                      key={option}
                      type="button"
                      className={[
                        "sa-drill-choice",
                        selected ? "is-selected" : "",
                        verdict && isAnswer ? "is-correct" : "",
                        verdict && selected && !isAnswer ? "is-wrong" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => toggle(index, option)}
                      aria-pressed={selected}
                      aria-label={`${linePosName(pair.lower as LinePos)}与${linePosName(
                        pair.upper as LinePos,
                      )}：${option}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </span>
            </div>
          );
        })}
      </div>

      <div className="sa-drill-foot">
        <button
          type="button"
          className="sa-drill-btn is-primary"
          onClick={judge}
          disabled={judged === 0}
        >
          对答案
        </button>
        <span className="sa-drill-summary" aria-live="polite">
          {verdict === null
            ? judged === 0
              ? "十五对里，标出带标签的那几对（一个都不带的可以不选）"
              : `已标 ${judged} 对`
            : `${pairs.length} 对标对 ${hits} 对`}
        </span>
      </div>

      {verdict && (
        <>
          <div className="sa-drill-feedback">
            {spec.explain(item).map((line) => (
              <p key={line} className="sa-drill-feedback-line">
                {line}
              </p>
            ))}
          </div>
          <ol className="sa-drill-reasons">
            {pairs.map((pair, index) => (
              <li key={pairLabel(pair)} className="sa-drill-reason">
                {`${pairLabel(pair)}：${
                  pair.tags.length > 0 ? pair.tags.join("、") : spec.noneOption
                }`}
                <span className="sa-drill-verdict">
                  {verdict[index]
                    ? "你标对了"
                    : `你标的是 ${(picks[index] ?? []).join("、") || "无"}`}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
