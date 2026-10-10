import type { ParsedYao } from "@/lib/gua-detail-helper";

const POS_STAT: Record<number, string> = {
  1: "初位 · 根基慎始",
  2: "二位 · 中正得誉",
  3: "三位 · 多凶慎行",
  4: "四位 · 多惧知进",
  5: "五位 · 君位尊贵",
  6: "上位 · 穷极收官",
  7: "用位 · 极至通达",
};

export function YaoListSection({ yaoList }: { yaoList: ParsedYao[] }) {
  return (
    <div className="detail-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">六爻精解 · 辞传逐爻详释</h2>
          <p className="section-subtitle">“爻者，言乎变者也”——自初至上，体会事物在不同时空维度的细微吉凶</p>
        </div>
        <span className="section-tag">爻位时中</span>
      </div>

      <div className="yao-cards-stack">
        {yaoList.slice().reverse().map((y) => (
          <article key={y.pos} className={`yao-article-card ${y.isYang ? "yang-card" : "yin-card"}`}>
            <header className="yao-header">
              <div className="yao-title-box">
                <div className={`yao-glyph-chip ${y.isYang ? "yang" : "yin"}`}>
                  {y.isYang ? <div className="bar full" /> : <><div className="bar split" /><div className="bar split" /></>}
                </div>
                <div className="yao-titles">
                  <h3 className="yao-name-text">{y.name}</h3>
                  <span className="yao-pos-name">{y.posName} · {y.natureLabel}</span>
                </div>
              </div>

              <div className="yao-meta-pills">
                <span className="pill-yao-type">{y.isYang ? "阳爻 (九)" : "阴爻 (六)"}</span>
                <span className="pill-pos-stat">{POS_STAT[y.pos] ?? ""}</span>
              </div>
            </header>

            <div className="yao-body">
              <div className="yao-ci-container">
                <span className="yao-ci-label">【爻辞】</span>
                <p className="yao-ci-text">{y.ci}</p>
                {y.note && <p className="yao-ci-note"><span className="yao-note-tag">注</span>{y.note}</p>}
              </div>

              {y.xiaoxiang && (
                <div className="yao-xiaoxiang-container">
                  <span className="xiaoxiang-label">【小象传】</span>
                  <blockquote className="xiaoxiang-text">{y.xiaoxiang}</blockquote>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
