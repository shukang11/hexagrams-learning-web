"use client";

/**
 * 逐爻作答壳（题组 `liu-shen` / `liu-qin` / `najia`）：六行，每行若干下拉框。
 *
 * 为什么是下拉（而不是一排按钮）：
 *   · 六神一行 6 选，纳甲一行 10 干 × 12 支；平铺成按钮时一行要挤十几二十个chip，
 *     六行连起来读者分不清「哪个选项属于哪一爻」；
 *   · 下拉把选项收进行内，六行高度守恒 —— DESIGN.md §8.2 点名允许「6 个爻位下拉框」这种形态。
 *
 * 判定仍全部来自 `@hlw/core`：本组件只收「每一爻每一组选了什么」，
 * 拼成 core `check` 认识的 response，再把逐爻结果标回行上。
 * 六神 / 六亲 / 纳甲的对照表一页都不在本文件里。
 */
import { linePosName, type LinePos } from "@hlw/core";
import { useCallback, useState } from "react";
import { trackDrillSubmit } from "./learning-log-bridge";
import type { ChoiceGroup, LineChoiceViewSpec } from "./drill-specs";

/** 初爻 → 上爻的作答记录，按 group key 取值。 */
type RowSelection = Record<string, string>;

const LINE_POSITIONS = [1, 2, 3, 4, 5, 6] as const;
/** 题板自上而下：上爻在最上（与爻位标定、中正两壳同一视线顺序）。 */
const LINE_ORDER = [6, 5, 4, 3, 2, 1] as const;

function emptyRows(): RowSelection[] {
  return LINE_POSITIONS.map(() => ({}));
}

function rowText(groups: readonly ChoiceGroup[], row: RowSelection): string {
  return groups
    .map((group) => row[group.key])
    .filter((value): value is string => Boolean(value))
    .join("");
}

export function LineChoiceShell<TItem>({ spec }: { spec: LineChoiceViewSpec<TItem> }) {
  const { drill, groups } = spec;
  const [item, setItem] = useState<TItem>(() => drill.itemOf(spec.initialKey));
  const [rows, setRows] = useState<RowSelection[]>(emptyRows);
  const [verdict, setVerdict] = useState<boolean[] | null>(null);

  const pick = useCallback((index: number, key: string, value: string) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
    setVerdict(null);
  }, []);

  const next = useCallback(() => {
    setItem(drill.gen());
    setRows(emptyRows());
    setVerdict(null);
  }, [drill]);

  const answers = spec.answer(item);
  const done = rows.every((row) => groups.every((group) => Boolean(row[group.key])));

  const judge = useCallback(() => {
    if (!done) return;
    const response = spec.responseOf(item, rows);
    if (response === null || response === undefined) return;
    const result = drill.check(item, response);
    setVerdict(result);
    const wrong = LINE_ORDER.filter((pos) => result[pos - 1] === false).map(
      (pos) => `${linePosName(pos as LinePos)}选了${rowText(groups, rows[pos - 1]!) || "未选"}`,
    );
    trackDrillSubmit({
      drillId: drill.id,
      item: spec.itemLabel(item),
      correct: result.filter(Boolean).length,
      total: result.length,
      wrong,
    });
  }, [done, drill, groups, item, rows, spec]);

  const hits = verdict ? verdict.filter(Boolean).length : 0;
  const total = answers.length;
  const filled = rows.filter((row) => groups.some((group) => Boolean(row[group.key]))).length;

  return (
    <div className="sa-drill">
      <div className="sa-drill-bar">
        <span className="sa-drill-badge">{drill.title}</span>
        <span className="sa-drill-title">{spec.itemLabel(item)}</span>
        <button type="button" className="sa-drill-btn" onClick={next}>
          换一题
        </button>
      </div>

      <p className="sa-drill-prompt">{spec.prompt(item)}</p>

      <div className="sa-drill-lines">
        {LINE_ORDER.map((pos) => {
          const index = pos - 1;
          const row = rows[index] ?? {};
          const ok = verdict ? verdict[index] : null;
          return (
            <div
              key={pos}
              className={[
                "sa-drill-line",
                ok === true ? "is-correct" : "",
                ok === false ? "is-wrong" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="sa-drill-line-pos">{linePosName(pos as LinePos)}</span>
              <span className="sa-drill-line-fields">
                {groups.map((group) => (
                  <label key={group.key} className="sa-drill-line-field">
                    <span className="sa-drill-line-label">{group.label}</span>
                    <select
                      className="sa-drill-select"
                      value={row[group.key] ?? ""}
                      onChange={(event) => pick(index, group.key, event.target.value)}
                      aria-label={`${linePosName(pos as LinePos)}的${group.label}`}
                    >
                      <option value="">未选</option>
                      {group.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </span>
              <span className="sa-drill-line-mark" aria-hidden="true">
                {verdict === null ? (rowText(groups, row) ? "已填" : "—") : ok ? "✓" : "✗"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="sa-drill-foot">
        <button type="button" className="sa-drill-btn is-primary" onClick={judge} disabled={!done}>
          对答案
        </button>
        <span className="sa-drill-summary" aria-live="polite">
          {verdict === null
            ? done
              ? "六爻都填了，可以对答案"
              : `已填 ${filled} 爻，还差 ${total - filled} 爻`
            : `${total} 爻答对 ${hits} 爻`}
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
            {LINE_ORDER.map((pos) => {
              const index = pos - 1;
              const expected = answers[index] ?? {};
              const given = rows[index] ?? {};
              const expectedText = groups
                .map((group) => expected[group.key] ?? "—")
                .join("");
              const givenText = rowText(groups, given);
              return (
                <li key={pos} className="sa-drill-reason">
                  {`${linePosName(pos as LinePos)}：${expectedText}`}
                  <span className="sa-drill-verdict">
                    {verdict[index]
                      ? "你答对了"
                      : `你填的是 ${givenText || "未选"}，应为 ${expectedText}`}
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}
