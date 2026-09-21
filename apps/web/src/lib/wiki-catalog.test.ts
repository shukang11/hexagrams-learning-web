import { describe, expect, it } from "bun:test";
import type { WikiArticle } from "./wiki-content";
import { listWikiArticles } from "./wiki-content";
import {
  TREE_GROUPS,
  buildGroupView,
  groupsOf,
  placedIn,
  treeKeysOf,
  unknownTreeKeys,
  unplacedArticles,
} from "./wiki-catalog";

// 知识库目录声明的守护测试。
// 契约见 docs/topics/learning-path/00-index.md（左树契约）。
//
// 守着三件事：
//   1. 门禁：线上篇目必须都有展示位置，显式 tree 的键必须真实存在（漏了就报错，不静默丢弃）；
//   2. 能力：一篇可以同时归属多个分组；不写 tree 时回落到 cluster；
//   3. 不变式：分组标识唯一、分组视图丢空组且保持声明顺序。

/** 造一篇最小可用篇目，只填分组判定与视图需要的字段。 */
function article(over: Partial<WikiArticle> & { slug: string }): WikiArticle {
  return {
    title: over.slug,
    summary: "",
    path: `01_基础概念/${over.slug}.md`,
    order: 999,
    published: true,
    body: "",
    sections: [],
    ...over,
  };
}

describe("知识库目录声明（展示树的分组表）", () => {
  it("分组标识唯一（重复会让左树出现两个同名分组、高亮错乱）", () => {
    const keys = TREE_GROUPS.map((g) => g.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("门禁：线上篇目必须都能落到某个分组（不静默丢弃）", () => {
    const unplaced = unplacedArticles(listWikiArticles());
    expect(
      unplaced.map((a) => `${a.path}（cluster: ${a.cluster ?? "未声明"}, tree: ${(a.tree ?? []).join("|") || "未写"}）`),
      "以下篇目没有展示位置：请给它一个已登记的 cluster，或在 frontmatter 写 tree",
    ).toEqual([]);
  });

  it("门禁确实会响：cluster 未登记分组时被报出来", () => {
    const orphan = article({ slug: "duangua-guize", cluster: "application" });
    expect(unplacedArticles([orphan])).toEqual([orphan]);
  });

  it("门禁确实会响：显式 tree 的键命中不了分组表时报出来", () => {
    const typo = article({ slug: "wuxing-shengke", cluster: "philosophy", tree: ["reference", "philosophi"] });
    expect(unknownTreeKeys([typo])).toEqual([{ slug: "wuxing-shengke", key: "philosophi" }]);
  });

  it("tree 缺省回落到 cluster（主干篇目不必多写字段）", () => {
    const trunk = article({ slug: "wuxing", cluster: "philosophy" });
    expect(treeKeysOf(trunk)).toEqual(["philosophy"]);
    expect(groupsOf(trunk).map((g) => g.key)).toEqual(["philosophy"]);
  });

  it("支持一篇同时归属多个分组（跨组：主干 + 可查）", () => {
    const multi = article({ slug: "wuxing-shengke", cluster: "philosophy", tree: ["philosophy", "reference"] });
    expect(groupsOf(multi).map((g) => g.key)).toEqual(["philosophy", "reference"]);

    // 同一篇对象同时出现在两个分组里
    const view = buildGroupView([multi]);
    const philosophy = view.find((g) => g.key === "philosophy");
    const reference = view.find((g) => g.key === "reference");
    expect(philosophy?.items.map((a) => a.slug)).toEqual(["wuxing-shengke"]);
    expect(reference?.items.map((a) => a.slug)).toEqual(["wuxing-shengke"]);
  });

  it("显式 tree 为空数组时等同于没写（回落 cluster）", () => {
    const empty = article({ slug: "wuxing", cluster: "philosophy", tree: [] });
    expect(treeKeysOf(empty)).toEqual(["philosophy"]);
  });

  it("分组视图丢掉空分组，保持声明顺序，且没有篇目被漏掉", () => {
    const articles = listWikiArticles();
    const view = buildGroupView(articles);

    expect(view.every((g) => g.items.length > 0)).toBe(true);

    const declaredOrder = view.map((g) => TREE_GROUPS.findIndex((d) => d.key === g.key));
    expect(declaredOrder).toEqual([...declaredOrder].sort((a, b) => a - b));

    // 每篇至少出现一次；多分组时出现多次，所以是「不少于」而非「等于」
    const shown = new Set(view.flatMap((g) => g.items.map((a) => a.slug)));
    expect(shown.size).toBe(articles.length);
    expect(view.flatMap((g) => g.items).length).toBeGreaterThanOrEqual(articles.length);
  });

  it("分组内顺序沿用全局 order（调用方传入已按 order 升序的篇目）", () => {
    const a = article({ slug: "a", cluster: "philosophy", order: 2 });
    const b = article({ slug: "b", cluster: "philosophy", order: 1 });
    const group = TREE_GROUPS.find((g) => g.key === "philosophy")!;
    // placedIn 只做筛选、不排序；listWikiArticles() 的契约是已按 order 升序
    const sorted = [b, a];
    expect(placedIn(group, sorted).map((x) => x.slug)).toEqual(["b", "a"]);
  });
});
