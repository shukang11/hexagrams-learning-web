/**
 * 单卦详情页「象数教学维度」文案装配层。
 *
 * 分工：事实与推导来自 @hlw/core（packages/core/src/dimensions.ts），本模块只负责
 * 把它们组装成属性胶囊显示值与三段式教学文案（💡 通俗白话 / 📐 象数推导 / 📖 文献出处）。
 * 契约：docs/topics/knowledge-model/hexagram-dimensions.md
 *
 * 文献出处只使用真实原文：《周易·说卦传》八卦引文、本卦《彖传》原文（来自 gua/ 真源），
 * 以及《京氏易传》作为八宫体系来源标注；不虚构引文。
 */
import {
  describeTrigramLines,
  getTrigramMeta,
  guaDeOf,
  palaceRankOf,
  trigramBitsOfHexagram,
  wuxingDynamic,
  xiaoXiOf,
  type TrigramMeta
} from "@hlw/core";

export type DimensionKey = "upper" | "lower" | "wuxing" | "palace" | "nature";

export interface TeachingModule {
  key: DimensionKey;
  /** 层级徽章（L0 结构层 / L1 体系层 / L3 研习层） */
  layer: string;
  /** 属性胶囊标签 */
  label: string;
  /** 属性胶囊主值 */
  value: string;
  /** 属性胶囊副值 */
  sub: string;
  /** 抽屉标题 */
  title: string;
  /** 💡 通俗白话 */
  plain: string;
  /** 📐 象数推导 */
  logic: string;
  /** 📖 文献出处 */
  cite: string;
}

export interface ExtraDimensionLink {
  label: string;
  value: string;
  href?: string;
}

export interface MoreDimensionsModule {
  title: string;
  plain: string;
  links: ExtraDimensionLink[];
}

export interface TeachingPayload {
  modules: TeachingModule[];
  more: MoreDimensionsModule;
}

/** 教学模块所需的最小卦数据（HexagramDetail 的子集，便于测试）。 */
export interface TeachingHexagramInput {
  id: number;
  name: string;
  upperTrigram: string;
  lowerTrigram: string;
  tuan?: string;
  keywords?: string[];
}

/** 「+ 更多维度」所需的四维关系与序位信息。 */
export interface TeachingRelationsInput {
  cuo: { name: string; slug: string } | null;
  zong: { name: string; slug: string } | null;
  hu: { name: string; slug: string } | null;
  prevName: string;
  nextName: string;
}

const CN_NUMERALS = ["一", "二", "三", "四", "五", "六", "七", "八"] as const;

function cnStep(step: number): string {
  return CN_NUMERALS[step - 1] ?? String(step);
}

/** 取《彖传》首句（真源原文，用作经典出处引文）。 */
export function firstTuanClause(tuan?: string): string {
  if (!tuan) return "";
  const normalized = tuan.replace(/\s+/g, "").replace(/^《彖》曰[:：]?/, "");
  const end = normalized.search(/[。！？]/);
  return end >= 0 ? normalized.slice(0, end + 1) : normalized;
}

function trigramOf(name: string): TrigramMeta {
  const meta = getTrigramMeta(name);
  if (!meta) {
    throw new Error(`未知八卦名：${name}`);
  }
  return meta;
}

/** 上下卦（L0 结构层）教学模块。 */
function buildTrigramModule(
  position: "upper" | "lower",
  meta: TrigramMeta,
  lines: number[]
): TeachingModule {
  const isUpper = position === "upper";
  const label = isUpper ? "上卦（外卦）" : "下卦（内卦）";
  const scope = isUpper
    ? "外在显现、面对的客观大环境，以及事情最终公开呈现的形态"
    : "内在基础、核心团队与发起时的立脚点";
  const lineScope = isUpper
    ? "四爻、五爻、上爻"
    : "初爻、二爻、三爻";

  return {
    key: position,
    layer: "L0 结构层 · 八卦象意",
    label,
    value: `${meta.name} ${meta.symbol} ${meta.nature}`,
    sub: meta.hint,
    title: `${label}：${meta.name} ${meta.symbol} ${meta.nature}`,
    plain: `${label.slice(0, 2)}代表${scope}。${meta.name}的取象是${meta.nature}，其德为「${meta.virtue}」，${meta.entry}。把它放在${isUpper ? "外" : "内"}位，说明这件事的${isUpper ? "外部条件与公开呈现" : "起步根基与内在储备"}很关键。`,
    logic: `六爻分内外：初、二、三爻为内卦，四、五、上爻为外卦。本卦${label.slice(0, 2)}为${meta.name}（${meta.symbol}），${lineScope}自下而上依次为「${describeTrigramLines(lines)}」。${meta.entry}。`,
    cite: `《周易·说卦传》：「${meta.cite}」`
  };
}

/** 五行气化（L1 体系层）教学模块。 */
function buildWuxingModule(upper: TrigramMeta, lower: TrigramMeta, cite: string): TeachingModule {
  const dynamic = wuxingDynamic(upper.name, lower.name);
  if (!dynamic) {
    throw new Error(`五行气化推导失败：${upper.name} / ${lower.name}`);
  }

  const scene: Record<string, string> = {
    下生上: `从下往上的滋养：像树根供养枝叶，内在的积累正在支撑外在的呈现，属于根基扎实、顺势生长之象。`,
    上生下: `从上往下的给予：外部环境、上级或既有条件在反哺本体，属于得助之象，宜顺势承接。`,
    下克上: `自下而上的制约：内在基础对上层目标形成拉扯，宜先补齐根基，避免勉强推进。`,
    上克下: `自上而下的压制：外部条件对本体形成压力，宜守正待时、先安其内。`,
    比和: `内外同属一行，同气相应：频率一致、彼此加持，属于顺势共振之象。`
  };

  return {
    key: "wuxing",
    layer: "L1 体系层 · 生克气化",
    label: "五行气化",
    value: dynamic.label,
    sub: dynamic.hint,
    title: `五行气化：${dynamic.relation}（${dynamic.direction}）`,
    plain: `内卦（下）${lower.name}五行属${lower.element}，外卦（上）${upper.name}五行属${upper.element}，两者构成「${dynamic.relation}」。${scene[dynamic.direction] ?? ""}`,
    logic: dynamic.logic,
    cite
  };
}

/** 八宫宿位（L1 体系层）教学模块。 */
function buildPalaceModule(hexagramId: number): TeachingModule {
  const palace = palaceRankOf(hexagramId);
  if (!palace) {
    throw new Error(`八宫推导失败：id=${hexagramId}`);
  }

  const stage: Record<string, string> = {
    本宫纯卦: "本宫纯卦上下同卦，气纯而正，代表这一宫未经变动的本来面目。",
    游魂卦: "游魂卦是演化过半而气未定的一阶，代表外出、游离、仍在寻找方向。",
    归魂卦: "归魂卦是演化循环的终点，下卦复归本宫，代表收敛、安定、重新回到自己的本位。"
  };
  const stageText = stage[palace.rank] ?? "此阶位于演化途中，气数正在流转，代表事物处在变形进行时的状态。";
  const stepText = `第${cnStep(palace.step)}变「${palace.rank}」`;

  return {
    key: "palace",
    layer: "L1 体系层 · 京房八宫",
    label: "八宫宿位",
    value: `${palace.palaceName}属${palace.palaceElement}`,
    sub: `${stepText} · 世${palace.shi}应${palace.ying}`,
    title: `八宫宿位：${palace.palaceName}${palace.rank}（${stepText}）`,
    plain: `汉代京房把六十四卦分归八宫，每宫从本宫纯卦出发逐爻变化，共八阶。本卦属于${palace.palaceName}（宫属${palace.palaceElement}）的${stepText}。${stageText}`,
    logic: `京房八宫以本宫纯卦为起点：自初爻起依次变一至五爻，得一世至五世；再变第四爻为游魂；下卦三爻复归本宫为归魂。本卦${palace.palaceName}以${palace.pureName}为本宫，位列${stepText}，世爻在第${palace.shi}爻、应爻在第${palace.ying}爻。世应定例：本宫纯卦世六应三，一世世初应四，二世世二应五，三世世三应六，四世与游魂世四应一，五世世五应二，归魂世三应六。`,
    cite: "《京氏易传》（八宫世系与世应定例为京房易学体系基础法则）"
  };
}

function virtueNote(meta: TrigramMeta): string {
  return meta.canonicalVirtue === meta.virtue
    ? `取「${meta.virtue}」`
    : `取「${meta.virtue}」（《说卦传》作「${meta.canonicalVirtue}」）`;
}

/** 卦德主轴（L3 研习层）教学模块。 */
function buildNatureModule(upper: TrigramMeta, lower: TrigramMeta, cite: string): TeachingModule {
  const de = guaDeOf(upper.name, lower.name);
  if (!de) {
    throw new Error(`卦德推导失败：${upper.name} / ${lower.name}`);
  }

  return {
    key: "nature",
    layer: "L3 研习层 · 卦德性情",
    label: "卦德主轴",
    value: de.main,
    sub: de.sub,
    title: `卦德主轴：${de.main}`,
    plain: `卦德是这一卦的「性格基因」。外卦${upper.name}取「${upper.virtue}」，内卦${lower.name}取「${lower.virtue}」，内外相叠故称「${de.main}」：${upper.entryShort}，${lower.entryShort}。判断行事节奏时，按这种内外组合的性情来把握即可。`,
    logic: `《说卦传》以八卦定性情：乾健、坤顺、震动、巽入、坎陷、离丽、艮止、兑说。本卦外${upper.name}${virtueNote(upper)}，内${lower.name}${virtueNote(lower)}，合为「${de.main}」。${upper.entry}；${lower.entry}。`,
    cite
  };
}

/**
 * 装配五个属性胶囊及其三段式教学文案（顺序：上卦、下卦、五行、八宫、卦德）。
 * 未知八卦名会抛错——属数据契约破坏，不静默降级。
 */
export function buildTeachingModules(hexagram: TeachingHexagramInput): TeachingModule[] {
  const upper = trigramOf(hexagram.upperTrigram);
  const lower = trigramOf(hexagram.lowerTrigram);
  const lines = trigramBitsOfHexagram(hexagram.id);

  // 文献出处：彖传原文优先（真源），否则退回《说卦传》上下卦引文。
  const tuanClause = firstTuanClause(hexagram.tuan);
  const fallbackCite = `《周易·说卦传》：「${lower.cite}」「${upper.cite}」`;
  const tuanCite = tuanClause ? `《周易·彖传》：「${tuanClause}」` : fallbackCite;

  return [
    buildTrigramModule("upper", upper, lines.upper),
    buildTrigramModule("lower", lower, lines.lower),
    buildWuxingModule(upper, lower, tuanCite),
    buildPalaceModule(hexagram.id),
    buildNatureModule(upper, lower, tuanCite)
  ];
}

/** 「+ 更多维度」抽屉内容：L2 关系层与序位信息。 */
export function buildMoreDimensions(
  hexagram: TeachingHexagramInput,
  relations: TeachingRelationsInput
): MoreDimensionsModule {
  const xiaoXi = xiaoXiOf(hexagram.id);
  const links: ExtraDimensionLink[] = [];

  if (relations.zong) {
    links.push({ label: "综卦（上下倒转）", value: relations.zong.name, href: `/gua/${relations.zong.slug}` });
  }
  if (relations.cuo) {
    links.push({ label: "错卦（阴阳全反）", value: relations.cuo.name, href: `/gua/${relations.cuo.slug}` });
  }
  if (relations.hu) {
    links.push({ label: "互卦（事态中程内核）", value: relations.hu.name, href: `/gua/${relations.hu.slug}` });
  }
  links.push({
    label: "十二辟卦（消息时令）",
    value: xiaoXi ? xiaoXi.label : "非十二消息卦"
  });
  links.push({
    label: "文王序位",
    value: `第 ${hexagram.id} 卦 · ${relations.prevName} → ${hexagram.name} → ${relations.nextName}`
  });
  if (hexagram.keywords && hexagram.keywords.length > 0) {
    links.push({ label: "核心关键词", value: hexagram.keywords.join(" · ") });
  }

  return {
    title: "更多维度",
    plain: "象数维度不止五个。以下是本卦在关系网络与文王卦序中的位置，可继续研读。",
    links
  };
}

/** 一次性装配抽屉所需全部内容（供页面 define:vars 注入客户端）。 */
export function buildTeachingPayload(
  hexagram: TeachingHexagramInput,
  relations: TeachingRelationsInput
): TeachingPayload {
  return {
    modules: buildTeachingModules(hexagram),
    more: buildMoreDimensions(hexagram, relations)
  };
}
