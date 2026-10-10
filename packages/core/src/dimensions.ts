/**
 * 单卦象数教学维度 —— 纯算法推导真源。
 *
 * 契约：docs/topics/knowledge-model/hexagram-dimensions.md
 *
 * 本模块只产出「事实 + 短标签」，不产出面向用户的教学长文案（文案属消费方职责，
 * 见 `@hlw/web-shared` 的 `gua-teaching.ts`）。所有推导均为纯函数，无外部依赖。
 */
import { TRIGRAM_BY_BITS, bitsToId, idToBits } from "./hexagram";

// ============================================================================
// 八卦基础属性
// ============================================================================

export interface TrigramMeta {
  name: string;
  /** 卦象符号（☰ ☱ ☲ ☳ ☴ ☵ ☶ ☷） */
  symbol: string;
  /** 自然象（天/泽/火/雷/风/水/山/地） */
  nature: string;
  /** 五行 */
  element: string;
  /** 卦德单字（教学主轴用字：健/悦/明/动/顺/险/止/顺） */
  virtue: string;
  /** 《说卦传》正字（健/说/丽/动/入/陷/止/顺），引文依据 */
  canonicalVirtue: string;
  /** 性情词组 */
  quality: string;
  /** 属性胶囊副标题短句 */
  hint: string;
  /** 象意要点（短） */
  entryShort: string;
  /** 象意要点（长，用于推导讲解） */
  entry: string;
  /** 《周易·说卦传》引文（原文，非杜撰） */
  cite: string;
}

/**
 * 八卦属性表。
 * - 五行配属：乾兑金、震巽木、坎水、离火、艮坤土
 * - 卦德单字取《说卦传》「乾，健也；坤，顺也；震，动也；巽，入也；坎，陷也；
 *   离，丽也；艮，止也；兑，说也」；教学主轴另取通行讲解用字（巽作顺、离作明、
 *   坎作险、兑作悦），正字保存在 `canonicalVirtue`，引文保留原文。
 * - cite 为《说卦传》原文摘句（乾/坤/震/巽/坎/离/艮/兑 章）。
 */
export const TRIGRAM_META: Record<string, TrigramMeta> = {
  乾: {
    name: "乾",
    symbol: "☰",
    nature: "天",
    element: "金",
    virtue: "健",
    canonicalVirtue: "健",
    quality: "刚健开创",
    hint: "天行刚健 · 健也",
    entryShort: "刚健不息",
    entry: "三爻纯阳，主开创、规则与不息之势",
    cite: "乾，健也；乾为天，为圜，为君，为父。"
  },
  兑: {
    name: "兑",
    symbol: "☱",
    nature: "泽",
    element: "金",
    virtue: "悦",
    canonicalVirtue: "说",
    quality: "愉悦和悦",
    hint: "泽润说物 · 说也",
    entryShort: "和悦相说",
    entry: "一阴居上、二阳在下，主和悦、沟通与交换",
    cite: "兑，说也；兑为泽，为少女。"
  },
  离: {
    name: "离",
    symbol: "☲",
    nature: "火",
    element: "火",
    virtue: "明",
    canonicalVirtue: "丽",
    quality: "光明丽附",
    hint: "日丽中天 · 明也",
    entryShort: "光明丽附",
    entry: "一阴居中、二阳在外，主洞见、文明与附丽",
    cite: "离，丽也；离为火，为日，为电。"
  },
  震: {
    name: "震",
    symbol: "☳",
    nature: "雷",
    element: "木",
    virtue: "动",
    canonicalVirtue: "动",
    quality: "震动策动",
    hint: "雷动奋起 · 动也",
    entryShort: "奋动策发",
    entry: "一阳居下、二阴在上，主奋起、策动与开局",
    cite: "震，动也；震为雷，为龙。"
  },
  巽: {
    name: "巽",
    symbol: "☴",
    nature: "风",
    element: "木",
    virtue: "顺",
    canonicalVirtue: "入",
    quality: "谦下渗透",
    hint: "木入风行 · 入也",
    entryShort: "顺入渗透",
    entry: "一阴居下、二阳在上，主顺承、渐入与渗透",
    cite: "巽，入也；巽为木，为风。"
  },
  坎: {
    name: "坎",
    symbol: "☵",
    nature: "水",
    element: "水",
    virtue: "险",
    canonicalVirtue: "陷",
    quality: "险难守中",
    hint: "水流陷险 · 陷也",
    entryShort: "险中守中",
    entry: "一阳居中、二阴在外，主险难、流动与守中",
    cite: "坎，陷也；坎为水，为沟渎。"
  },
  艮: {
    name: "艮",
    symbol: "☶",
    nature: "山",
    element: "土",
    virtue: "止",
    canonicalVirtue: "止",
    quality: "安止静定",
    hint: "山止凝重 · 止也",
    entryShort: "止定凝静",
    entry: "一阳居上、二阴在下，主安止、边界与静定",
    cite: "艮，止也；艮为山，为径路。"
  },
  坤: {
    name: "坤",
    symbol: "☷",
    nature: "地",
    element: "土",
    virtue: "顺",
    canonicalVirtue: "顺",
    quality: "柔顺厚载",
    hint: "地势厚载 · 顺也",
    entryShort: "柔顺厚载",
    entry: "三爻纯阴，主承载、厚德与配合之势",
    cite: "坤，顺也；坤为地，为母。"
  }
};

/** 八卦标准序（乾兑离震巽坎艮坤） */
export const TRIGRAM_NAMES = ["乾", "兑", "离", "震", "巽", "坎", "艮", "坤"] as const;

export function getTrigramMeta(name: string): TrigramMeta | null {
  return TRIGRAM_META[name] ?? null;
}

/**
 * 卦全名（别名）：
 * - 八纯卦 → 「乾为天」式
 * - 其余 → 上卦自然象 + 下卦自然象 + 卦名（火风鼎 / 水雷屯）
 * 未知八卦名时降级返回卦名本身。
 */
export function hexagramFullName(name: string, upper: string, lower: string): string {
  const u = getTrigramMeta(upper);
  const l = getTrigramMeta(lower);
  if (!u || !l) return name;
  return upper === lower ? `${name}为${u.nature}` : `${u.nature}${l.nature}${name}`;
}

// ============================================================================
// 五行气化
// ============================================================================

/** 五行相生序：木 → 火 → 土 → 金 → 水 → 木 */
export const WUXING_SHENG_SEQ = "木→火→土→金→水→木";
/** 五行相克序：木克土、土克水、水克火、火克金、金克木 */
export const WUXING_KE_SEQ = "木克土、土克水、水克火、火克金、金克木";

const SHENG: Record<string, string> = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const KE: Record<string, string> = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };

export type WuxingKind = "生" | "克" | "比和";
export type WuxingDirection = "下生上" | "上生下" | "下克上" | "上克下" | "比和";

export interface WuxingDynamic {
  kind: WuxingKind;
  direction: WuxingDirection;
  /** 关系式，如「木生火」 */
  relation: string;
  /** 短标签，如「木生火 · 下生上」 */
  label: string;
  /** 象意短句（属性胶囊副标题） */
  hint: string;
  /** 象数推导讲解（事实陈述，非用户文案） */
  logic: string;
}

/**
 * 上下卦五行气化：按下卦（内）与上卦（外）的五行生克推出关系与位阶。
 * 未知八卦名时返回 null。
 */
export function wuxingDynamic(upper: string, lower: string): WuxingDynamic | null {
  const u = getTrigramMeta(upper);
  const l = getTrigramMeta(lower);
  if (!u || !l) return null;

  const ue = u.element;
  const le = l.element;
  const seqNote = `五行相生序：${WUXING_SHENG_SEQ}；相克序：${WUXING_KE_SEQ}。`;

  if (ue === le) {
    return {
      kind: "比和",
      direction: "比和",
      relation: `${ue}${ue}比和`,
      label: `${ue}${ue}比和 · 同气相求`,
      hint: "同气相助 · 共振加持",
      logic: `上卦${upper}与下卦${lower}同属${ue}。${seqNote}同气不相生克，谓之「比和」，主同声相应、彼此加持。`
    };
  }

  let direction: WuxingDirection;
  let kind: WuxingKind;
  let relation: string;
  let hint: string;
  let comment: string;

  if (SHENG[le] === ue) {
    direction = "下生上";
    kind = "生";
    relation = `${le}生${ue}`;
    hint = "内生外 · 根基滋养外显";
    comment = `自下而上生发，为「下生上」（内生外）：内在储备滋养外在展现，主体付出心力化成外界成果。`;
  } else if (SHENG[ue] === le) {
    direction = "上生下";
    kind = "生";
    relation = `${ue}生${le}`;
    hint = "外生内 · 环境反哺本体";
    comment = `自上而下生发，为「上生下」（外生内）：外部环境、上位者或既有条件反哺本体，来处有助益。`;
  } else if (KE[le] === ue) {
    direction = "下克上";
    kind = "克";
    relation = `${le}克${ue}`;
    hint = "内克外 · 根基制约外显";
    comment = `自下而上相克，为「下克上」（内克外）：内在基础对上层成果形成约束，需防根基不足而勉强推进。`;
  } else {
    direction = "上克下";
    kind = "克";
    relation = `${ue}克${le}`;
    hint = "外克内 · 环境压制本体";
    comment = `自上而下相克，为「上克下」（外克内）：外部条件对本体形成压制，宜先安内、守正待时。`;
  }

  return {
    kind,
    direction,
    relation,
    label: `${relation} · ${direction}`,
    hint,
    logic: `下卦${lower}属${le}，上卦${upper}属${ue}。${seqNote}${comment}`
  };
}

// ============================================================================
// 京房八宫宿位
// ============================================================================

export interface PalaceRank {
  /** 宫名，如「乾宫」 */
  palaceName: string;
  /** 宫位五行 */
  palaceElement: string;
  /** 本宫纯卦 id */
  pureId: number;
  /** 本宫纯卦名 */
  pureName: string;
  /** 阶名：本宫纯卦 / 一世卦 … / 游魂卦 / 归魂卦 */
  rank: string;
  /** 第几阶（1..8） */
  step: number;
  /** 世爻（1..6） */
  shi: number;
  /** 应爻（1..6） */
  ying: number;
  isChun: boolean;
  isYouHun: boolean;
  isGuiHun: boolean;
}

/** 一宫之全貌：宫名 / 宫五行 / 本宫纯卦 + 由纯卦逐爻递变而来的八阶卦序。 */
export interface PalaceGroup {
  /** 宫名，如「乾宫」 */
  palaceName: string;
  /** 宫位五行 */
  palaceElement: string;
  /** 本宫纯卦 id（等于 `guaIds[0]`） */
  pureId: number;
  /** 本宫纯卦名 */
  pureName: string;
  /** 八阶卦 id（首项即本宫纯卦，依次至归魂） */
  guaIds: number[];
}

/**
 * 八纯卦 id，按**八宫排列顺序**：乾、兑、离、震、巽、坎、艮、坤。
 * 真源：`gua/03_推演系统/六爻预测/八宫与世爻.md` 的八宫表（与八卦标准序同序）。
 */
const PALACE_PURE_IDS = [1, 58, 30, 51, 57, 29, 52, 2] as const;

/** 八阶定义：纯卦 → 一世至五世 → 游魂 → 归魂（世应爻位取京房定例）。 */
const PALACE_STEPS = [
  { rank: "本宫纯卦", shi: 6, ying: 3, isChun: true, isYouHun: false, isGuiHun: false },
  { rank: "一世卦", shi: 1, ying: 4, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "二世卦", shi: 2, ying: 5, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "三世卦", shi: 3, ying: 6, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "四世卦", shi: 4, ying: 1, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "五世卦", shi: 5, ying: 2, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "游魂卦", shi: 4, ying: 1, isChun: false, isYouHun: true, isGuiHun: false },
  { rank: "归魂卦", shi: 3, ying: 6, isChun: false, isYouHun: false, isGuiHun: true }
] as const;

/**
 * 由八纯卦出发、按京房爻变规则推导整张八宫表（不手写 64 卦对照表）：
 * 自初爻起依次变一至五爻得一世至五世；再变第四爻为游魂；下卦三爻复归本宫为归魂。
 */
function buildPalaces(): PalaceGroup[] {
  return PALACE_PURE_IDS.map((pureId) => {
    const pureBits = idToBits(pureId);
    // 纯卦上下同体，取本宫三爻即得卦名（trigramNameOf 只吃三爻，不吃重卦六爻）
    const pureName = trigramNameOf(pureBits.slice(0, 3));
    const meta = getTrigramMeta(pureName);
    if (!meta) {
      throw new Error(`八宫本宫纯卦无法解析：id=${pureId}`);
    }

    let bits = [...pureBits];
    const guaIds: number[] = [bitsToId(bits)];
    for (let line = 0; line < 5; line += 1) {
      bits = [...bits];
      bits[line] = bits[line] ? 0 : 1;
      guaIds.push(bitsToId(bits));
    }
    // 游魂：再变第四爻（index 3）
    bits = [...bits];
    bits[3] = bits[3] ? 0 : 1;
    guaIds.push(bitsToId(bits));
    // 归魂：下卦三爻复归本宫纯卦
    bits = [...bits];
    bits[0] = pureBits[0]!;
    bits[1] = pureBits[1]!;
    bits[2] = pureBits[2]!;
    guaIds.push(bitsToId(bits));

    return {
      palaceName: `${pureName}宫`,
      palaceElement: meta.element,
      pureId,
      pureName,
      guaIds
    };
  });
}

/**
 * 由三爻 bits（初爻在前）取八卦名。
 * 与 hexagram.ts 的 `TRIGRAM_BY_BITS` 索引约定一致：初爻权重 4、二爻 2、三爻 1。
 * 界面需要把三爻显示成卦名（不够六爻、拿不到完整卦时）用它，不要自行另抄映射表。
 */
export function trigramNameOf(bits: number[]): string {
  if (bits.length !== 3 || bits.some((b) => b !== 0 && b !== 1)) {
    throw new Error(`三爻 bits 必须是长度为 3 的 0/1 数组，收到 [${bits.join(",")}]`);
  }
  const idx = bits[0]! * 4 + bits[1]! * 2 + bits[2]! * 1;
  return TRIGRAM_BY_BITS[idx]!;
}

/** 八宫全表（顺序即真源八宫表顺序：乾、兑、离、震、巽、坎、艮、坤）。 */
const PALACES = buildPalaces();

const PALACE_INDEX = new Map<number, PalaceRank>();
for (const group of PALACES) {
  group.guaIds.forEach((id, idx) => {
    if (PALACE_INDEX.has(id)) return; // 八宫互斥；若数据异常，先出现的宫优先
    const step = PALACE_STEPS[idx]!;
    PALACE_INDEX.set(id, {
      palaceName: group.palaceName,
      palaceElement: group.palaceElement,
      pureId: group.pureId,
      pureName: group.pureName,
      rank: step.rank,
      step: idx + 1,
      shi: step.shi,
      ying: step.ying,
      isChun: step.isChun,
      isYouHun: step.isYouHun,
      isGuiHun: step.isGuiHun
    });
  });
}

/**
 * 八宫全表，顺序取真源八宫表（乾、兑、离、震、巽、坎、艮、坤）。
 * 视图层的宫序与宫下八阶一律取此表，不得再手写一份宫表。
 */
export function listPalaces(): PalaceGroup[] {
  return PALACES;
}

/** 取某卦的京房八宫宿位；id 非法返回 null。 */
export function palaceRankOf(id: number): PalaceRank | null {
  if (!Number.isInteger(id) || id < 1 || id > 64) return null;
  return PALACE_INDEX.get(id) ?? null;
}

// ============================================================================
// 十二辟卦（消息卦）
// ============================================================================

export interface XiaoXiInfo {
  /** 十二消息序（1=复 … 6=乾，7=姤 … 12=坤） */
  index: number;
  month: string;
  term: string;
  /** 阳爻数 */
  yangCount: number;
  /** 阴爻数 */
  yinCount: number;
  /** 展示串，如「子月·冬至 (一阳初生)」 */
  label: string;
}

/** 十二消息序的月建/节气/消长（表为历法数据，非卦象对照表）。 */
const XIAO_XI_SLOTS = [
  { month: "子月", term: "冬至", note: "一阳初生", yang: 1 },
  { month: "丑月", term: "大寒", note: "二阳临门", yang: 2 },
  { month: "寅月", term: "立春", note: "三阳开泰", yang: 3 },
  { month: "卯月", term: "春分", note: "四阳大壮", yang: 4 },
  { month: "辰月", term: "清明", note: "五阳决阴", yang: 5 },
  { month: "巳月", term: "立夏", note: "六阳纯阳", yang: 6 },
  { month: "午月", term: "夏至", note: "一阴初生", yang: 5 },
  { month: "未月", term: "大暑", note: "二阴潜退", yang: 4 },
  { month: "申月", term: "立秋", note: "三阴天地不交", yang: 3 },
  { month: "酉月", term: "秋分", note: "四阴风地观", yang: 2 },
  { month: "戌月", term: "霜降", note: "五阴剥落", yang: 1 },
  { month: "亥月", term: "立冬", note: "六阴纯阴", yang: 0 }
] as const;

/**
 * 十二辟卦判定：六爻阴阳自下而上连续相接者（阳长 <c>复…乾</c> / 阴长 <c>姤…坤</c>）共 12 卦。
 * 返回消息序（1..12），非辟卦返回 null。
 */
export function xiaoXiIndexOf(id: number): number | null {
  if (!Number.isInteger(id) || id < 1 || id > 64) return null;
  const bits = idToBits(id);
  const yang = bits.filter((b) => b === 1).length;
  const yin = 6 - yang;
  const risesFromBottom = (value: 0 | 1, count: number): boolean =>
    bits.slice(0, count).every((b) => b === value) && bits.slice(count).every((b) => b !== value);
  if (yang >= 1 && risesFromBottom(1, yang)) return yang; // 复临泰大壮夬乾 → 1..6
  if (yin >= 1 && risesFromBottom(0, yin)) return 6 + yin; // 姤遁否观剥坤 → 7..12
  return null;
}

/** 是否为十二辟卦（消息卦）。 */
export function isPigua(id: number): boolean {
  return xiaoXiIndexOf(id) !== null;
}

/** 取辟卦时令信息；非辟卦返回 null。 */
export function xiaoXiOf(id: number): XiaoXiInfo | null {
  const index = xiaoXiIndexOf(id);
  if (index === null) return null;
  const slot = XIAO_XI_SLOTS[index - 1]!;
  return {
    index,
    month: slot.month,
    term: slot.term,
    yangCount: slot.yang,
    yinCount: 6 - slot.yang,
    label: `${slot.month}·${slot.term} (${slot.note})`
  };
}

// ============================================================================
// 卦德主轴
// ============================================================================

export interface GuaDe {
  /** 主轴，如「外明内顺」 */
  main: string;
  /** 副题，如「光明丽附 · 顺入渗透」 */
  sub: string;
}

/** 由上下卦卦德组合出卦德主轴；未知八卦名返回 null。 */
export function guaDeOf(upper: string, lower: string): GuaDe | null {
  const u = getTrigramMeta(upper);
  const l = getTrigramMeta(lower);
  if (!u || !l) return null;
  if (upper === lower) {
    // 八纯卦内外同卦，主轴取「内外皆X」以免重复堆切
    return { main: `内外皆${u.virtue}`, sub: u.entryShort };
  }
  return {
    main: `外${u.virtue}内${l.virtue}`,
    sub: `${u.entryShort} · ${l.entryShort}`
  };
}

// ============================================================================
// 爻画描述
// ============================================================================

/** 三爻爻画的阴阳串，如 [1,0,1] →「阳阴阳」。 */
export function describeTrigramLines(bits: number[]): string {
  if (bits.length !== 3 || bits.some((b) => b !== 0 && b !== 1)) {
    throw new Error("describeTrigramLines 需要 3 个 0/1");
  }
  return bits.map((b) => (b ? "阳" : "阴")).join("");
}

/** 取某卦下卦/上卦的三爻爻画（初爻在前 / 四爻在前）。 */
export function trigramBitsOfHexagram(id: number): { lower: number[]; upper: number[] } {
  const bits = idToBits(id);
  return { lower: bits.slice(0, 3), upper: bits.slice(3, 6) };
}
