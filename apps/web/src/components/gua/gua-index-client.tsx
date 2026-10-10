"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TRIGRAM_NAMES, getTrigramMeta, listPalaces } from "@hlw/core";
import type { GuaIndexModel } from "@/lib/gua-index-model";
import { flatSearchText } from "@/lib/gua-index-model";
import {
  GUA_INDEX_LENS_LABELS,
  GUA_INDEX_LENSES,
  type GuaIndexLens,
} from "@/hooks/gua-index/lens";
import type { SongFocusState } from "@/components/gua/guaxuge-banner";
import { GuaxugeBanner } from "@/components/gua/guaxuge-banner";
import type { MatrixTrigramFilter, PalaceFilter, WenwangFilter } from "@/lib/gua-index-filters";
import { WenwangPairsView } from "@/components/gua/wenwang-pairs-view";
import { PalaceLadderView } from "@/components/gua/palace-ladder-view";
import { MatrixCoordView } from "@/components/gua/matrix-coord-view";
import { HexagramFigure } from "@/components/hexagram-figure";

export function GuaIndexClient(model: GuaIndexModel) {
  const [lens, setLens] = useState<GuaIndexLens>("wenwang");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [wenwangFilter, setWenwangFilter] = useState<WenwangFilter>("all");
  const [palaceFilter, setPalaceFilter] = useState<PalaceFilter>("all");
  const [matrixFilter, setMatrixFilter] = useState<MatrixTrigramFilter>("all");
  const [songFocus, setSongFocus] = useState<SongFocusState>(null);

  const entries = Object.values(model.dataMap);
  const q = searchQuery.trim().toLowerCase();
  const isSearching = q.length > 0;

  const searchHits = useMemo(() => {
    if (!isSearching) return entries.length;
    return entries.filter((g) => flatSearchText(g).includes(q)).length;
  }, [entries, isSearching, q]);

  useEffect(() => {
    document.body.classList.toggle("show-advanced", showAdvanced);
  }, [showAdvanced]);

  useEffect(() => {
    if (!songFocus?.pairs.length) return;
    document.getElementById(`pair-box-${songFocus.pairs[0]}`)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [songFocus]);

  const clearSongFocus = () => setSongFocus(null);

  return (
    <div className="sa-container gua-index-container">
      <header className="page-header-block">
        <div>
          <h1 className="main-heading">六十四卦象数透镜</h1>
          <p className="sub-description">
            从文王对偶、京房八宫与象数经纬三大专属视角，全景解构六十四卦象数演变
          </p>
        </div>

        <div className="control-console-box">
          <div className="search-input-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              id="gua-search-input"
              className="lens-search-input"
              placeholder="搜索卦名、拼音、全称、五行、如“既济”、“鼎”、“#50”..."
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <label className={`advanced-toggle-label${showAdvanced ? " checked" : ""}`} id="advSwitchLabel">
            <input
              type="checkbox"
              id="advanced-toggle-checkbox"
              checked={showAdvanced}
              onChange={(e) => setShowAdvanced(e.target.checked)}
            />
            <span>显示进阶象数 (世应·八纯·游归·辟卦)</span>
          </label>
        </div>
      </header>

      <nav className="lens-tab-row" aria-label="视图模式切换">
        {GUA_INDEX_LENSES.map((lensId) => {
          const meta = GUA_INDEX_LENS_LABELS[lensId];
          const active = lens === lensId;
          return (
            <button
              key={lensId}
              type="button"
              className={`lens-tab-btn${active ? " active" : ""}`}
              data-lens={lensId}
              onClick={() => setLens(lensId)}
            >
              <span className="tab-icon">{meta.icon}</span>
              <span className="tab-title">{meta.title}</span>
              <span className="tab-badge">{meta.badge}</span>
            </button>
          );
        })}
      </nav>

      <p className="figure-legend">
        <span className="legend-swatch" aria-hidden="true" />
        卦画像中<span className="legend-em">强调色爻</span>为<b>世爻</b>
        <span className="legend-detail">（本卦主体，爻位由京房八宫宫次唯一确定）</span>
      </p>

      <div className="lens-sub-controls-bar" hidden={isSearching}>
        <div
          className={`sub-controls-pane${lens === "wenwang" ? " active" : ""}`}
          id="sub-controls-wenwang"
        >
          <div className="chips-flex-group">
            {(
              [
                ["all", "全部 32 对"],
                ["upper", "上经三十卦 (天道自然)"],
                ["lower", "下经三十四卦 (人事社会)"],
                ["xiaoxi", "十二辟卦 (阴阳消长)"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`filter-chip${wenwangFilter === id ? " active" : ""}`}
                data-wenwang-filter={id}
                onClick={() => {
                  setWenwangFilter(id);
                  clearSongFocus();
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`sub-controls-pane${lens === "palace" ? " active" : ""}`}
          id="sub-controls-palace"
        >
          <div className="chips-flex-group">
            <button
              type="button"
              className={`filter-chip${palaceFilter === "all" ? " active" : ""}`}
              data-palace-filter="all"
              onClick={() => setPalaceFilter("all")}
            >
              全部八宫
            </button>
            {listPalaces().map((p) => (
              <button
                key={p.pureId}
                type="button"
                className={`filter-chip${palaceFilter === p.pureId ? " active" : ""}`}
                data-palace-filter={p.pureId}
                onClick={() => setPalaceFilter(p.pureId)}
              >
                {p.palaceName} ({p.palaceElement})
              </button>
            ))}
          </div>
        </div>

        <div
          className={`sub-controls-pane${lens === "matrix" ? " active" : ""}`}
          id="sub-controls-matrix"
        >
          <div className="chips-flex-group">
            <span className="sub-ctrl-label">经卦高亮轴：</span>
            <button
              type="button"
              className={`filter-chip${matrixFilter === "all" ? " active" : ""}`}
              data-matrix-filter="all"
              onClick={() => setMatrixFilter("all")}
            >
              全坐标
            </button>
            {TRIGRAM_NAMES.map((tri) => (
              <button
                key={tri}
                type="button"
                className={`filter-chip${matrixFilter === tri ? " active" : ""}`}
                data-matrix-filter={tri}
                onClick={() => setMatrixFilter(tri)}
              >
                {tri} ({getTrigramMeta(tri)?.nature})
              </button>
            ))}
          </div>
        </div>
      </div>

      <main>
        <section
          className="flat-search-grid"
          id="view-search-results"
          style={{ display: isSearching ? "grid" : "none" }}
        >
          {entries.map((g) => {
            const matched = !isSearching || flatSearchText(g).includes(q);
            return (
              <Link
                key={g.id}
                href={`/gua/${g.slug}/`}
                className="flat-search-card"
                data-search-text={flatSearchText(g)}
                style={{ display: matched ? "" : "none" }}
              >
                <div className="flat-card-figure">
                  <HexagramFigure
                    lines={(model.bitsMap[g.id] || []).map((v) => (v === 1 ? 7 : 8))}
                    size="sm"
                    shi={g.shi}
                  />
                </div>
                <div className="flat-card-info">
                  <div className="flat-card-meta">
                    <span className="flat-card-no">#{String(g.id).padStart(2, "0")}</span>
                    <span className="flat-card-palace">{g.palace} · {g.wuxing}</span>
                    {g.xiaoXi && <span className="flat-card-badge xiaoxi">{g.xiaoXi}</span>}
                    {g.isChun && <span className="flat-card-badge chun">八纯</span>}
                    {g.isYouHun && <span className="flat-card-badge youhun">游魂</span>}
                    {g.isGuiHun && <span className="flat-card-badge guihun">归魂</span>}
                  </div>
                  <div className="flat-card-title">
                    {g.fullName} <span className="flat-card-name">({g.name})</span>
                  </div>
                  <div className="flat-card-nature">
                    上{g.upper}（{g.upperNature}）下{g.lower}（{g.lowerNature}） · 世{g.shi}应{g.ying}
                  </div>
                  {g.keywords.length > 0 && <div className="flat-card-keys">{g.keywords.join(" · ")}</div>}
                </div>
              </Link>
            );
          })}
          <div className="search-empty-state" id="search-empty-state" hidden={!isSearching || searchHits > 0}>
            <div className="search-empty-icon">🔍</div>
            <div className="search-empty-title">
              未找到与 “<strong id="search-empty-query">{searchQuery.trim()}</strong>” 相关的卦象
            </div>
            <div className="search-empty-hint">
              支持输入卦名（如 泰）、全称（地天泰）、拼音 slug（tai）、卦序（#11 或 11）、五行、宫位或关键词检索
            </div>
          </div>
        </section>

        <section
          className={`lens-view-section${!isSearching && lens === "wenwang" ? " active" : ""}`}
          id="view-wenwang"
          hidden={isSearching || lens !== "wenwang"}
        >
          <GuaxugeBanner songFocus={songFocus} onSongFocusChange={setSongFocus} />
          <WenwangPairsView
            pairs={model.pairs}
            dataMap={model.dataMap}
            bitsMap={model.bitsMap}
            wenwangFilter={wenwangFilter}
            songFocusPairs={songFocus?.pairs ?? null}
          />
        </section>

        <section
          className={`lens-view-section${!isSearching && lens === "palace" ? " active" : ""}`}
          id="view-palace"
          hidden={isSearching || lens !== "palace"}
        >
          <PalaceLadderView dataMap={model.dataMap} bitsMap={model.bitsMap} palaceFilter={palaceFilter} />
        </section>

        <section
          className={`lens-view-section${!isSearching && lens === "matrix" ? " active" : ""}`}
          id="view-matrix"
          hidden={isSearching || lens !== "matrix"}
        >
          <MatrixCoordView matrix={model.matrix} bitsMap={model.bitsMap} matrixFilter={matrixFilter} />
        </section>
      </main>
    </div>
  );
}
