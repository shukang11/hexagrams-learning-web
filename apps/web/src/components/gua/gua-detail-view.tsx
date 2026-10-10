import Link from "next/link";
import type { HexagramDetail, LinePos } from "@hlw/core";
import {
  getTrigramMeta,
  hexagramFullName,
  hexagramSymbol,
  linePosName,
  palaceRankOf,
  wuxingDynamic,
  xiaoXiOf,
} from "@hlw/core";
import { getCuoGua, getZongGua, getHuGua, getHexagramBits } from "@/lib/hexagram-relations";
import {
  buildHexagramLookupMap,
  parseGuaci,
  parseXiang,
  parseYaoList,
} from "@/lib/gua-detail-helper";
import { getHexagramPinyin } from "@/lib/gua-pinyin";
import { buildTeachingPayload } from "@/lib/gua-teaching";
import { GuaDetailTabbedContent } from "./gua-detail-tabbed-content";
import { GuaDetailTeachingProvider } from "./gua-detail-teaching";
import { HeroPanoramic } from "./hero-panoramic";
import { RelationMatrix } from "./relation-matrix";
import { EvolutionSandbox } from "./evolution-sandbox";
import { YaoListSection } from "./yao-list-section";
import { SymbolismSection } from "./symbolism-section";

interface GuaDetailViewProps {
  hexagram: HexagramDetail;
  prevGua?: HexagramDetail | null;
  nextGua?: HexagramDetail | null;
}

export function GuaDetailView({ hexagram, prevGua, nextGua }: GuaDetailViewProps) {
  const bits = getHexagramBits(hexagram.id);
  const parsedXiang = parseXiang(hexagram.xiang);
  const yaoList = parseYaoList(hexagram.yaoci, bits, parsedXiang.xiaoxiang);
  const parsedGuaci = parseGuaci(hexagram.guaci);
  const unicodeChar = hexagramSymbol(hexagram.id);
  const pinyin = getHexagramPinyin(hexagram.id, hexagram.slug);
  const fullName = hexagramFullName(hexagram.name, hexagram.upperTrigram, hexagram.lowerTrigram);
  const cuoGua = getCuoGua(hexagram.id);
  const zongGua = getZongGua(hexagram.id);
  const huGua = getHuGua(hexagram.id);

  const xiaoXi = xiaoXiOf(hexagram.id);
  const palaceRank = palaceRankOf(hexagram.id);
  const wuxing = wuxingDynamic(hexagram.upperTrigram, hexagram.lowerTrigram);
  const upperMeta = getTrigramMeta(hexagram.upperTrigram);
  const lowerMeta = getTrigramMeta(hexagram.lowerTrigram);

  const teaching = buildTeachingPayload(
    {
      id: hexagram.id,
      name: hexagram.name,
      upperTrigram: hexagram.upperTrigram,
      lowerTrigram: hexagram.lowerTrigram,
      tuan: hexagram.tuan,
      keywords: hexagram.keywords,
    },
    {
      cuo: cuoGua ? { name: cuoGua.name, slug: cuoGua.slug } : null,
      zong: zongGua ? { name: zongGua.name, slug: zongGua.slug } : null,
      hu: huGua ? { name: huGua.name, slug: huGua.slug } : null,
      prevName: prevGua?.name ?? "—",
      nextName: nextGua?.name ?? "—",
    },
  );

  const ladderAriaLabel =
    hexagram.name +
    "卦六爻卦象（自上爻至初爻）：" +
    bits
      .slice()
      .reverse()
      .map((b, idx) => linePosName((6 - idx) as LinePos) + (b ? "阳" : "阴"))
      .join("，");

  const parsedSymbolism = (hexagram.symbolism || []).map((item) => {
    const parts = item.split(/[:：]/);
    if (parts.length >= 2) {
      return { category: parts[0].trim(), detail: parts.slice(1).join("：").trim() };
    }
    return { category: "类象", detail: item.trim() };
  });

  const lookupMap = buildHexagramLookupMap();

  return (
    <GuaDetailTeachingProvider teaching={teaching}>
    <div className="sa-container sa-container--prose gua-detail-page">
      <nav className="top-nav-bar">
        <div className="nav-left">
          <Link href="/gua/" className="nav-back-link">← 六十四卦全览</Link>
          <span className="nav-sep">/</span>
          <span className="nav-curr">第 {hexagram.id} 卦 · {hexagram.name}</span>
        </div>
        <div className="nav-pagination">
          {prevGua && <Link href={`/gua/${prevGua.slug}/`} className="nav-pager-btn">← {prevGua.name}</Link>}
          {nextGua && <Link href={`/gua/${nextGua.slug}/`} className="nav-pager-btn">{nextGua.name} →</Link>}
        </div>
      </nav>

      <HeroPanoramic
        hexagram={hexagram}
        note={parsedGuaci.note ? { text: parsedGuaci.text, note: parsedGuaci.note } : null}
        pinyin={pinyin}
        fullName={fullName}
        unicodeChar={unicodeChar}
        bits={bits}
        ladderAriaLabel={ladderAriaLabel}
        xiaoXi={xiaoXi}
        palaceRank={palaceRank}
        wuxing={wuxing}
        upperMeta={upperMeta}
        lowerMeta={lowerMeta}
        teaching={teaching}
        parsedXiang={parsedXiang}
      />

      <GuaDetailTabbedContent
        relations={
          <>
            <RelationMatrix
              hexagram={hexagram}
              unicodeChar={unicodeChar}
              cuoGua={cuoGua}
              zongGua={zongGua}
              huGua={huGua}
            />
            <EvolutionSandbox
              hexagram={hexagram}
              unicodeChar={unicodeChar}
              yaoList={yaoList}
              lookupMap={lookupMap}
            />
            <div className="xugua-chain-box">
              <div className="section-label-group">
                <span className="section-sub-title">序卦因果链</span>
                <h2 className="section-main-title">承前启后的历史演进</h2>
              </div>
              <div className="chain-cards">
                <div className="chain-card prev">
                  <div className="chain-role">承前 · 前因</div>
                  {prevGua ? (
                    <Link href={`/gua/${prevGua.slug}/`} className="chain-link">
                      <span className="chain-name">{prevGua.name}卦</span>
                      <span className="chain-jump">查看因由 →</span>
                    </Link>
                  ) : (
                    <div className="chain-empty">始于乾始</div>
                  )}
                </div>
                <div className="chain-card current">
                  <div className="chain-role">当前阶段</div>
                  <div className="chain-main-info">
                    <span className="chain-curr-name">{hexagram.name}卦</span>
                    <p className="chain-curr-tuan">{hexagram.tuan}</p>
                  </div>
                </div>
                <div className="chain-card next">
                  <div className="chain-role">启后 · 走向</div>
                  {nextGua ? (
                    <Link href={`/gua/${nextGua.slug}/`} className="chain-link">
                      <span className="chain-name">{nextGua.name}卦</span>
                      <span className="chain-jump">预判趋势 →</span>
                    </Link>
                  ) : (
                    <div className="chain-empty">终于未济</div>
                  )}
                </div>
              </div>
            </div>
          </>
        }
        yaoci={<YaoListSection yaoList={yaoList} />}
        symbolism={<SymbolismSection hexagram={hexagram} parsedSymbolism={parsedSymbolism} />}
      />

    </div>
    </GuaDetailTeachingProvider>
  );
}
