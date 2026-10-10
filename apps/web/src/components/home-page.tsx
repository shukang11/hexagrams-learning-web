"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import "@/styles/index.css";

export function HomePage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const goToStartWithQuestion = useCallback(() => {
    const q = inputRef.current?.value.trim() ?? "";
    if (q) {
      router.push(`/start?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/start/");
    }
  }, [router]);

  const fillQuestion = useCallback((text: string) => {
    const input = inputRef.current;
    if (!input) return;
    input.value = text;
    input.focus();
  }, []);

  return (
    <div className="sa-container home-hero-viewport">
      <div className="hero-header-center">
        <div className="hero-subbadge">
          <span>☯</span>
          <span>先立足决策 · 依象数推演 · 凭 AI 参赞</span>
        </div>
        <h1 className="hero-main-title">知微见几 · 观象制器</h1>
        <p className="hero-subtitle">
          融通传统象数义理与当代博弈决策框架。提供仪式感起卦、势能与转机三断看板、AI 结构化策问与系统化易道研学图谱。
        </p>
      </div>

      <section className="query-console-card">
        <div className="query-input-row">
          <input
            ref={inputRef}
            type="text"
            className="query-main-input"
            id="home-question-input"
            placeholder="凝神静气，输入心中所占之事…"
            defaultValue="换工作去新团队的势能与风险如何？"
            onKeyDown={(e) => {
              if (e.key === "Enter") goToStartWithQuestion();
            }}
          />
        </div>
        <div className="intent-chips-row">
          <span className="intent-label">快捷情境：</span>
          <button
            type="button"
            className="intent-chip js-sample-tag"
            onClick={() => fillQuestion("求职发展与团队转型前景？")}
          >
            💼 事业发展
          </button>
          <button
            type="button"
            className="intent-chip js-sample-tag"
            onClick={() => fillQuestion("业务重组与商业投资决策？")}
          >
            📈 商业投资
          </button>
        </div>
        <div className="cta-actions-row">
          <button type="button" className="btn-hero-primary" id="btn-home-start" onClick={goToStartWithQuestion}>
            <span>凝神起卦</span>
            <span>→</span>
          </button>
          <Link href="/gua/" className="btn-hero-secondary">
            <span>速查 64 卦罗盘</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
