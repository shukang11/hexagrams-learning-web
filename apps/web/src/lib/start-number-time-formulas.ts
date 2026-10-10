import { linePosName, trigramNameByNumber, type LinePos, type NumberCastingParams, type TimeCastingParams } from "@hlw/core";

function trigramByRemainder(remainder: number, num: number): string {
  const name = trigramNameByNumber(num);
  return remainder === 0 ? `余 0 → 8 ${name}` : `余 ${remainder} → ${name}`;
}

function movingLineText(total: number, remainder: number, pos: LinePos): string {
  return `${total}÷6 ${remainder === 0 ? "余 0 → 6" : `余 ${remainder}`} = ${linePosName(pos)}动`;
}

export function trigramPairText(upperNum: number, lowerNum: number): string {
  return `上卦 ${trigramNameByNumber(upperNum)} · 下卦 ${trigramNameByNumber(lowerNum)}`;
}

export function numberFormulaText(p: NumberCastingParams): string {
  const upper = `${p.n1}÷8 ${trigramByRemainder(p.upperRemainder, p.upperNum)}（上卦）`;
  const lower = `${p.n2}÷8 ${trigramByRemainder(p.lowerRemainder, p.lowerNum)}（下卦）`;
  return `${upper} · ${lower} · ${p.n1}＋${p.n2} = ${p.sum}，${movingLineText(p.sum, p.movingRemainder, p.movingPos)}`;
}

export function timeFormulaText(p: TimeCastingParams): string {
  const upper = `年支${p.yearZhi}(${p.yearNum})＋月${p.monthNum}＋日${p.dayNum} = ${p.upperSum}，${p.upperSum}÷8 ${trigramByRemainder(p.upperRemainder, p.upperNum)}（上卦）`;
  const lower = `＋${p.timeZhi}时(${p.timeNum}) = ${p.total}，${p.total}÷8 ${trigramByRemainder(p.lowerRemainder, p.lowerNum)}（下卦）`;
  return `${upper} · ${lower} · ${movingLineText(p.total, p.movingRemainder, p.movingPos)}`;
}
