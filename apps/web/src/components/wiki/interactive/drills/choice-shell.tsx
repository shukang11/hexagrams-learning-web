"use client";

/**
 * 枚举壳（选择题）：一组或多组选项，单选或多选。
 *
 * 覆盖的题型（见 `drill-specs.ts` 的接线表）：
 *   天干/地支的阴阳五行、地支方位季节、六十甲子、地支冲合害刑、六冲六合。
 *
 * **答案永远来自 core**：本组件只收选择，把选择转成 core `check` 认识的 response，
 * 再把判定结果标回选项上。它不认识任何干支或卦象的对照关系——那些都在 `@hlw/core`。
 */
import { useCallback, useState } from "react";
import { trackDrillSubmit } from "./learning-log-bridge";
import type { ChoiceGroup, ChoiceSelection, ChoiceViewSpec } from "./drill-specs";

function isComplete(groups: readonly ChoiceGroup[], selection: ChoiceSelection): boolean {
  return groups.every((group) => (selection[group.key]?.length ?? 0) > 0);
}

function describeSelection(group: ChoiceGroup, values: string[] | undefined): string {
  return values && values.length > 0 ? values.join("、") : "未选";
}

export function ChoiceShell<TItem>({ spec }: { spec: ChoiceViewSpec<TItem> }) {
  const { drill, groups } = spec;
  const [item, setItem] = useState<TItem>(() => drill.itemOf(spec.initialKey));
  const [selection, setSelection] = useState<ChoiceSelection>({});
  const [verdict, setVerdict] = useState<boolean[] | null>(null);

  const pick = useCallback(
    (group: ChoiceGroup, option: string) => {
      setSelection((prev) => {
        const current = prev[group.key] ?? [];
        if (!group.multi) return { ...prev, [group.key]: [option] };
        if (group.noneOption && option === group.noneOption) {
          return { ...prev, [group.key]: [option] };
        }
        const withoutNone = current.filter((value) => value !== group.noneOption);
        const next = withoutNone.includes(option)
          ? withoutNone.filter((value) => value !== option)
          : [...withoutNone, option];
        return { ...prev, [group.key]: next };
      });
      setVerdict(null);
    },
    [],
  );

  const next = useCallback(() => {
    setItem(drill.gen());
    setSelection({});
    setVerdict(null);
  }, [drill]);

  const done = isComplete(groups, selection);
  const answers = spec.answer(item);

  const judge = useCallback(() => {
    if (!done) return;
    const response = spec.responseOf(item, selection);
    if (response === null || response === undefined) return;
    const result = drill.check(item, response);
    setVerdict(result);
    const wrong = groups
      .filter((group) => {
        const expected = answers[group.key] ?? [];
        const given = selection[group.key] ?? [];
        return (
          expected.length !== given.length || expected.some((value, i) => value !== given[i])
        );
      })
      .map((group) => {
        const expected = answers[group.key] ?? [];
        return `${group.label}：${describeSelection(group, selection[group.key])}（应为 ${
          expected.length > 0 ? expected.join("、") : "都无关"
        }）`;
      });
    trackDrillSubmit({
      drillId: drill.id,
      item: spec.prompt(item),
      correct: result.filter(Boolean).length,
      total: result.length,
      wrong,
    });
  }, [answers, done, drill, groups, item, selection, spec]);

  const hits = verdict ? verdict.filter(Boolean).length : 0;

  return (
    <div className="sa-drill">
      <div className="sa-drill-bar">
        <span className="sa-drill-badge">{drill.title}</span>
        <button type="button" className="sa-drill-btn" onClick={next}>
          换一题
        </button>
      </div>

      <p className="sa-drill-prompt">{spec.prompt(item)}</p>

      <div className="sa-drill-options">
        {groups.map((group) => {
          const chosen = selection[group.key] ?? [];
          const expected = answers[group.key] ?? [];
          return (
            <div key={group.key} className="sa-drill-option-group">
              <span className="sa-drill-option-label">{group.label}</span>
              <span className="sa-drill-choices">
                {group.options.map((option) => {
                  const selected = chosen.includes(option);
                  const isAnswer =
                    group.noneOption === option
                      ? expected.length === 0
                      : expected.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      className={[
                        "sa-drill-choice",
                        selected ? "is-selected" : "",
                        verdict ? (isAnswer ? "is-correct" : "") : "",
                        verdict && selected && !isAnswer ? "is-wrong" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => pick(group, option)}
                      aria-pressed={selected}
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
          disabled={!done}
        >
          对答案
        </button>
        <span className="sa-drill-summary" aria-live="polite">
          {verdict === null
            ? done
              ? "已选完，可以对答案"
              : "选完每一项再对答案"
            : `${verdict.length} 项答对 ${hits} 项`}
        </span>
      </div>

      {verdict && (
        <div className="sa-drill-feedback">
          <p className="sa-drill-feedback-line">
            正确答案：
            {groups
              .map((group) => {
                const expected = answers[group.key] ?? [];
                return `${group.label} ${
                  expected.length > 0 ? expected.join("、") : "都无关"
                }`;
              })
              .join(" · ")}
          </p>
          {spec.explain(item).map((line) => (
            <p key={line} className="sa-drill-feedback-line">
              {line}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
