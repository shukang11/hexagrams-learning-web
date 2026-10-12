"use client";

import { useCallback, useEffect, useState } from "react";
import { castByTime } from "@hlw/core";
import { SaCard } from "@/components/sa-primitives";
import { HexagramPairPreviewView } from "@/components/start/hexagram-pair-preview-view";
import { hexagramPairFromLines } from "@/lib/start-hexagram-pair";
import { hexagramNameOf } from "@/lib/start-hexagram-names";
import { timeFormulaText, trigramPairText } from "@/lib/start-number-time-formulas";
import { goToResult } from "@/lib/start-cast-navigation";

type TimeState = "loading" | "ready" | "error";

export function TimeCastPanel({ active, question }: { active: boolean; question: string }) {
  const [timeState, setTimeState] = useState<TimeState>("loading");
  const [nowLabel, setNowLabel] = useState("正在读取此刻时空...");
  const [formula, setFormula] = useState("年支序＋月＋日 → 上卦；＋时辰 → 下卦与动爻");
  const [paramsText, setParamsText] = useState("等待起卦");
  const [castResult, setCastResult] = useState<Awaited<ReturnType<typeof castByTime>> | null>(null);

  const loadTime = useCallback(() => {
    const at = new Date();
    setTimeState("loading");
    setCastResult(null);
    setNowLabel("正在读取此刻时空…");
    setFormula("依当下农历年月日时取数：年支序＋月＋日 → 上卦；再＋时辰序 → 下卦与动爻。");
    setParamsText("等待起卦");

    void castByTime(at)
      .then((result) => {
        setCastResult(result);
        setTimeState("ready");
        const p = result.timeParams;
        const gregorian = at.toLocaleString("zh-CN", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        setNowLabel(`农历 ${p.monthInChinese}月${p.dayInChinese} ${p.timeZhi}时 · 公历 ${gregorian}`);
        setFormula(timeFormulaText(p));
        setParamsText(trigramPairText(p.upperNum, p.lowerNum));
      })
      .catch(() => {
        setCastResult(null);
        setTimeState("error");
        setNowLabel("此刻时空读取失败");
        setFormula("农历换算组件未能加载。请检查网络后重试，或改用数字起卦。");
        setParamsText("等待起卦");
      });
  }, []);

  useEffect(() => {
    if (active) loadTime();
  }, [active, loadTime]);

  const pair = castResult ? hexagramPairFromLines(castResult.lines) : null;

  const handleComplete = () => {
    if (timeState === "ready" && castResult) {
      goToResult(castResult.lines, "time", question);
    }
  };

  return (
    <div className="cast-grid">
      <SaCard variant="glow" className="coin-stage-card">
        <div className="stage-header">
          <span className="stage-step-tag">时间起卦</span>
          <span className="stage-target-tag">依当下农历年月日时取数（邵雍梅花正法）</span>
        </div>

        <div className="roll-result-box">
          <div className="roll-summary" id="time-now-label">{nowLabel}</div>
          <div className="roll-line-desc" id="time-formula">{formula}</div>
          <p className="time-lock-hint" id="time-lock-hint">
            卦象不会随系统时间自动更新；时辰若已变，请点「按此刻重新起卦」。
          </p>
        </div>

        <div className="stage-actions">
          <button
            type="button"
            id="btn-time-complete"
            className="sa-btn sa-btn--primary sa-btn--lg toss-btn"
            disabled={timeState !== "ready"}
            onClick={handleComplete}
          >
            {timeState === "loading"
              ? "⏱️ 正在读取此刻时空…"
              : timeState === "error"
                ? "成卦 · 需先成功读取时空"
                : "⏱️ 成卦 · 查看卦象详解 →"}
          </button>
          <button
            type="button"
            id="btn-time-refresh"
            className="sa-btn sa-btn--secondary"
            disabled={timeState === "loading"}
            title="按当前时刻重新计算卦象"
            onClick={loadTime}
          >
            ↻ 按此刻重新起卦
          </button>
        </div>
      </SaCard>

      <SaCard variant="default" className="manual-preview-card">
        <div className="ladder-header">
          <h3>卦象预览</h3>
          <span className="ladder-hint" id="time-params">{paramsText}</span>
        </div>

        <HexagramPairPreviewView pair={pair} nameOf={hexagramNameOf} empty={!castResult} />
      </SaCard>
    </div>
  );
}
