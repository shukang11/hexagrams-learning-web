import Link from "next/link";
import { listPalaces } from "@hlw/core";
import type { HexagramEnriched } from "@/lib/gua-index-data";
import { palaceBlockVisible, type PalaceFilter } from "@/lib/gua-index-filters";
import { HexagramFigure } from "@/components/hexagram-figure";

interface PalaceLadderViewProps {
  dataMap: Record<number, HexagramEnriched>;
  bitsMap: Record<number, number[]>;
  palaceFilter: PalaceFilter;
}

export function PalaceLadderView({ dataMap, bitsMap, palaceFilter }: PalaceLadderViewProps) {
  return (
    <div className="palace-view-container" id="palace-view-container">
      {listPalaces().map((palace) => (
        <section
          key={palace.pureId}
          className="palace-block-section"
          id={`palace-${palace.pureId}`}
          data-palace-code={palace.pureId}
          hidden={!palaceBlockVisible(palace.pureId, palaceFilter)}
        >
          <div className="palace-section-header">
            <div className="palace-title-group">
              <span className={`palace-wuxing-tag wx-${palace.palaceElement}`}>{palace.palaceElement}</span>
              <h3 className="palace-heading">{palace.palaceName}</h3>
              <span className="palace-intro">主卦为纯卦，自初爻起逐爻递变，至游魂四爻、归魂内卦复本</span>
            </div>
          </div>

          <div className="palace-ladder-track">
            {palace.guaIds.map((id, stepIdx) => {
              const g = dataMap[id]!;
              const bits = bitsMap[id] || [1, 1, 1, 1, 1, 1];
              return (
                <Link
                  key={id}
                  href={`/gua/${g.slug}/`}
                  className={`palace-step-card ${g.isChun ? "is-chun" : ""} ${g.isYouHun ? "is-youhun" : ""} ${g.isGuiHun ? "is-guihun" : ""}`}
                  data-search-text={`${g.name} ${g.fullName} ${g.slug} ${g.palace} ${g.keywords.join(" ")}`}
                >
                  <div className="step-badge-row">
                    <span className="rank-tag">{g.rank}</span>
                    <span className="step-num-tag">{stepIdx + 1}</span>
                  </div>
                  <div className="step-figure-center">
                    <HexagramFigure lines={bits.map((v) => (v === 1 ? 7 : 8))} size="sm" shi={g.shi} />
                  </div>
                  <div className="step-text-center">
                    <div className="step-name">{g.name}</div>
                    <div className="step-fullname">{g.fullName}</div>
                  </div>
                  <div className="step-keywords">
                    {g.keywords.slice(0, 2).map((k) => (
                      <span key={k} className="kw-tag">{k}</span>
                    ))}
                  </div>
                  <div className="step-adv-panel">
                    <span className="adv-shi-pill">世{g.shi} · 应{g.ying}</span>
                    {g.xiaoXi && <span className="adv-xiaoxi-badge">消息卦</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
