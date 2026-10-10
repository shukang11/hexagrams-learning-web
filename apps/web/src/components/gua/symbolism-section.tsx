import type { HexagramDetail } from "@hlw/core";

interface SymbolismSectionProps {
  hexagram: HexagramDetail;
  parsedSymbolism: Array<{ category: string; detail: string }>;
}

export function SymbolismSection({ hexagram, parsedSymbolism }: SymbolismSectionProps) {
  const hasMisc =
    (hexagram.misconceptions && hexagram.misconceptions.length > 0) ||
    (hexagram.examples && hexagram.examples.length > 0);

  return (
    <>
      <div className="detail-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">万物类象体系</h2>
            <p className="section-subtitle">“触类而长之，神明之德，触类而通”——古今人事与器物对应</p>
          </div>
          <span className="section-tag">物象映照</span>
        </div>

        {parsedSymbolism.length > 0 ? (
          <div className="symbolism-category-grid">
            {parsedSymbolism.map((item) => (
              <div key={`${item.category}-${item.detail}`} className="sym-card">
                <div className="sym-cat-badge">{item.category}</div>
                <div className="sym-content">{item.detail}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-hint">暂无特定类象信息</p>
        )}
      </div>

      <div className="detail-section">
        <div className="section-head">
          <div>
            <h2 className="section-title">义理核心与实战断卦要诀</h2>
            <p className="section-subtitle">将深奥爻理落实为具体问事时的断事准则</p>
          </div>
          <span className="section-tag">实战心法</span>
        </div>

        <div className="divination-two-cols">
          <div className="divination-panel essence-panel">
            <h3 className="panel-subhead">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <span>卦之要义 (核心主轴)</span>
            </h3>
            <ul className="panel-list">
              {(hexagram.essence || []).map((e) => (
                <li key={e}>
                  <span className="bullet">✦</span>
                  <span>{e}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="divination-panel notes-panel">
            <h3 className="panel-subhead">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
              <span>实战占断关键</span>
            </h3>
            <ul className="panel-list">
              {(hexagram.divinationNote || []).map((note) => (
                <li key={note}>
                  <span className="bullet">●</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {hasMisc && (
        <div className="detail-section">
          <div className="section-head">
            <div>
              <h2 className="section-title">常见误区与典型案例复盘</h2>
              <p className="section-subtitle">破除机械死板的占问理解，结合现代场景融会贯通</p>
            </div>
            <span className="section-tag">决策复盘</span>
          </div>

          <div className="misc-examples-grid">
            {hexagram.misconceptions && hexagram.misconceptions.length > 0 && (
              <div className="misc-card">
                <div className="misc-head">
                  <span className="misc-icon">⚠️</span>
                  <span className="misc-title">断卦常见误区 (谨防死扣字眼)</span>
                </div>
                <ul className="misc-list">
                  {hexagram.misconceptions.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {hexagram.examples && hexagram.examples.length > 0 && (
              <div className="example-card">
                <div className="example-head">
                  <span className="example-icon">💡</span>
                  <span className="example-title">现代决策场景映射</span>
                </div>
                <ul className="example-list">
                  {hexagram.examples.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
