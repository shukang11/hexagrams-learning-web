"use client";

import Link from "next/link";
import { lineTitle } from "@hlw/core";
import { extractDaxiang } from "@/lib/hexagram-detail";
import {
  formatCastSource,
  formatResultTimestamp,
  movingLineSummary,
} from "@/lib/result-page-helpers";
import { useResultPage } from "@/hooks/use-result-page";
import { CompareYaoList } from "@/components/result/compare-yao-list";

export function ResultPageView() {
  const {
    phase,
    outputFormat,
    setOutputFormat,
    ruleTableOpen,
    setRuleTableOpen,
    outputText,
    copyShareLink,
    copyOutput,
    downloadOutput,
    recastHref,
    changedLinesOf,
  } = useResultPage();

  if (phase.status === "loading") {
    return (
      <div className="sa-container sa-container--prose result-page-wrap">
        <div className="loading-state" role="status">
          <div className="spinner" />
          <p>正在推演卦象，请稍候…</p>
        </div>
      </div>
    );
  }

  if (phase.status === "notice") {
    const isError = phase.variant === "error";
    return (
      <div className="sa-container sa-container--prose result-page-wrap">
        <div className="loading-state" role="status">
          <div className={isError ? "result-notice result-notice--error" : "result-notice"}>
            <p>
              {isError
                ? "卦象数据解析失败，可能是链接参数损坏或网络中断。"
                : "未检测到有效的卦象参数，或该分享链接已失效。"}
            </p>
            <Link href="/start/" className="sa-btn sa-btn--primary">前往起卦</Link>
          </div>
        </div>
      </div>
    );
  }

  const { result, primary, changed, question } = phase;
  const hasChanged = result.changingLines.length > 0;
  const summary = movingLineSummary(result);

  return (
    <div className="sa-container sa-container--prose result-page-wrap">
      <div className="result-panel">
        <section className="query-summary-banner">
          <div className="query-left-meta">
            <span className="query-tag">本次策问</span>
            <h1 className="query-title">
              {question ? `问事：${question}` : "观象明理 · 心诚自应"}
            </h1>
            <p className="query-time">
              推演于 {formatResultTimestamp()} · {formatCastSource(result.source)}
            </p>
          </div>
          <div className="sa-btn-group tools">
            <button type="button" className="sa-btn sa-btn--secondary sa-btn--sm" onClick={() => void copyShareLink()}>
              复制复现链接
            </button>
            <Link href={recastHref} className="sa-btn sa-btn--secondary sa-btn--sm">
              重新起卦
            </Link>
          </div>
        </section>

        <section className="gua-compare-deck" aria-label="本卦与变卦对照">
          <div className="gua-box-card primary">
            <span className="card-corner-tag">本卦 · 当前定态</span>
            <h2 className="gua-name-title">{primary.name}（第 {primary.id} 卦）</h2>
            <p className="gua-nature-desc">上{primary.upperTrigram} 下{primary.lowerTrigram}</p>
            <CompareYaoList lines={result.lines} changing={result.changingLines} />
            <dl className="gua-text-block">
              <dt>卦辞</dt>
              <dd>{primary.guaci || "—"}</dd>
              <dt>大象</dt>
              <dd>{extractDaxiang(primary.xiang) || "—"}</dd>
            </dl>
          </div>
          <div className="compare-arrow" aria-hidden="true">➔</div>
          <div className="gua-box-card secondary">
            {hasChanged && changed ? (
              <>
                <span className="card-corner-tag">变卦 · 未来演变</span>
                <h2 className="gua-name-title">{changed.name}（第 {changed.id} 卦）</h2>
                <p className="gua-nature-desc">上{changed.upperTrigram} 下{changed.lowerTrigram}</p>
                <CompareYaoList lines={changedLinesOf(result.lines)} changing={[]} />
                <dl className="gua-text-block">
                  <dt>卦辞</dt>
                  <dd>{changed.guaci || "—"}</dd>
                  <dt>大象</dt>
                  <dd>{extractDaxiang(changed.xiang) || "—"}</dd>
                </dl>
              </>
            ) : (
              <>
                <span className="card-corner-tag">变卦 · 未来演变</span>
                <h2 className="gua-name-title">无变卦</h2>
                <p className="gua-nature-desc">六爻皆静，纯依本卦彖象占之。</p>
                <CompareYaoList lines={result.lines} changing={[]} />
                <dl className="gua-text-block">
                  <dt>卦辞</dt>
                  <dd>—</dd>
                  <dt>大象</dt>
                  <dd>—</dd>
                </dl>
              </>
            )}
          </div>
        </section>

        <section className="rule-bar">
          <p className="rule-bar__text">
            断卦重心：<strong>当前 {summary.count} 个动爻{summary.labels}</strong> 规则判定：{summary.rule}
          </p>
          <button
            type="button"
            className="rule-bar__toggle"
            aria-expanded={ruleTableOpen}
            aria-controls="rule-table"
            onClick={() => setRuleTableOpen((o) => !o)}
          >
            {ruleTableOpen ? "收起判定表" : "查看 0–6 动爻判定表"}
          </button>
        </section>
        <div className="rule-table" id="rule-table" hidden={!ruleTableOpen}>
          <ul>
            <li><strong>0 动爻</strong>：以本卦卦辞断。</li>
            <li><strong>1 动爻</strong>：以本卦该动爻爻辞为主断。</li>
          </ul>
        </div>

        <section className="yaoci-section" aria-labelledby="yaoci-section-title">
          <h2 className="section-title" id="yaoci-section-title">动爻爻辞</h2>
          <div className="yaoci-list">
            {result.changingLines.length === 0 ? (
              <p className="yaoci-empty">六爻皆静，无动爻。以本卦卦辞与大象断之。</p>
            ) : (
              result.changingLines.map((position) => {
                const idx = position - 1;
                const value = result.lines[idx]!;
                const isYang = value === 9;
                return (
                  <article key={position} className="yaoci-card">
                    <div className="yaoci-header">
                      <span className="yaoci-tag">
                        {lineTitle(value, position)} · {isYang ? "老阳变阴" : "老阴变阳"}
                      </span>
                    </div>
                    <p className="yaoci-text">{primary.yaoci?.[idx] ?? "该爻爻辞暂缺，请查阅原典。"}</p>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <section className="ai-prompt-station" aria-labelledby="prompt-station-title">
          <header className="prompt-station-header">
            <h2 className="prompt-station-title" id="prompt-station-title">导出与 AI 策问提示词</h2>
            <div className="format-picker" role="group" aria-label="导出格式">
              {(["prompt", "text", "json"] as const).map((fmt) => (
                <label key={fmt}>
                  <input
                    type="radio"
                    name="export-fmt"
                    value={fmt}
                    checked={outputFormat === fmt}
                    onChange={() => setOutputFormat(fmt)}
                  />
                  {fmt === "prompt" ? "策问提示词" : fmt === "text" ? "卦辞摘要" : "JSON（core 规范）"}
                </label>
              ))}
            </div>
          </header>
          <pre className="prompt-box" tabIndex={0}>{outputText}</pre>
          <div className="sa-btn-group prompt-actions">
            <button type="button" className="sa-btn sa-btn--primary sa-btn--sm" onClick={() => void copyOutput()}>
              复制当前格式
            </button>
            <button type="button" className="sa-btn sa-btn--secondary sa-btn--sm" onClick={downloadOutput}>
              下载为文件
            </button>
          </div>
        </section>

        <section className="knowledge-path-link-bar">
          <div>
            <h2>深入研习本卦：{primary.name}</h2>
            <p>
              继续探究{primary.name}的卦德、卦变与五行生克，以及它在错综互卦网络中的坐标。
            </p>
          </div>
          <Link href={`/gua/${primary.slug}/`} className="sa-btn sa-btn--secondary">
            进入单卦详解
          </Link>
        </section>
      </div>
    </div>
  );
}
