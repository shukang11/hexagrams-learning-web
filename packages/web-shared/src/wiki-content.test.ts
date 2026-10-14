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
