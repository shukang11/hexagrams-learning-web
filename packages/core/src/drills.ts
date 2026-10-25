/**
 * 练习（drill）注册表：**题面生成规则 + 答案函数**。
 *
 * 练习没有题库文件——内容真源就在这里（见 docs/topics/learning-path/drills.md §2）：
 * 题面现造、答案现算，所以每造一次题都不一样，背不下来。
 *
 * 两条约定（同 docs/topics/learning-path/drills.md）：
 *
 * 1. **答案必须由 core 现算**，不得在组件或本文件里另写一份规则。
 *    落实方式是依赖注入：造题工厂**必须收下 core 函数**才能工作
 *    （`createYaoDangWeiDrill(core)`），所以「不调 core 就写不出来」是结构性的，不靠自觉。
 * 2. **题面是纯数据**（卦序 + 爻值），不含排版与文案；
 *    固定题面直接给卦序即可复现（与分享编码的 `h` 同源，见 drills.md §3.1）。
 *
 * 文案（「二位是阴位，此爻为阴爻」这类依据句）属教案 L2 素材，住在渲染层，不在本文件。
 */
import type { LinePos, LineValue } from "./types";
import type { LinePairRelation } from "./line-relations";
import type { BranchRecord, SexagenaryPair, StemRecord } from "./ganzhi";
import { idToBaseLines, isLineDangWei, isLineZhong } from "./hexagram";
import { lineRelations } from "./line-relations";
import {
  BRANCH_NAMES,
  STEM_NAMES,
  branchChong,
  branchHai,
  branchHe,
  branchOf,
  branchXing,
  sexagenaryAt,
  stemOf,
} from "./ganzhi";
import {
  liuChongHe,
  liuQin,
  liuShen,
  naJia,
  type LiuChongHeResult,
  type LiuQinName,
  type LiuShenName,
  type NaJiaLine,
} from "./najia";

/** 一道题：题面 + 由 core 现算的答案。 */
export interface DrillItem {
  /** 题面载荷（纯数据，可序列化；与分享编码的 `h` 同源） */
  prompt: {
    hexagramId: number;
    /** 初爻 → 上爻 */
    lines: LineValue[];
  };
  /** 逐爻位的正确答案：该爻是否当位 */
  answer: boolean[];
}

/** 一道题的交卷结果：逐位对错（与 `answer` 同序）。 */
export type DrillVerdict = boolean[];

export interface Drill<TItem, TResponse> {
  /** 题组标识：正文以 `drill="<id>"` 引用，门禁据此对账 */
  id: string;
  /** 题组名（面向作者，不上站） */
  title: string;
  /** 随机造题；注入 `rand` 以便复现 */
  gen(rand?: () => number): TItem;
  check(item: TItem, response: TResponse): DrillVerdict;
}

type YaoDangWeiDrill = Drill<DrillItem, readonly (boolean | null)[]> & {
  /** 按卦造题：固定题面用，同一卦永远同一道题 */
  itemOf(hexagramId: number): DrillItem;
};

type RegisteredDrill = Drill<unknown, unknown> & {
  itemOf?(hexagramId: number | string): unknown;
};

/** 爻位当位题组用到的 core 能力。**故意窄**：这个题组只需要这两件事。 */
export interface YaoDangWeiCore {
  idToBaseLines: (id: number) => LineValue[];
  isLineDangWei: (value: LineValue, pos: LinePos) => boolean;
}

const HEXAGRAM_COUNT = 64;

/**
 * 爻位当位题组（对应教学节 3.5）。
 *
 * 读者看到一卦六爻，逐爻标定「当位 / 不当位」。答案全部由 core 现算，
 * 本工厂不持有任何阴阳与位属的对照表。
 */
export function createYaoDangWeiDrill(core: YaoDangWeiCore): YaoDangWeiDrill {
  const itemOf = (hexagramId: number): DrillItem => {
    if (!Number.isInteger(hexagramId) || hexagramId < 1 || hexagramId > HEXAGRAM_COUNT) {
      throw new Error(`卦序必须在 1..${HEXAGRAM_COUNT}，收到 ${hexagramId}`);
    }
    const lines = core.idToBaseLines(hexagramId);
    return {
      prompt: { hexagramId, lines },
      answer: lines.map((value, index) => core.isLineDangWei(value, (index + 1) as LinePos)),
    };
  };

  /** 逐位判定读者作答；`null` 表示未作答，一律判错 */
  const check = (item: DrillItem, response: readonly (boolean | null)[]): DrillVerdict =>
    item.answer.map((expected, index) => response[index] === expected);

  return {
    id: "yao-dangwei",
    title: "爻位当位",
    itemOf,
    gen: (rand = Math.random) => itemOf(1 + Math.floor(rand() * HEXAGRAM_COUNT)),
    check,
  };
}

/** 生产实例：注入本包的真源函数。 */
export const yaoDangWeiDrill: YaoDangWeiDrill = createYaoDangWeiDrill({
  idToBaseLines,
  isLineDangWei,
});

export interface ZhongZhengPair {
  zhong: boolean;
  zheng: boolean;
}

export interface ZhongZhengItem {
  prompt: {
    hexagramId: number;
    lines: LineValue[];
  };
  answer: ZhongZhengPair[];
}

export interface ZhongZhengCore {
  idToBaseLines: (id: number) => LineValue[];
  isLineZhong: (pos: LinePos) => boolean;
  isLineDangWei: (value: LineValue, pos: LinePos) => boolean;
}

type ZhongZhengDrill = Drill<ZhongZhengItem, readonly (ZhongZhengPair | null)[]> & {
  itemOf(hexagramId: number): ZhongZhengItem;
};

export function createZhongZhengDrill(core: ZhongZhengCore): ZhongZhengDrill {
  const itemOf = (hexagramId: number): ZhongZhengItem => {
    if (!Number.isInteger(hexagramId) || hexagramId < 1 || hexagramId > HEXAGRAM_COUNT) {
      throw new Error(`卦序必须在 1..${HEXAGRAM_COUNT}，收到 ${hexagramId}`);
    }
    const lines = core.idToBaseLines(hexagramId);
    return {
      prompt: { hexagramId, lines },
      answer: lines.map((value, index) => {
        const pos = (index + 1) as LinePos;
        return {
          zhong: core.isLineZhong(pos),
          zheng: core.isLineDangWei(value, pos),
        };
      }),
    };
  };

  const check = (item: ZhongZhengItem, response: readonly (ZhongZhengPair | null)[]): DrillVerdict =>
    item.answer.map(
      (expected, index) =>
        response[index]?.zhong === expected.zhong && response[index]?.zheng === expected.zheng,
    );

  return {
    id: "zhong-zheng",
    title: "中正",
    itemOf,
    gen: (rand = Math.random) => itemOf(1 + Math.floor(rand() * HEXAGRAM_COUNT)),
    check,
  };
}

export const zhongZhengDrill: ZhongZhengDrill = createZhongZhengDrill({
  idToBaseLines,
  isLineZhong,
  isLineDangWei,
});

export interface ChengChengBiYingItem {
  prompt: {
    hexagramId: number;
    lines: LineValue[];
  };
  answer: readonly LinePairRelation[];
}

export interface ChengChengBiYingCore {
  idToBaseLines: (id: number) => LineValue[];
  lineRelations: (lines: readonly LineValue[]) => readonly LinePairRelation[];
}

type ChengChengBiYingDrill = Drill<ChengChengBiYingItem, readonly (LinePairRelation | null)[]> & {
  itemOf(hexagramId: number): ChengChengBiYingItem;
};

export function createChengChengBiYingDrill(core: ChengChengBiYingCore): ChengChengBiYingDrill {
  const itemOf = (hexagramId: number): ChengChengBiYingItem => {
    if (!Number.isInteger(hexagramId) || hexagramId < 1 || hexagramId > HEXAGRAM_COUNT) {
      throw new Error(`卦序必须在 1..${HEXAGRAM_COUNT}，收到 ${hexagramId}`);
    }
    const lines = core.idToBaseLines(hexagramId);
    return {
      prompt: { hexagramId, lines },
      answer: core.lineRelations(lines),
    };
  };

  const check = (
    item: ChengChengBiYingItem,
    response: readonly (LinePairRelation | null)[],
  ): DrillVerdict =>
    item.answer.map((expected, index) => {
      const given = response[index];
      if (given == null) return false;
      return (
        given.lower === expected.lower &&
        given.upper === expected.upper &&
        given.tags.length === expected.tags.length &&
        given.tags.every((tag, tagIndex) => tag === expected.tags[tagIndex])
      );
    });

  return {
    id: "cheng-cheng-bi-ying",
    title: "承乘比应",
    itemOf,
    gen: (rand = Math.random) => itemOf(1 + Math.floor(rand() * HEXAGRAM_COUNT)),
    check,
  };
}

export const chengChengBiYingDrill: ChengChengBiYingDrill = createChengChengBiYingDrill({
  idToBaseLines,
  lineRelations,
});

type YinYangWuXing = Pick<StemRecord, "yinYang" | "wuXing">;
type DirectionSeason = Pick<BranchRecord, "direction" | "season">;

export interface StemYinYangWuXingItem {
  prompt: { name: string };
  answer: YinYangWuXing;
}

export interface BranchYinYangWuXingItem {
  prompt: { name: string };
  answer: YinYangWuXing;
}

export interface BranchDirectionSeasonItem {
  prompt: { name: string };
  answer: DirectionSeason;
}

export interface StemYinYangWuXingCore {
  names: readonly string[];
  stemOf: (name: string) => StemRecord;
}

export interface BranchLookupCore {
  names: readonly string[];
  branchOf: (name: string) => BranchRecord;
}

type StemYinYangWuXingDrill = Drill<StemYinYangWuXingItem, YinYangWuXing | null> & {
  itemOf(name: string): StemYinYangWuXingItem;
};

type BranchYinYangWuXingDrill = Drill<BranchYinYangWuXingItem, YinYangWuXing | null> & {
  itemOf(name: string): BranchYinYangWuXingItem;
};

type BranchDirectionSeasonDrill = Drill<BranchDirectionSeasonItem, DirectionSeason | null> & {
  itemOf(name: string): BranchDirectionSeasonItem;
};

function pickName(names: readonly string[], rand: () => number): string {
  const name = names[Math.floor(rand() * names.length)];
  if (name === undefined) {
    throw new Error("干支题组至少要有一个名字");
  }
  return name;
}

export function createStemYinYangWuXingDrill({
  names,
  stemOf,
}: StemYinYangWuXingCore): StemYinYangWuXingDrill {
  const itemOf = (name: string): StemYinYangWuXingItem => {
    const record = stemOf(name);
    return {
      prompt: { name },
      answer: { yinYang: record.yinYang, wuXing: record.wuXing },
    };
  };

  const check = (item: StemYinYangWuXingItem, response: YinYangWuXing | null): DrillVerdict => {
    if (response === null) return [false];
    return [response.yinYang === item.answer.yinYang && response.wuXing === item.answer.wuXing];
  };

  return {
    id: "stem-yin-yang-wuxing",
    title: "天干阴阳五行",
    itemOf,
    gen: (rand = Math.random) => itemOf(pickName(names, rand)),
    check,
  };
}

export function createBranchYinYangWuXingDrill({
  names,
  branchOf,
}: BranchLookupCore): BranchYinYangWuXingDrill {
  const itemOf = (name: string): BranchYinYangWuXingItem => {
    const record = branchOf(name);
    return {
      prompt: { name },
      answer: { yinYang: record.yinYang, wuXing: record.wuXing },
    };
  };

  const check = (item: BranchYinYangWuXingItem, response: YinYangWuXing | null): DrillVerdict => {
    if (response === null) return [false];
    return [response.yinYang === item.answer.yinYang && response.wuXing === item.answer.wuXing];
  };

  return {
    id: "branch-yin-yang-wuxing",
    title: "地支阴阳五行",
    itemOf,
    gen: (rand = Math.random) => itemOf(pickName(names, rand)),
    check,
  };
}

export function createBranchDirectionSeasonDrill({
  names,
  branchOf,
}: BranchLookupCore): BranchDirectionSeasonDrill {
  const itemOf = (name: string): BranchDirectionSeasonItem => {
    const record = branchOf(name);
    return {
      prompt: { name },
      answer: { direction: record.direction, season: record.season },
    };
  };

  const check = (
    item: BranchDirectionSeasonItem,
    response: DirectionSeason | null,
  ): DrillVerdict => {
    if (response === null) return [false];
    return [response.direction === item.answer.direction && response.season === item.answer.season];
  };

  return {
    id: "branch-direction-season",
    title: "地支方位季节",
    itemOf,
    gen: (rand = Math.random) => itemOf(pickName(names, rand)),
    check,
  };
}

export const stemYinYangWuXingDrill: StemYinYangWuXingDrill = createStemYinYangWuXingDrill({
  names: STEM_NAMES,
  stemOf,
});

export const branchYinYangWuXingDrill: BranchYinYangWuXingDrill = createBranchYinYangWuXingDrill({
  names: BRANCH_NAMES,
  branchOf,
});

export const branchDirectionSeasonDrill: BranchDirectionSeasonDrill =
  createBranchDirectionSeasonDrill({
    names: BRANCH_NAMES,
    branchOf,
  });

export interface SexagenaryItem {
  prompt: { index: number };
  answer: Pick<SexagenaryPair, "stem" | "branch" | "name">;
}

export interface SexagenaryCore {
  sexagenaryAt: (index: number) => SexagenaryPair;
}

type SexagenaryDrill = Drill<SexagenaryItem, SexagenaryItem["answer"] | null> & {
  itemOf(index: number): SexagenaryItem;
};

export function createSexagenaryDrill({ sexagenaryAt }: SexagenaryCore): SexagenaryDrill {
  const itemOf = (index: number): SexagenaryItem => {
    const pair = sexagenaryAt(index);
    return {
      prompt: { index },
      answer: { stem: pair.stem, branch: pair.branch, name: pair.name },
    };
  };

  const check = (item: SexagenaryItem, response: SexagenaryItem["answer"] | null): DrillVerdict => {
    if (response === null) return [false];
    return [
      response.stem === item.answer.stem &&
        response.branch === item.answer.branch &&
        response.name === item.answer.name,
    ];
  };

  return {
    id: "sexagenary",
    title: "六十甲子",
    itemOf,
    gen: (rand = Math.random) => itemOf(Math.floor(rand() * 60)),
    check,
  };
}

export const sexagenaryDrill: SexagenaryDrill = createSexagenaryDrill({ sexagenaryAt });

export type BranchRelationTag = "冲" | "合" | "害" | "刑";

export interface BranchRelationsItem {
  prompt: { pair: string };
  answer: BranchRelationTag[];
}

export interface BranchRelationsCore {
  names: readonly string[];
  chong: (a: string, b: string) => boolean;
  he: (a: string, b: string) => boolean;
  hai: (a: string, b: string) => boolean;
  xing: (a: string, b: string) => boolean;
}

type BranchRelationsDrill = Drill<BranchRelationsItem, readonly BranchRelationTag[] | null> & {
  itemOf(pair: string): BranchRelationsItem;
};

export function createBranchRelationsDrill({
  names,
  chong,
  he,
  hai,
  xing,
}: BranchRelationsCore): BranchRelationsDrill {
  const itemOf = (pair: string): BranchRelationsItem => {
    if (pair.length !== 2) {
      throw new Error(`地支对必须是两个字，收到 ${pair}`);
    }
    const left = pair.charAt(0);
    const right = pair.charAt(1);
    const answer: BranchRelationTag[] = [];
    if (chong(left, right)) answer.push("冲");
    if (he(left, right)) answer.push("合");
    if (hai(left, right)) answer.push("害");
    if (xing(left, right)) answer.push("刑");
    return { prompt: { pair }, answer };
  };

  const check = (
    item: BranchRelationsItem,
    response: readonly BranchRelationTag[] | null,
  ): DrillVerdict => {
    if (response === null) return [false];
    return [
      response.length === item.answer.length &&
        item.answer.every((tag, index) => response[index] === tag),
    ];
  };

  return {
    id: "branch-relations",
    title: "地支冲合害刑",
    itemOf,
    gen: (rand = Math.random) => itemOf(pickName(names, rand) + pickName(names, rand)),
    check,
  };
}

export const branchRelationsDrill: BranchRelationsDrill = createBranchRelationsDrill({
  names: BRANCH_NAMES,
  chong: branchChong,
  he: branchHe,
  hai: branchHai,
  xing: branchXing,
});

export interface LiuShenItem {
  prompt: { name: string };
  answer: readonly LiuShenName[];
}

export interface LiuShenCore {
  names: readonly string[];
  liuShen: (dayStem: string) => readonly LiuShenName[];
}

type LiuShenDrill = Drill<LiuShenItem, readonly (LiuShenName | null)[]> & {
  itemOf(name: string): LiuShenItem;
};

export function createLiuShenDrill({ names, liuShen }: LiuShenCore): LiuShenDrill {
  const itemOf = (name: string): LiuShenItem => ({
    prompt: { name },
    answer: liuShen(name),
  });

  const check = (item: LiuShenItem, response: readonly (LiuShenName | null)[]): DrillVerdict =>
    item.answer.map((expected, index) => response[index] === expected);

  return {
    id: "liu-shen",
    title: "六神",
    itemOf,
    gen: (rand = Math.random) => itemOf(pickName(names, rand)),
    check,
  };
}

export const liuShenDrill: LiuShenDrill = createLiuShenDrill({
  names: STEM_NAMES,
  liuShen,
});

function assertHexagramId(hexagramId: number): void {
  if (!Number.isInteger(hexagramId) || hexagramId < 1 || hexagramId > HEXAGRAM_COUNT) {
    throw new Error(`卦序必须在 1..${HEXAGRAM_COUNT}`);
  }
}

export interface NaJiaItem {
  prompt: { hexagramId: number };
  answer: readonly NaJiaLine[];
}

export interface NaJiaCore {
  naJia: (hexagramId: number) => readonly NaJiaLine[];
}

type NaJiaDrill = Drill<NaJiaItem, readonly (NaJiaLine | null)[]> & {
  itemOf(hexagramId: number): NaJiaItem;
};

export function createNaJiaDrill({ naJia }: NaJiaCore): NaJiaDrill {
  const itemOf = (hexagramId: number): NaJiaItem => {
    assertHexagramId(hexagramId);
    return {
      prompt: { hexagramId },
      answer: naJia(hexagramId),
    };
  };

  const check = (item: NaJiaItem, response: readonly (NaJiaLine | null)[]): DrillVerdict =>
    item.answer.map((expected, index) => {
      const got = response[index];
      return (
        got != null &&
        got.stem === expected.stem &&
        got.branch === expected.branch &&
        got.name === expected.name
      );
    });

  return {
    id: "najia",
    title: "纳甲",
    itemOf,
    gen: (rand = Math.random) => itemOf(1 + Math.floor(rand() * HEXAGRAM_COUNT)),
    check,
  };
}

export const naJiaDrill: NaJiaDrill = createNaJiaDrill({ naJia });

export interface LiuQinItem {
  prompt: { hexagramId: number };
  answer: readonly LiuQinName[];
}

export interface LiuQinCore {
  liuQin: (hexagramId: number, changingLines?: readonly LinePos[]) => readonly LiuQinName[];
}

type LiuQinDrill = Drill<LiuQinItem, readonly (LiuQinName | null)[]> & {
  itemOf(hexagramId: number): LiuQinItem;
};

export function createLiuQinDrill({ liuQin }: LiuQinCore): LiuQinDrill {
  const itemOf = (hexagramId: number): LiuQinItem => {
    assertHexagramId(hexagramId);
    return {
      prompt: { hexagramId },
      answer: liuQin(hexagramId),
    };
  };

  const check = (item: LiuQinItem, response: readonly (LiuQinName | null)[]): DrillVerdict =>
    item.answer.map((expected, index) => response[index] === expected);

  return {
    id: "liu-qin",
    title: "六亲",
    itemOf,
    gen: (rand = Math.random) => itemOf(1 + Math.floor(rand() * HEXAGRAM_COUNT)),
    check,
  };
}

export const liuQinDrill: LiuQinDrill = createLiuQinDrill({ liuQin });

export interface LiuChongHeItem {
  prompt: { hexagramId: number };
  answer: LiuChongHeResult;
}

export interface LiuChongHeCore {
  liuChongHe: (hexagramId: number) => LiuChongHeResult;
}

type LiuChongHeDrill = Drill<LiuChongHeItem, LiuChongHeResult | null> & {
  itemOf(hexagramId: number): LiuChongHeItem;
};

export function createLiuChongHeDrill({ liuChongHe }: LiuChongHeCore): LiuChongHeDrill {
  const itemOf = (hexagramId: number): LiuChongHeItem => {
    assertHexagramId(hexagramId);
    return {
      prompt: { hexagramId },
      answer: liuChongHe(hexagramId),
    };
  };

  const check = (item: LiuChongHeItem, response: LiuChongHeResult | null): DrillVerdict => {
    if (response === null) return [false];
    return [response === item.answer];
  };

  return {
    id: "liu-chong-he",
    title: "六冲六合",
    itemOf,
    gen: (rand = Math.random) => itemOf(1 + Math.floor(rand() * HEXAGRAM_COUNT)),
    check,
  };
}

export const liuChongHeDrill: LiuChongHeDrill = createLiuChongHeDrill({ liuChongHe });

/** 题组注册表：正文 `drill="<id>"` 引用的 id 必须在这里。 */
export const DRILLS: Record<string, RegisteredDrill> = {
  [yaoDangWeiDrill.id]: yaoDangWeiDrill,
  [zhongZhengDrill.id]: zhongZhengDrill,
  [chengChengBiYingDrill.id]: chengChengBiYingDrill,
  [stemYinYangWuXingDrill.id]: stemYinYangWuXingDrill,
  [branchYinYangWuXingDrill.id]: branchYinYangWuXingDrill,
  [branchDirectionSeasonDrill.id]: branchDirectionSeasonDrill,
  [sexagenaryDrill.id]: sexagenaryDrill,
  [branchRelationsDrill.id]: branchRelationsDrill,
  [liuShenDrill.id]: liuShenDrill,
  [naJiaDrill.id]: naJiaDrill,
  [liuQinDrill.id]: liuQinDrill,
  [liuChongHeDrill.id]: liuChongHeDrill,
};

export function getDrill(id: string): RegisteredDrill | undefined {
  return DRILLS[id];
}

export function drillIds(): string[] {
  return Object.keys(DRILLS);
}
