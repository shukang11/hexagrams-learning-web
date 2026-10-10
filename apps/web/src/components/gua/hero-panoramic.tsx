import type { HexagramDetail, TrigramMeta } from "@hlw/core";
import type { TeachingPayload } from "@/lib/gua-teaching";
import { HeroTeachingPills } from "./hero-teaching-pills";

interface HeroPanoramicProps {
  hexagram: HexagramDetail;
  note?: { text: string; note: string } | null;
  pinyin: string;
  fullName: string;
  unicodeChar: string;
  bits: boolean[];
  ladderAriaLabel: string;
  xiaoXi: { label: string } | null;
  palaceRank: { palaceName: string; rank: string } | null;
  wuxing: { label: string } | null;
  upperMeta: TrigramMeta | null;
  lowerMeta: TrigramMeta | null;
  teaching: TeachingPayload;
  parsedXiang: { daxiang?: string };
}

export function HeroPanoramic({
  hexagram,
  note = null,
  pinyin,
  fullName,
  bits,
  ladderAriaLabel,
  xiaoXi,
  palaceRank,
  wuxing,
  upperMeta,
  lowerMeta,
  teaching,
  parsedXiang,
}: HeroPanoramicProps) {
  return (
    <header className="hero-panoramic-card">
      <div className="hero-header-top">
        <div className="hex-hero-left">
          <div className="mini-ladder" role="img" aria-label={ladderAriaLabel}>
            {bits.slice().reverse().map((b, i) => (
              <div key={i} className={`mini-yao ${b ? "yang" : "yin"}`}>
                {b ? <span className="bar" /> : <><span className="bar" /><span className="bar" /></>}
              </div>
            ))}
          </div>
        </div>

        <div className="hero-titles">
          <div className="hero-tag-row">
            <span className="gua-pinyin-tag">{pinyin}</span>
            {xiaoXi && <span className="xiaoxi-badge">十二辟卦 · {xiaoXi.label}</span>}
            {palaceRank && <span className="palace-badge">{palaceRank.palaceName}{palaceRank.rank}</span>}
          </div>

          <h1 className="hero-main-title">{hexagram.name}卦（{fullName}）</h1>

          <p className="hero-subtext">
            上卦为{hexagram.upperTrigram}（{upperMeta?.nature}）、下卦为{hexagram.lowerTrigram}（{lowerMeta?.nature}）· {wuxing?.label}
          </p>

          <HeroTeachingPills teaching={teaching} />
        </div>
      </div>

      <div className="hero-core-texts">
        <div className="hex-ci-quote">
          <div className="hex-ci-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
            <span>【卦辞】</span>
          </div>
          <blockquote className="hex-ci-text">{note ? note.text : hexagram.guaci}</blockquote>
          {note && <p className="hex-ci-note"><span className="hex-ci-note-tag">注</span>{note.note}</p>}
        </div>

        {parsedXiang.daxiang && (
          <div className="hex-xiang-box">
            <strong className="hex-xiang-label">【大象传】</strong>
            <span className="hex-xiang-text">{parsedXiang.daxiang}</span>
          </div>
        )}

        {hexagram.tuan && (
          <details className="hex-tuan-details">
            <summary className="hex-tuan-summary">
              <span>研读【彖传大旨】（孔子赞易 · 推论因果）</span>
              <span className="hex-tuan-toggle">
                <span>展开释文</span>
                <svg className="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </summary>
            <div className="hex-tuan-body">
              <strong>《彖》曰：</strong>{hexagram.tuan}
            </div>
          </details>
        )}
      </div>
    </header>
  );
}
