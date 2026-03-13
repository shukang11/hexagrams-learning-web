export type LineValue = 6 | 7 | 8 | 9;
export type LinePos = 1 | 2 | 3 | 4 | 5 | 6;

export interface HexagramSummary {
  id: number;
  slug: string;
  name: string;
  upperTrigram: string;
  lowerTrigram: string;
  keywords: string[];
}

export interface HexagramDetail extends HexagramSummary {
  guaci: string;
  yaoci: string[];
  notes?: string;
}

export interface CastingInput {
  mode: "random" | "manual";
  lines?: LineValue[];
}

export interface CastingResult {
  primaryHexagramId: number;
  changingLines: LinePos[];
  changedHexagramId: number;
  source: "random" | "manual";
  lines: LineValue[];
}

export interface SharePayload {
  h: number;
  m: LinePos[];
  src: "random" | "manual";
}
