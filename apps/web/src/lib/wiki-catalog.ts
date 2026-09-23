/**
 * 知识库目录声明（展示树的分组表）。**调整分组只改这一个文件。**
 *
 * 本模块只回答一件事：**展示树上都有哪些组、叫什么、什么顺序、每组的学习目标。**
 * 它不回答"某一篇属于哪几组"——那个事实写在内容自己的 frontmatter 里（`tree` 字段，缺省按 `cluster`）。
 *
 * 于是三者互相独立：
 *   物理目录 → 只服务写作者，站点一行代码都不读
 *   组归属   → frontmatter 的 `tree`（缺省 `cluster`）
 *   组定义   → 本文件
 *
 * 本模块纯数据 + 纯函数：不读文件、不抛错。
 * 契约见 docs/topics/learning-path/00-index.md（左树契约）。
 */
import type { WikiArticle } from "./wiki-content";

export interface WikiGroup {
  /** 分组标识：内容侧的 `tree` / `cluster` 值引用它 */
  key: string;
  /** 分组标题，左树与封面主线共用 */
  title: string;
  /** 分组英文标签，渲染为 `Cluster: …` 上标 */
  en: string;
  /** 该分组的学习目标；写在分组首篇顶部，`null` 表示无目标文案 */
  goal: string | null;
}

/** 分组定义表（只有"有哪些组"，没有"每组收谁"）。展示顺序即数组顺序。 */
export const TREE_GROUPS: WikiGroup[] = [
  {
    key: "philosophy",
    title: "第一阶 · 哲学本源",
    en: "Philosophy",
    goal: "学完这一阶，能用自己的话说清「阴阳如何相互作用」「五行之间谁生谁克」，不必查表也能判断一组力量的强弱走向。",
  },
  {
    key: "symbol",
    title: "第二阶 · 符号建模",
    en: "Symbol",
    goal: "学完这一阶，能独立画出一个三画卦、说出上下爻的阴阳，并对上它的自然取象。",
  },
  {
    key: "space-time",
    title: "第三阶 · 时空坐标",
    en: "Space-Time",
    goal: "学完这一阶，能说出先天八卦与后天八卦的差别，并认出任意一个地支所对应的方位。",
  },
  {
    key: "text",
    title: "第四阶 · 文本经典",
    en: "Text",
    goal: "学完这一阶，能读懂任一卦的卦辞与大象传，并说清它在《序卦》链条里承接上一卦的什么处境。",
  },
  {
    key: "deduction",
    title: "第五阶 · 推演实战",
    en: "Deduction",
    goal: "学完这一阶，掌握动爻变卦、本变对比与六爻装卦推演核心法则。",
  },
  {
    // 跨簇分组：成员来自 philosophy / symbol / space-time / application，靠内容侧 `tree: reference` 声明。
    // 当前无成员（速查页尚未落地），空分组不渲染，所以对左树与封面无任何可见影响。
    key: "reference",
    title: "可查",
    en: "Reference",
    goal: null,
  },
];

const BY_KEY = new Map(TREE_GROUPS.map((group) => [group.key, group]));

/** 篇目的树归属判据（只取分组需要的字段，与内容解析解耦）。 */
export interface TreePlacement {
  slug: string;
  /** 所属知识簇（frontmatter 的 cluster），可缺省 */
  cluster?: string;
  /** 显式声明的树分组键，可多个；缺省时回落到 `[cluster]` */
  tree?: string[];
}

/**
 * 篇目声明的树归属键：显式 `tree` 优先（可多个），缺省回落到 `cluster`。
 *
 * 回落让主干篇目一个字段都不用多写；需要跨组时（如"可查"）才显式写 `tree`。
 */
export function treeKeysOf(article: TreePlacement): string[] {
  if (article.tree && article.tree.length > 0) return article.tree;
  return article.cluster ? [article.cluster] : [];
}

/** 该篇所属的全部分组（按分组表顺序）；未被任何分组收录时为空数组。 */
export function groupsOf(article: TreePlacement): WikiGroup[] {
  return treeKeysOf(article)
    .map((key) => BY_KEY.get(key))
    .filter((group): group is WikiGroup => Boolean(group));
}

/**
 * 显式 `tree` 里命中不了分组表的键（多半是拼错或组已改名）。
 *
 * 只查显式声明：`cluster` 命中不了属于"没有归属"，由 unplacedArticles 负责。
 */
export function unknownTreeKeys(articles: TreePlacement[]): { slug: string; key: string }[] {
  return articles.flatMap((article) =>
    (article.tree ?? [])
      .filter((key) => !BY_KEY.has(key))
      .map((key) => ({ slug: article.slug, key })),
  );
}

/**
 * 没有任何树归属的篇目。
 *
 * gate 语义：线上篇目但没有展示位置是**配置缺失**，不是"静默不显示"。
 * 典型触发：`cluster` 未登记分组（如 `application`）、或 `tree` 全部键都拼错。
 */
export function unplacedArticles<T extends TreePlacement>(articles: T[]): T[] {
  return articles.filter((article) => groupsOf(article).length === 0);
}

/** 分组是否至少收了一篇；空分组不渲染（见左树契约）。 */
export function placedIn<T extends TreePlacement>(group: WikiGroup, articles: T[]): T[] {
  return articles.filter((article) => treeKeysOf(article).includes(group.key));
}

/** 左树渲染用的分组视图：分组定义 + 它实际收的篇目。 */
export interface GroupView extends WikiGroup {
  items: WikiArticle[];
}

/**
 * 把篇目组织成左树的分组视图：按分组表顺序，丢掉空分组。
 *
 * **同一篇可出现在多个分组**（内容侧的 `tree` 声明多个键）——
 * 这是有意支持的能力：一篇内容可以同时属于主干与"可查"。
 * 渲染层只吃本函数的返回值，所以调整分组对页面组件零影响。
 */
export function buildGroupView(articles: WikiArticle[]): GroupView[] {
  return TREE_GROUPS.map((group) => ({ ...group, items: placedIn(group, articles) })).filter(
    (group) => group.items.length > 0,
  );
}
