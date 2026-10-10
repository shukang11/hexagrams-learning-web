import { changedLineValue, linePosName, type LinePos, type LineValue } from "@hlw/core";
import { SaBadge } from "@/components/sa-primitives";
import { MiniYaoLine } from "@/components/start/mini-yao-line";

export interface HexagramPairModel {
  primaryHexagramId: number;
  changedHexagramId: number;
  changingLines: readonly LinePos[];
  lines: readonly LineValue[];
}

export function lineStatusText(value: LineValue): string {
  if (value === 7) return "少阳 7 (静态阳爻)";
  if (value === 8) return "少阴 8 (静态阴爻)";
  if (value === 9) return "老阳 9 (极阳动爻 ○)";
  return "老阴 6 (极阴动爻 ✕)";
}

export function HexagramPairPreviewView({
  pair,
  nameOf,
  empty,
}: {
  pair: HexagramPairModel | null;
  nameOf: (id: number) => string;
  empty?: boolean;
}) {
  if (empty || !pair) {
    return (
      <>
        <div className="preview-hexagram-box">
          <div className="preview-diagram-wrap">
            <div className="diagram-figure" />
            <div className="diagram-name">待起卦</div>
          </div>
          <div className="diagram-arrow" style={{ opacity: 0.35 }}>➔</div>
          <div className="preview-diagram-wrap" style={{ opacity: 0.35 }}>
            <div className="diagram-figure" />
            <div className="diagram-name">待起卦</div>
          </div>
        </div>
        <div className="preview-moving-info" />
      </>
    );
  }

  const hasMoving = pair.changingLines.length > 0;
  const changedOpacity = hasMoving ? 1 : 0.35;

  return (
    <>
      <div className="preview-hexagram-box">
        <div className="preview-diagram-wrap">
          <div className="diagram-figure">
            {[5, 4, 3, 2, 1, 0].map((i) => {
              const value = pair.lines[i]!;
              const moving = pair.changingLines.includes((i + 1) as LinePos);
              return <MiniYaoLine key={i} value={value} moving={moving} />;
            })}
          </div>
          <div className="diagram-name">本卦：{nameOf(pair.primaryHexagramId)}</div>
        </div>
        <div className="diagram-arrow" style={{ opacity: changedOpacity }}>➔</div>
        <div className="preview-diagram-wrap" style={{ opacity: changedOpacity }}>
          <div className="diagram-figure">
            {[5, 4, 3, 2, 1, 0].map((i) => {
              const value = changedLineValue(pair.lines[i]!);
              return <MiniYaoLine key={i} value={value} />;
            })}
          </div>
          <div className="diagram-name">变卦：{nameOf(pair.changedHexagramId)}</div>
        </div>
      </div>
      <div className="preview-moving-info">
        {hasMoving ? (
          <SaBadge variant="moving">
            有 {pair.changingLines.length} 个动爻 ({pair.changingLines.map(linePosName).join("、")})
          </SaBadge>
        ) : (
          <SaBadge variant="secondary">六爻皆静（无动爻，纯看本卦卦辞与彖传）</SaBadge>
        )}
      </div>
    </>
  );
}

export function coinLineTagText(value: LineValue): string {
  if (value === 9) return "老阳 9 (动○)";
  if (value === 6) return "老阴 6 (动✕)";
  if (value === 7) return "少阳 7";
  return "少阴 8";
}

export function coinMathText(value: LineValue): string {
  if (value === 9) return "3+3+3=9";
  if (value === 8) return "2+3+3=8";
  if (value === 7) return "2+2+3=7";
  return "2+2+2=6";
}
