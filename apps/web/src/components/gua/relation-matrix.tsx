import Link from "next/link";
import type { HexagramDetail } from "@hlw/core";
import { hexagramSymbol } from "@hlw/core";

interface RelationGua {
  id: number;
  name: string;
  slug: string;
  upperTrigram: string;
  lowerTrigram: string;
}

interface RelationMatrixProps {
  hexagram: HexagramDetail;
  unicodeChar: string;
  cuoGua: RelationGua | null;
  zongGua: RelationGua | null;
  huGua: RelationGua | null;
}

export function RelationMatrix({ hexagram, unicodeChar, cuoGua, zongGua, huGua }: RelationMatrixProps) {
  return (
    <div className="detail-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">四维立体卦变网络</h2>
          <p className="section-subtitle">“错综其数，极数知来”——全景审视本卦的潜在面、对立面与内部隐藏动力</p>
        </div>
        <span className="section-tag">动态拓扑</span>
      </div>

      <div className="relation-quad-grid">
        <div className="rel-quad-card current">
          <div className="rel-head-row">
            <div className="rel-badge">当前本卦</div>
            <div className="rel-symbol">{unicodeChar}</div>
          </div>
          <div className="rel-name">{hexagram.name}卦</div>
          <div className="rel-tag">{hexagram.upperTrigram}{hexagram.lowerTrigram} · 立足当下</div>
          <p className="rel-desc">你当前所处的核心场域与基本盘。</p>
        </div>

        {cuoGua ? (
          <Link href={`/gua/${cuoGua.slug}/`} className="rel-quad-card">
            <div className="rel-head-row">
              <div className="rel-badge highlight">错卦 · 阴阳对立</div>
              <div className="rel-symbol">{hexagramSymbol(cuoGua.id)}</div>
            </div>
            <div className="rel-name">{cuoGua.name}卦</div>
            <div className="rel-tag">{cuoGua.upperTrigram}{cuoGua.lowerTrigram} · 全爻翻转</div>
            <p className="rel-desc">完全对立视角的底线思维，若走向极端将遭遇的对立面。</p>
          </Link>
        ) : (
          <div className="rel-quad-card disabled">
            <div className="rel-badge">错卦</div>
            <div className="rel-name">无对立</div>
          </div>
        )}

        {zongGua ? (
          <Link href={`/gua/${zongGua.slug}/`} className="rel-quad-card">
            <div className="rel-head-row">
              <div className="rel-badge highlight">综卦 · 换位反转</div>
              <div className="rel-symbol">{hexagramSymbol(zongGua.id)}</div>
            </div>
            <div className="rel-name">{zongGua.name}卦</div>
            <div className="rel-tag">{zongGua.upperTrigram}{zongGua.lowerTrigram} · 180°颠倒</div>
            <p className="rel-desc">站在对方、对手或全局审视，同一件事的另一体面。</p>
          </Link>
        ) : (
          <div className="rel-quad-card disabled">
            <div className="rel-badge">综卦</div>
            <div className="rel-name">自身对称 (正倒同卦)</div>
            <p className="rel-desc">此卦为绝对对称卦，反视自身依然如故。</p>
          </div>
        )}

        {huGua ? (
          <Link href={`/gua/${huGua.slug}/`} className="rel-quad-card">
            <div className="rel-head-row">
              <div className="rel-badge highlight">互卦 · 核心潜伏</div>
              <div className="rel-symbol">{hexagramSymbol(huGua.id)}</div>
            </div>
            <div className="rel-name">{huGua.name}卦</div>
            <div className="rel-tag">{huGua.upperTrigram}{huGua.lowerTrigram} · 二三四+三四五</div>
            <p className="rel-desc">去掉初爻与上爻，事物内部深层次的发展动机与内在机理。</p>
          </Link>
        ) : (
          <div className="rel-quad-card disabled">
            <div className="rel-badge">互卦</div>
            <div className="rel-name">纯卦</div>
          </div>
        )}
      </div>
    </div>
  );
}
