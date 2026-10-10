import { idToBits } from "@hlw/core";
import { HexagramView } from "./hexagram-view";

interface HexagramCompareViewProps {
  primaryId: number;
  changedId: number;
  primaryTitle?: string;
  changedTitle?: string;
  note?: string;
}

export function HexagramCompareView({
  primaryId,
  changedId,
  primaryTitle,
  changedTitle,
  note
}: HexagramCompareViewProps) {
  const pId = Number(primaryId);
  const cId = Number(changedId);
  const pBits = idToBits(pId) ?? [1, 1, 1, 1, 1, 1];
  const cBits = idToBits(cId) ?? [0, 0, 0, 0, 0, 0];
  const moving: number[] = [];
  pBits.forEach((b, i) => {
    if (b !== cBits[i]) moving.push(i + 1);
  });

  return (
    <div className="hexagram-compare-wrap">
      <HexagramView id={pId} caption={primaryTitle} moving={moving} />
      <span aria-hidden="true">➔</span>
      <HexagramView id={cId} caption={changedTitle} />
      {note && <p className="compare-note">{note}</p>}
    </div>
  );
}
