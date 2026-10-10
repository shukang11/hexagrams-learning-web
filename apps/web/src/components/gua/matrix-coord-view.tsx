import Link from "next/link";
import { TRIGRAM_NAMES, getTrigramMeta } from "@hlw/core";
import type { HexagramEnriched } from "@/lib/gua-index-data";
import { matrixAxisFocused, type MatrixTrigramFilter } from "@/lib/gua-index-filters";
import { HexagramFigure } from "@/components/hexagram-figure";

interface MatrixCoordViewProps {
  matrix: (HexagramEnriched | null)[][];
  bitsMap: Record<number, number[]>;
  matrixFilter: MatrixTrigramFilter;
}

export function MatrixCoordView({ matrix, bitsMap, matrixFilter }: MatrixCoordViewProps) {
  return (
    <>
      <div className="matrix-table-wrap" id="matrix-coord-container">
        <table className="gua-matrix-table">
          <thead>
            <tr>
              <th className="matrix-corner-th">
                <div className="corner-label-wrap">
                  <span className="corner-lower">贞 (内卦) ➔</span>
                  <span className="corner-upper">悔 (外卦) ⬇</span>
                </div>
              </th>
              {TRIGRAM_NAMES.map((tri) => (
                <th key={tri} className="col-header-th" data-col-trigram={tri}>
                  <div className="header-cell-inner">
                    <span className="tri-symbol">{tri}</span>
                    <span className="tri-nature">{getTrigramMeta(tri)?.nature}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TRIGRAM_NAMES.map((upperTri, rIdx) => (
              <tr key={upperTri} data-row-trigram={upperTri}>
                <th className="row-header-th" data-row-trigram={upperTri}>
                  <div className="header-cell-inner">
                    <span className="tri-symbol">{upperTri}</span>
                    <span className="tri-nature">{getTrigramMeta(upperTri)?.nature}</span>
                  </div>
                </th>
                {TRIGRAM_NAMES.map((lowerTri, cIdx) => {
                  const cell = matrix[rIdx][cIdx];
                  if (!cell) {
                    return <td key={lowerTri} className="matrix-cell empty-cell">-</td>;
                  }
                  const bits = bitsMap[cell.id] || [1, 1, 1, 1, 1, 1];
                  const axisFocused = matrixAxisFocused(upperTri, lowerTri, matrixFilter);
                  return (
                    <td
                      key={lowerTri}
                      className={`matrix-cell${axisFocused ? " focused-axis" : ""}`}
                      data-upper={upperTri}
                      data-lower={lowerTri}
                      data-search-text={`${cell.name} ${cell.fullName} ${cell.slug} ${cell.keywords.join(" ")}`}
                    >
                      <Link href={`/gua/${cell.slug}/`} className="cell-link-card">
                        <div className="cell-top-bar">
                          <span className="cell-id">#{String(cell.id).padStart(2, "0")}</span>
                          <span className="cell-name">{cell.name}</span>
                        </div>
                        <div className="cell-fig-wrap">
                          <HexagramFigure lines={bits.map((v) => (v === 1 ? 7 : 8))} size="sm" shi={cell.shi} />
                        </div>
                        <div className="cell-fullname">{cell.fullName}</div>
                        <div className="cell-adv-info">
                          <span className="cell-adv-shi">世{cell.shi}</span>
                          <span className="cell-adv-palace">{cell.palace[0]}</span>
                        </div>
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="matrix-mobile-list" id="matrix-mobile-list">
        {TRIGRAM_NAMES.map((upperTri, rIdx) => (
          <section key={upperTri} className="mm-group" data-mm-upper={upperTri}>
            <h3 className="mm-group-head">
              <span className="mm-group-tri">{upperTri}</span>
              <span className="mm-group-nature">{getTrigramMeta(upperTri)?.nature}</span>
              <span className="mm-group-role">为外卦（悔）</span>
            </h3>
            <ul className="mm-items">
              {TRIGRAM_NAMES.map((lowerTri, cIdx) => {
                const cell = matrix[rIdx][cIdx];
                if (!cell) return null;
                const bits = bitsMap[cell.id] || [1, 1, 1, 1, 1, 1];
                const axisFocused = matrixAxisFocused(upperTri, lowerTri, matrixFilter);
                return (
                  <li
                    key={lowerTri}
                    className={`mm-item${axisFocused ? " focused-axis" : ""}`}
                    data-upper={upperTri}
                    data-lower={lowerTri}
                  >
                    <Link href={`/gua/${cell.slug}/`} className="mm-link">
                      <span className="mm-fig">
                        <HexagramFigure lines={bits.map((v) => (v === 1 ? 7 : 8))} size="sm" shi={cell.shi} />
                      </span>
                      <span className="mm-info">
                        <span className="mm-title">
                          <span className="mm-no">#{cell.id}</span>
                          {cell.fullName}
                          <span className="mm-name">({cell.name})</span>
                        </span>
                        <span className="mm-meta">
                          内卦{lowerTri}（{getTrigramMeta(lowerTri)?.nature}）· 世{cell.shi}应{cell.ying} · {cell.palace}
                        </span>
                      </span>
                      <span className="mm-arrow" aria-hidden="true">›</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
