import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { AUTHOR_NOTE_SUFFIX, isAuthorNote, listWikiArticles } from "./wiki-content";

/**
 * 作者旁注（`<篇名>.教案.md`）守卫。
 *
 * 契约见 docs/topics/learning-path/lesson-format.md：教案与正文同级同目录，
 * 是写作工件而非内容真源，**不得进入渲染**。
 * 本测试钉住这一点，防止它以任何形式漏到站上。
 */

function findRepoRoot(start: string): string {
  let dir = start;
  for (let i = 0; i < 12; i++) {
    try {
      if (
        statSync(join(dir, "gua")).isDirectory() &&
        statSync(join(dir, "packages", "data")).isDirectory() &&
        statSync(join(dir, "package.json")).isFile()
      ) {
        return dir;
      }
    } catch {
      /* 继续向上 */
    }
    const parent = resolve(dir, "..");
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`无法定位仓库根，起点：${start}`);
}

const GUA_DIR = join(findRepoRoot(dirname(fileURLToPath(import.meta.url))), "gua");

/** 递归列出 gua/ 下所有作者旁注的相对路径（POSIX 分隔符）。 */
function listAuthorNotes(): string[] {
  const out: string[] = [];
  const walk = (dir: string, prefix = "") => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(join(dir, entry.name), rel);
      else if (isAuthorNote(entry.name)) out.push(rel);
    }
  };
  walk(GUA_DIR);
  return out.sort();
}

/** 取文件顶部 frontmatter 原文（无 frontmatter 则返回空串）。 */
function frontmatterOf(content: string): string {
  const m = /^---\n([\s\S]*?)\n---/.exec(content);
  return m ? m[1]! : "";
}

describe("作者旁注不得进入渲染", () => {
  it("后缀判定只认 `<篇名>.教案.md`，不误伤正文", () => {
    expect(AUTHOR_NOTE_SUFFIX).toBe(".教案.md");
    expect(isAuthorNote("阴阳.教案.md")).toBe(true);
    expect(isAuthorNote("阴阳.md")).toBe(false);
    expect(isAuthorNote("阴阳.mdx")).toBe(false);
    expect(isAuthorNote("教案.md")).toBe(false);
  });

  it("线上篇目里一个旁注都没有", () => {
    const leaked = listWikiArticles().filter((a) => isAuthorNote(a.path));
    expect(leaked.map((a) => a.path), "以下旁注被当成正文上线了").toEqual([]);
  });

  it("仓库里确实存在旁注（守卫不得空转）", () => {
    const notes = listAuthorNotes();
    expect(notes.length, "没有旁注文件时本守卫无意义，请补一篇或删掉本测试").toBeGreaterThan(0);
  });

  it("旁注不得声明 slug / kind（声明即会变成线上篇目）", () => {
    const offenders: string[] = [];
    for (const rel of listAuthorNotes()) {
      const fm = frontmatterOf(readFileSync(join(GUA_DIR, rel), "utf8"));
      for (const key of ["slug", "kind"]) {
        if (new RegExp(`^${key}\\s*:`, "m").test(fm)) offenders.push(`${rel}（声明了 ${key}）`);
      }
    }
    expect(offenders, "旁注一旦带 slug/kind 就会上网，请删掉：\n" + offenders.join("\n")).toEqual([]);
  });

  it("旁注在磁盘上并且和正文同级", () => {
    for (const rel of listAuthorNotes()) {
      const dir = dirname(rel);
      const stem = basename(rel).slice(0, -AUTHOR_NOTE_SUFFIX.length);
      const siblings = readdirSync(join(GUA_DIR, dir));
      const hasMain = siblings.some((f) => f === `${stem}.md` || f === `${stem}.mdx`);
      expect(hasMain, `${rel} 没有同级正文《${stem}》，旁注是孤儿`).toBe(true);
    }
  });
});

/**
 * 线上篇目的 `order` 唯一性守卫。
 *
 * `order` 是**全局阅读序号**：组内排序与知识页的「上一站 / 下一站」都取它
 * （`apps/web/src/app/wiki/[slug]/page.tsx` 直接在按 order 排好的序列上取前后篇）。
 *
 * 撞号时排序退化为「文件系统遍历顺序」——Windows 与 Linux 会给出不同的前后篇，
 * 而且是静默的：页面上看不出异样，只有换机器构建才现形。所以钉在测试里，不靠自觉。
 *
 * 唯一性只对**线上篇目**成立；64 卦卡不在 `listWikiArticles()` 里
 * （它们由专用页面承载，见 `KINDS_WITH_DEDICATED_PAGE`），与知识篇目不共享序号空间。
 */
describe("线上篇目的 order 不得撞号", () => {
  it("没有两篇线上篇目共用同一个 order", () => {
    const byOrder = new Map<number, string[]>();
    for (const article of listWikiArticles()) {
      byOrder.set(article.order, [...(byOrder.get(article.order) ?? []), article.slug]);
    }
    const collisions = [...byOrder.entries()]
      .filter(([, slugs]) => slugs.length > 1)
      .map(([order, slugs]) => `order ${order} 被 ${slugs.length} 篇共用：${slugs.join(", ")}`);
    expect(
      collisions,
      "撞号会让上一站/下一站依赖文件系统顺序（跳平台不一致）。给每篇一个互不相同的 order：\n" +
        collisions.join("\n"),
    ).toEqual([]);
  });

  it("守卫不得空转：线上篇目存在，且 order 都是有效数", () => {
    const all = listWikiArticles();
    expect(all.length).toBeGreaterThan(5);
    for (const article of all) {
      expect(Number.isFinite(article.order), `${article.slug} 的 order 不是有效数`).toBe(true);
    }
  });
});
