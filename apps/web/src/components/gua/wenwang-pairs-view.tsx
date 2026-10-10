import Link from "next/link";
import { PAIR_RELATION_META, pairRelationOf } from "@hlw/core";
import { PAIR_NOTES, type HexagramEnriched, type PairItem } from "@/lib/gua-index-data";
import { pairMatchesWenwangFilter, type WenwangFilter } from "@/lib/gua-index-filters";
import { HexagramFigure } from "@/components/hexagram-figure";

const DEFAULT_BITS = [1, 1, 1, 1, 1, 1];

function pairTooltip(
  g1: HexagramEnriched,
  g2: HexagramEnriched,
  relation: "覆" | "变" | null,
  pairIdx: number,
): string {
  const parts: string[] = [];
  if (relation) parts.push(PAIR_RELATION_META[relation].hint);
  const verb = relation === "变" ? "六爻全反为" : "上下倒转为";
  parts.push(`本对：${g1.name}${verb}${g2.name}（${g1.fullName}／${g2.fullName}）`);
  const note = PAIR_NOTES[pairIdx];
  if (note) parts.push(note);
  return parts.join(" ");
}

interface WenwangPairsViewProps {
  pairs: PairItem[];
  dataMap: Record<number, HexagramEnriched>;
  bitsMap: Record<number, number[]>;
  wenwangFilter: WenwangFilter;
  songFocusPairs: number[] | null;
}

export function WenwangPairsView({
  pairs,
  dataMap,
  bitsMap,
  wenwangFilter,
  songFocusPairs,
}: WenwangPairsViewProps) {
  const hasSongFocus = songFocusPairs !== null && songFocusPairs.length > 0;

  return (
    <div
      className={`pairs-grid-container${hasSongFocus ? " has-focus-song" : ""}`}
      id="pairs-grid-container"
    >
      {pairs.map((pair) => {
        const g1 = dataMap[pair.firstId]!;
        const g2 = dataMap[pair.secondId]!;
        const b1 = bitsMap[pair.firstId] || DEFAULT_BITS;
        const b2 = bitsMap[pair.secondId] || DEFAULT_BITS;
        const relation = pairRelationOf(pair.firstId, pair.secondId);
        const relationMeta = relation ? PAIR_RELATION_META[relation] : null;
        const tooltip = pairTooltip(g1, g2, relation, pair.pairIdx);

        const renderGua = (g: HexagramEnriched, bits: number[]) => (
          <Link href={`/gua/${g.slug}/`} className="single-gua-subcard">
            <div className="gua-head-row">
              <div className="gua-name-wrap">
                <span className="gua-name-char">{g.name}</span>
                <span className="gua-fullname">{g.fullName}</span>
              </div>
              <span className="gua-seq-id">#{g.id}</span>
            </div>
            <div className="gua-figure-row">
              <HexagramFigure lines={bits.map((v) => (v === 1 ? 7 : 8))} size="sm" shi={g.shi} />
              <div className="gua-nature-badges">
                <span className="nature-pill">上{g.upper}（{g.upperNature}）</span>
                <span className="nature-pill">下{g.lower}（{g.lowerNature}）</span>
              </div>
            </div>
            <div className="gua-keywords-row">
              {g.keywords.slice(0, 2).map((k) => (
                <span key={k} className="kw-tag">{k}</span>
              ))}
            </div>
            <div className="gua-advanced-panel">
              <div className="adv-badge-line">
                <span className={`wuxing-pill wx-${g.wuxing}`}>{g.palace} · {g.wuxing}</span>
                <span className="adv-shi-pill">世{g.shi}·应{g.ying}</span>
              </div>
              {g.xiaoXi && <div className="adv-xiaoxi-line">候：{g.xiaoXi}</div>}
            </div>
          </Link>
        );

        const visible = pairMatchesWenwangFilter(pair.pairIdx, g1.id, g2.id, wenwangFilter);
        const songFocused = hasSongFocus && songFocusPairs!.includes(pair.pairIdx);

        return (
          <div
            key={pair.pairIdx}
            className={`pair-card-box${songFocused ? " song-focused" : ""}`}
            id={`pair-box-${pair.pairIdx}`}
            data-pair-idx={pair.pairIdx}
            data-g1-id={g1.id}
            data-g2-id={g2.id}
            data-search-text={`${g1.name} ${g1.fullName} ${g1.slug} ${g1.keywords.join(" ")} ${g2.name} ${g2.fullName} ${g2.slug} ${g2.keywords.join(" ")}`}
            hidden={!visible}
          >
            <div className="pair-header">
              <span className="pair-idx-badge">第 {pair.pairIdx} 对偶</span>
              <span
                className={`pair-relation-tag ${relation === "覆" ? "rel-fu" : "rel-bian"}`}
                title={tooltip}
              >
                {relation === "覆" ? "↺" : "⇋"} 两卦关系：{relationMeta ? relationMeta.label : "未知"}
              </span>
            </div>
            <div className="pair-body-columns">
              {renderGua(g1, b1)}
              <div className="pair-divider" />
              {renderGua(g2, b2)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
