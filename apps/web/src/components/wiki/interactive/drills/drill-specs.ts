/**
 * 题组 → 交互壳的接线表。
 *
 * **为什么需要这一层**：核心注册表（`packages/core/src/drills.ts`）只回答「题面怎么造、
 * 答案怎么算」，不回答「这道题长什么样」。渲染壳由本文件决定：一个题组要么落到某个壳，
 * 要么显式登记为「二期开放」。
 *
 * 登记是**对账式**的，不是白名单：`wiki-interactive-contract.test.ts` 断言
 * `drillIds()` 里每一个 id 都在 `DRILL_VIEW_STATUS` 里出现，既不能漏接、也不能留死条目。
 * 于是新增题组时不可能「静默不上站」——要么接线，要么写清为什么留到二期。
 */
import {
  getDrill,
  LIU_SHEN_NAMES,
  type BranchDirectionSeasonItem,
  type BranchRelationsItem,
  type BranchYinYangWuXingItem,
  type ChengChengBiYingItem,
  type DrillItem,
  type DrillVerdict,
  type LiuChongHeItem,
  type LiuQinItem,
  type LiuShenItem,
  type NaJiaItem,
  type SexagenaryItem,
  type StemYinYangWuXingItem,
  type ZhongZhengItem,
  type ZhongZhengPair,
} from "@hlw/core";
import { hexagramLabel } from "./labels";

/** 爻位当位（逐爻标定）壳用到的题组形状。 */
interface LineMarkDrill {
  id: string;
  title: string;
  itemOf(hexagramId: number): DrillItem;
  gen(rand?: () => number): DrillItem;
  check(item: DrillItem, response: readonly (boolean | null)[]): DrillVerdict;
}

/** 中正（逐爻两态标注）壳用到的题组形状。 */
interface LinePairDrill {
  id: string;
  title: string;
  itemOf(hexagramId: number): ZhongZhengItem;
  gen(rand?: () => number): ZhongZhengItem;
  check(item: ZhongZhengItem, response: readonly (ZhongZhengPair | null)[]): DrillVerdict;
}

/** 逐爻作答壳用到的题组形状：题面一卦或一日干，答案逐爻给。 */
interface LineChoiceDrill<TItem> {
  id: string;
  title: string;
  itemOf(key: string | number): TItem;
  gen(rand?: () => number): TItem;
  check(item: TItem, response: unknown): boolean[];
}

/** 十五对爻位关系题组用到的形状。 */
interface RelationBoardDrill {
  id: string;
  title: string;
  itemOf(hexagramId: number): ChengChengBiYingItem;
  gen(rand?: () => number): ChengChengBiYingItem;
  check(item: ChengChengBiYingItem, response: unknown): boolean[];
}

/** 任一枚举题的题组形状（题面/答案各自具体，壳只关心 check 与造题）。 */
export interface ChoiceDrillShape<TItem> {
  id: string;
  title: string;
  gen(rand?: () => number): TItem;
  itemOf(key: string | number): TItem;
  check(item: TItem, response: unknown): boolean[];
}

/** 枚举型题目里的一个作答组（如「阴阳」「五行」）。 */
export interface ChoiceGroup {
  key: string;
  label: string;
  options: readonly string[];
  /** 多选：可同时成立（如地支的冲与合）。默认单选。 */
  multi?: boolean;
  /** 单选组里表示「都不沾」的选项：选中它会清空同组其余选择。 */
  noneOption?: string;
}

export type ChoiceSelection = Record<string, string[]>;

export interface ChoiceViewSpec<TItem> {
  shell: "choice";
  drill: ChoiceDrillShape<TItem>;
  /** 首题用的固定题面键（构建期可预渲染，不依赖随机数） */
  initialKey: string | number;
  prompt(item: TItem): string;
  groups: readonly ChoiceGroup[];
  /** 正确答案，用于判卷后标记选项与给出依据 */
  answer(item: TItem): Record<string, string[]>;
  /** 读者选择 → 交给 core `check` 的 response 形状 */
  responseOf(item: TItem, selection: ChoiceSelection): unknown;
  explain(item: TItem): string[];
}

/**
 * 逐爻作答（六亲 / 六神 / 纳甲）：六行，每行若干下拉框。
 *
 * 为什么用下拉而不是一排按钮：六神 6 选、纳甲是 10 干 × 12 支，平铺成按钮时
 * 一行要挤十几二十个，读者分不清「哪一行是哪一爻」。下拉把每行的选项收在行内，
 * 六行高度守恒（DESIGN.md §8.2 明确允许「6 个爻位下拉框」这种形态）。
 */
export interface LineChoiceViewSpec<TItem> {
  shell: "line-choice";
  drill: LineChoiceDrill<TItem>;
  initialKey: string | number;
  prompt(item: TItem): string;
  /** 题面摘要（写进学习日志的 `item`） */
  itemLabel(item: TItem): string;
  /** 每一爻要答的组；多数题组只有一组，纳甲是「天干 + 地支」两组 */
  groups: readonly ChoiceGroup[];
  /** 初爻 → 上爻的正确答案，按 group key 取值 */
  answer(item: TItem): Record<string, string>[];
  /** 读者逐爻选择（初→上）→ 交给 core `check` 的 response */
  responseOf(item: TItem, rows: Record<string, string>[]): unknown;
  /** 判卷后的依据句（规则层，逐爻答案由壳自己列出） */
  explain(item: TItem): string[];
}

/** 承乘比应：十五对，每对多选标签（可一对都不带）。 */
export interface RelationBoardViewSpec {
  shell: "relation-board";
  drill: RelationBoardDrill;
  initialHexagramId: number;
  prompt(item: ChengChengBiYingItem): string;
  itemLabel(item: ChengChengBiYingItem): string;
  /** 标签选项，**按 core 的书写顺序**给出：比、承、乘、应、敌应 */
  tagOptions: readonly string[];
  /** 「一个都不带」的选项：选中它会清空同对已选标签 */
  noneOption: string;
  explain(item: ChengChengBiYingItem): string[];
}

export interface LineMarkViewSpec {
  shell: "line-mark";
  drill: LineMarkDrill;
  initialHexagramId: number;
}

export interface LinePairViewSpec {
  shell: "line-pair";
  drill: LinePairDrill;
  initialHexagramId: number;
}

export type DrillViewSpec<TItem = unknown> =
  | LineMarkViewSpec
  | LinePairViewSpec
  | LineChoiceViewSpec<TItem>
  | RelationBoardViewSpec
  | ChoiceViewSpec<TItem>;

/** 接线状态：五个已接的壳；`pending` 只为将来新增题组保留（当前无条目）。 */
export type DrillViewStatus =
  | "line-mark"
  | "line-pair"
  | "line-choice"
  | "relation-board"
  | "choice"
  | "pending";

const LINE_MARK_ID = "yao-dangwei";
const LINE_PAIR_ID = "zhong-zheng";

/** 首题卦序：泰（六爻当位与否混杂），构建期可预渲染。 */
const INITIAL_HEXAGRAM_ID = 11;

const LIU_QIN_OPTIONS = ["父母", "子孙", "官鬼", "妻财", "兄弟"] as const;
/** 承乘比应的书写顺序由 core 的 `lineRelations` 决定，壳只按这个顺序收标签。 */
const LINE_RELATION_OPTIONS = ["比", "承", "乘", "应", "敌应"] as const;
const NO_RELATION = "无";

const YIN_YANG_OPTIONS = ["阳", "阴"] as const;
const WU_XING_OPTIONS = ["木", "火", "土", "金", "水"] as const;
const DIRECTION_OPTIONS = ["东", "南", "西", "北", "东北", "东南", "西南", "西北"] as const;
const SEASON_OPTIONS = ["春", "夏", "秋", "冬"] as const;
const STEM_OPTIONS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
const BRANCH_OPTIONS = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

/**
 * 单选组的统一形状：一个组一个值。
 *
 * 选择在 UI 里统一存成 `string[]`（多选组需要），单选组取第一项。
 */
function single(selection: ChoiceSelection, key: string): string | undefined {
  return selection[key]?.[0];
}

function yinYangWuXingSpec<TItem extends StemYinYangWuXingItem | BranchYinYangWuXingItem>(
  drill: ChoiceDrillShape<TItem>,
  initialKey: string,
  kindLabel: string,
): ChoiceViewSpec<TItem> {
  return {
    shell: "choice",
    drill,
    initialKey,
    prompt: (item) => `${item.prompt.name} 的阴阳与五行是什么？`,
    groups: [
      { key: "yinYang", label: "阴阳", options: YIN_YANG_OPTIONS },
      { key: "wuXing", label: "五行", options: WU_XING_OPTIONS },
    ],
    answer: (item) => ({ yinYang: [item.answer.yinYang], wuXing: [item.answer.wuXing] }),
    responseOf: (_item, selection) => {
      const yinYang = single(selection, "yinYang");
      const wuXing = single(selection, "wuXing");
      if (!yinYang || !wuXing) return null;
      return { yinYang, wuXing };
    },
    explain: (item) => [
      `${item.prompt.name}：${kindLabel}属${item.answer.yinYang}，五行属${item.answer.wuXing}。`,
    ],
  };
}

export const CURRICULUM_DRILL_STATUS: Record<string, DrillViewStatus> = {
  [LINE_MARK_ID]: "line-mark",
  [LINE_PAIR_ID]: "line-pair",
  "stem-yin-yang-wuxing": "choice",
  "branch-yin-yang-wuxing": "choice",
  "branch-direction-season": "choice",
  sexagenary: "choice",
  "branch-relations": "choice",
  "liu-chong-he": "choice",
  "cheng-cheng-bi-ying": "relation-board",
  "liu-shen": "line-choice",
  "liu-qin": "line-choice",
  najia: "line-choice",
};

/**
 * 留待二期的理由：页面上要说人话，代码里也要能对账。
 *
 * 当前 12 个题组全部已接线，故为空表；将来新增题组若先登记为 `pending`，
 * 必须在这里补一行理由（`wiki-interactive-contract.test.ts` 会对账）。
 */
export const PENDING_DRILL_REASONS: Record<string, string> = {};

/** 取某题组的交互壳；未接线的返回 null（页面会给出「二期开放」说明）。 */
export function specForDrill(id: string): DrillViewSpec | null {
  const registered = getDrill(id);
  if (!registered) return null;
  const status = CURRICULUM_DRILL_STATUS[id];
  if (!status || status === "pending") return null;

  if (status === "line-mark") {
    const drill = registered as unknown as LineMarkDrill;
    return { shell: "line-mark", drill, initialHexagramId: INITIAL_HEXAGRAM_ID };
  }

  if (status === "line-pair") {
    const drill = registered as unknown as LinePairDrill;
    return { shell: "line-pair", drill, initialHexagramId: INITIAL_HEXAGRAM_ID };
  }

  if (id === "cheng-cheng-bi-ying") {
    const spec: RelationBoardViewSpec = {
      shell: "relation-board",
      drill: registered as unknown as RelationBoardDrill,
      initialHexagramId: INITIAL_HEXAGRAM_ID,
      prompt: (item) => `${hexagramLabel(item.prompt.hexagramId)}：给十五对逐对标出成立的标签。`,
      itemLabel: (item) => hexagramLabel(item.prompt.hexagramId),
      tagOptions: LINE_RELATION_OPTIONS,
      noneOption: NO_RELATION,
      explain: () => [
        "相邻两爻为比；下阴上阳再加承，下阳上阴再加乘。",
        "初四、二五、三上三对：阴阳相反为应，阴阳相同为敌应。其余各对一个标签都不带。",
      ],
    };
    return spec;
  }

  if (id === "liu-shen") {
    const spec: LineChoiceViewSpec<LiuShenItem> = {
      shell: "line-choice",
      drill: registered as unknown as LineChoiceDrill<LiuShenItem>,
      initialKey: "甲",
      prompt: (item) => `${item.prompt.name} 日起卦，六爻的六神各是什么？`,
      itemLabel: (item) => `${item.prompt.name} 日`,
      groups: [{ key: "shen", label: "六神", options: LIU_SHEN_NAMES }],
      answer: (item) => item.answer.map((shen) => ({ shen })),
      responseOf: (_item, rows) => rows.map((row) => row.shen ?? null),
      explain: (item) => [
        `${item.prompt.name} 日由${item.answer[0]}起头，按青龙、朱雀、勾陈、螻蛇、白虎、玄武的顺序排满六爻，排到底接回青龙。`,
      ],
    };
    return spec;
  }

  if (id === "liu-qin") {
    const spec: LineChoiceViewSpec<LiuQinItem> = {
      shell: "line-choice",
      drill: registered as unknown as LineChoiceDrill<LiuQinItem>,
      initialKey: INITIAL_HEXAGRAM_ID,
      prompt: (item) => `${hexagramLabel(item.prompt.hexagramId)}：六爻的六亲各是什么？`,
      itemLabel: (item) => hexagramLabel(item.prompt.hexagramId),
      groups: [{ key: "qin", label: "六亲", options: LIU_QIN_OPTIONS }],
      answer: (item) => item.answer.map((qin) => ({ qin })),
      responseOf: (_item, rows) => rows.map((row) => row.qin ?? null),
      explain: () => [
        "六亲拿本卦那一宫的五行，与这一爻地支的五行相比；本卦哪一爻都没动时，六亲只看本卦。",
      ],
    };
    return spec;
  }

  if (id === "najia") {
    const spec: LineChoiceViewSpec<NaJiaItem> = {
      shell: "line-choice",
      drill: registered as unknown as LineChoiceDrill<NaJiaItem>,
      initialKey: INITIAL_HEXAGRAM_ID,
      prompt: (item) => `${hexagramLabel(item.prompt.hexagramId)}：六爻各装什么干支？`,
      itemLabel: (item) => hexagramLabel(item.prompt.hexagramId),
      groups: [
        { key: "stem", label: "天干", options: STEM_OPTIONS },
        { key: "branch", label: "地支", options: BRANCH_OPTIONS },
      ],
      answer: (item) => item.answer.map((line) => ({ stem: line.stem, branch: line.branch })),
      responseOf: (_item, rows) =>
        rows.map((row) =>
          row.stem && row.branch
            ? { stem: row.stem, branch: row.branch, name: `${row.stem}${row.branch}` }
            : null,
        ),
      explain: (item) => [
        "下三爻用内卦的干，上三爻用外卦的干；乾做外卦换壬，坤做外卦换癸。",
        `六爻是 ${item.answer.map((line) => line.name).join("、")}。`,
      ],
    };
    return spec;
  }

  // 枚举型：题面与答案形状不同，逐个给出「怎么问、怎么收、怎么讲依据」。
  // 每个分支都显式标注 `ChoiceViewSpec<TItem>`，让闭包参数拿到具体题面类型——
  // 若依赖函数返回值的上下文推断，这里会退化成 `unknown`。
  if (id === "stem-yin-yang-wuxing") {
    return yinYangWuXingSpec(
      registered as unknown as ChoiceDrillShape<StemYinYangWuXingItem>,
      "甲",
      "阳干",
    );
  }

  if (id === "branch-yin-yang-wuxing") {
    return yinYangWuXingSpec(
      registered as unknown as ChoiceDrillShape<BranchYinYangWuXingItem>,
      "子",
      "阳支",
    );
  }

  if (id === "branch-direction-season") {
    const spec: ChoiceViewSpec<BranchDirectionSeasonItem> = {
      shell: "choice",
      drill: registered as unknown as ChoiceDrillShape<BranchDirectionSeasonItem>,
      initialKey: "子",
      prompt: (item) => `${item.prompt.name} 的方位与季节是什么？`,
      groups: [
        { key: "direction", label: "方位", options: DIRECTION_OPTIONS },
        { key: "season", label: "季节", options: SEASON_OPTIONS },
      ],
      answer: (item) => ({
        direction: [item.answer.direction],
        season: [item.answer.season],
      }),
      responseOf: (_item, selection) => {
        const direction = single(selection, "direction");
        const season = single(selection, "season");
        if (!direction || !season) return null;
        return { direction, season };
      },
      explain: (item) => [
        `${item.prompt.name}：方位属${item.answer.direction}，季节属${item.answer.season}。`,
      ],
    };
    return spec;
  }

  if (id === "sexagenary") {
    const spec: ChoiceViewSpec<SexagenaryItem> = {
      shell: "choice",
      drill: registered as unknown as ChoiceDrillShape<SexagenaryItem>,
      initialKey: 12,
      prompt: (item) => `六十甲子里，自甲子数起第 ${item.prompt.index + 1} 位是什么？`,
      groups: [
        { key: "stem", label: "天干", options: STEM_OPTIONS },
        { key: "branch", label: "地支", options: BRANCH_OPTIONS },
      ],
      answer: (item) => ({ stem: [item.answer.stem], branch: [item.answer.branch] }),
      responseOf: (_item, selection) => {
        const stem = single(selection, "stem");
        const branch = single(selection, "branch");
        if (!stem || !branch) return null;
        return { stem, branch, name: `${stem}${branch}` };
      },
      explain: (item) => [
        `第 ${item.prompt.index + 1} 位是 ${item.answer.name}（天干${item.answer.stem}，地支${item.answer.branch}）。`,
      ],
    };
    return spec;
  }

  if (id === "branch-relations") {
    const canonical = ["冲", "合", "害", "刑"] as const;
    const spec: ChoiceViewSpec<BranchRelationsItem> = {
      shell: "choice",
      drill: registered as unknown as ChoiceDrillShape<BranchRelationsItem>,
      initialKey: "子午",
      prompt: (item) =>
        `${item.prompt.pair.charAt(0)} 与 ${item.prompt.pair.charAt(1)} 之间是什么关系？`,
      groups: [
        {
          key: "tags",
          label: "关系（可多选）",
          options: [...canonical, "都无关"] as const,
          multi: true,
          noneOption: "都无关",
        },
      ],
      answer: (item) => ({ tags: [...item.answer] }),
      responseOf: (_item, selection) => {
        const picked = selection.tags ?? [];
        return canonical.filter((tag) => picked.includes(tag));
      },
      explain: (item) => [
        item.answer.length > 0
          ? `${item.prompt.pair}：${item.answer.join("、")}。`
          : `${item.prompt.pair}：彼此不构成冲、合、害、刑。`,
      ],
    };
    return spec;
  }

  if (id === "liu-chong-he") {
    const spec: ChoiceViewSpec<LiuChongHeItem> = {
      shell: "choice",
      drill: registered as unknown as ChoiceDrillShape<LiuChongHeItem>,
      initialKey: INITIAL_HEXAGRAM_ID,
      prompt: (item) =>
        `${hexagramLabel(item.prompt.hexagramId)}：六冲卦、六合卦，还是都不是？`,
      groups: [{ key: "kind", label: "卦象", options: ["六冲", "六合", "都不是"] as const }],
      answer: (item) => ({ kind: [item.answer] }),
      responseOf: (_item, selection) => single(selection, "kind") ?? null,
      explain: (item) => {
        if (item.answer === "六冲") return ["初四、二五、三上三对地支全相冲，是六冲卦。"];
        if (item.answer === "六合") return ["初四、二五、三上三对地支全相合，是六合卦。"];
        return ["三对地支既不全冲也不全合，所以既非六冲也非六合。"];
      },
    };
    return spec;
  }

  return null;
}
