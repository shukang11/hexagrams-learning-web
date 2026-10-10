"use client";

import { SaBadge, SaCard } from "@/components/sa-primitives";
import { CAST_TAB_LABELS } from "@/hooks/start/cast-mode";
import { useStartPage } from "@/hooks/use-start-page";
import { CoinCastPanel } from "@/components/start/coin-cast-panel";
import { ManualCastPanel } from "@/components/start/manual-cast-panel";
import { NumberCastPanel } from "@/components/start/number-cast-panel";
import { TimeCastPanel } from "@/components/start/time-cast-panel";

export function StartPage() {
  const { mode, setMode, onTabListKeyDown, ALL_MODES, question, setQuestion, clearQuestion } =
    useStartPage();

  return (
    <div className="sa-container sa-container--prose start-container">
        
        <header className="start-header">
          <SaBadge variant="primary">☯ 筮仪观象</SaBadge>
          <h1 className="start-title">起卦问事</h1>
          <p className="start-desc">“无事不占，不动不占”。请端肃心志，默想心中所求之事（事业、情感、抉择等），而后择法起卦。</p>
        </header>
    
        
        <SaCard variant="default" className="question-card">
          <div className="question-inner">
            <label htmlFor="cast-question" className="question-label">
              <span>心中所问（可选，仅存于本地）：</span>
              <span className="muted" style={{ fontSize: "0.8rem", fontWeight: "normal" }}>不上传网络，保护隐私</span>
            </label>
            <div className="question-input-wrap">
              <input
                type="text"
                id="cast-question"
                className="question-input"
                placeholder="例如：今年春季换工作是否顺利？当前项目走向如何？"
                maxLength={60}
                autoComplete="off"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button
                type="button"
                id="clear-question-btn"
                className="clear-btn"
                title="清空"
                aria-label="清空"
                onClick={() => {
                  clearQuestion();
                  document.getElementById("cast-question")?.focus();
                }}
              >
                ×
              </button>
            </div>
          </div>
        </SaCard>
    
        
        <div className="cast-tabs-nav" role="tablist" onKeyDown={onTabListKeyDown}>
          {ALL_MODES.map((castMode) => {
            const active = mode === castMode;
            const label = CAST_TAB_LABELS[castMode];
            return (
              <button
                key={castMode}
                type="button"
                className={`cast-tab-btn${active ? " active" : ""}`}
                id={`tab-${castMode}`}
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${castMode}`}
                tabIndex={active ? 0 : -1}
                onClick={() => setMode(castMode)}
              >
                <span className="cast-tab-icon">{label.icon}</span>
                <span className="cast-tab-text">
                  <strong>{label.title}</strong>
                  <small>{label.subtitle}</small>
                </span>
              </button>
            );
          })}
        </div>
    
        
        <div
          id="panel-coin"
          className={`cast-panel${mode === "coin" ? " active" : ""}`}
          role="tabpanel"
          aria-labelledby="tab-coin"
          hidden={mode !== "coin"}
        >
          <CoinCastPanel active={mode === "coin"} question={question} />
        </div>
    
        
        <div
          id="panel-manual"
          className={`cast-panel${mode === "manual" ? " active" : ""}`}
          role="tabpanel"
          aria-labelledby="tab-manual"
          hidden={mode !== "manual"}
        >
          <ManualCastPanel question={question} />
        </div>
    
        
        <div
          id="panel-number"
          className={`cast-panel${mode === "number" ? " active" : ""}`}
          role="tabpanel"
          aria-labelledby="tab-number"
          hidden={mode !== "number"}
        >
          <NumberCastPanel question={question} />
        </div>
    
        
        <div
          id="panel-time"
          className={`cast-panel${mode === "time" ? " active" : ""}`}
          role="tabpanel"
          aria-labelledby="tab-time"
          hidden={mode !== "time"}
        >
          <TimeCastPanel active={mode === "time"} question={question} />
        </div>
      </div>
  );
}
