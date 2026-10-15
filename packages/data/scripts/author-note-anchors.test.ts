import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, relative, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * 作者旁注（`<篇名>.教案.md`）的锚点对账。
 *
 * 契约见 docs/topics/learning-path/lesson-format.md §7.2 与 review.md §2.1「教案对应实物」。
 *
 * 为什么需要这一条：教案是写作工件，不是内容真源，但它引用的正文小节必须真实存在。
 * 《阴阳》教案的「对应」列曾同时指向四个早已删掉的小节（`## 先把两个名字挂上去`、
 * `## 名字容易被用错`、`## 一半的问题`、`## 用一次`），而当时三条既有守卫
 * （`wiki-content.test.ts` / `drill-registry.test.ts` / `wiki-single-source.test.ts`）
 * 做的全是「把教案排除出去」，没有一条会发现这种漂移。教案过期是静默的。
 *
 * 规则：教案里反引号引的 `` `## 小节名` ``，必须能在**同名正文**或**教案自身**里找到
 * 对应的 `## 小节名`。允许「教案自身」是因为教案里有 `` `## 待办` `` 这类自指
 * （见《爻位当位》教案），而非自指的锚点当然不会在教案里撞上。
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

const ROOT = findRepoRoot(dirname(fileURLToPath(import.meta.url)));
const GUA_DIR = join(ROOT, "gua");

/** 教案文件名后缀，与 `packages/web-shared/src/wiki-content.ts` 的 `AUTHOR_NOTE_SUFFIX` 一致。 */
const NOTE_SUFFIX = ".教案.md";

/** 纯函数：抽出教案里反引号引的 `## 小节名` 锚点。 */
export function extractAnchors(content: string): string[] {
  return [...content.matchAll(/`## ([^`\n]+)`/g)].map((m) => m[1].trim());
}

/** 纯函数：列出文中真实的 `## 小节名` 标题。 */
export function listHeadings(content: string): string[] {
  return [...content.matchAll(/^##\s+(.+?)\s*$/gm)].map((m) => m[1].trim());
}

export interface NoteInput {
  /** 相对 `gua/` 的路径，POSIX 分隔符。 */
  relPath: string;
  /** 教案内容。 */
  content: string;
  /** 同名正文内容；正文缺失时为 null（孤儿守卫在 `wiki-content.test.ts`，此处不重复报）。 */
  sibling: string | null;
}

export interface AnchorIssue {
  file: string;
  anchor: string;
}

/**
 * 纯函数：找出引用了不存在小节的锚点。
 * 合法目标 = 教案自身的标题 ∪ 同名正文的标题。
 */
export function findAnchorIssues(notes: NoteInput[]): AnchorIssue[] {
  const issues: AnchorIssue[] = [];
  for (const note of notes) {
    const known = new Set<string>([
      ...listHeadings(note.content),
      ...(note.sibling ? listHeadings(note.sibling) : []),
    ]);
    for (const anchor of extractAnchors(note.content)) {
      if (!known.has(anchor)) issues.push({ file: note.relPath, anchor });
    }
  }
  return issues;
}

/** 递归列出 `gua/` 下所有教案的相对路径。 */
function listNotePaths(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
        walk(full);
      } else if (entry.name.endsWith(NOTE_SUFFIX)) {
        out.push(relative(GUA_DIR, full).split("\\").join("/"));
      }
    }
  };
  walk(GUA_DIR);
  return out.sort();
}

/** 读同名正文；`.mdx` 优先，其次 `.md`，都没有则返回 null。 */
function readSibling(relNotePath: string): string | null {
  const stem = basename(relNotePath).slice(0, -NOTE_SUFFIX.length);
  const dir = dirname(relNotePath);
  for (const ext of [".mdx", ".md"]) {
    const rel = dir === "." ? `${stem}${ext}` : `${dir}/${stem}${ext}`;
    try {
      return readFileSync(join(GUA_DIR, rel), "utf8");
    } catch {
      /* 试下一个后缀 */
    }
  }
  return null;
}

describe("gua/ 教案锚点对账 gate", () => {
  const notePaths = listNotePaths();
  const notes: NoteInput[] = notePaths.map((relPath) => ({
    relPath,
    content: readFileSync(join(GUA_DIR, relPath), "utf8"),
    sibling: readSibling(relPath),
  }));

  it("能枚举到 gua/ 下的教案（防真空绿灯）", () => {
    expect(notePaths.length).toBeGreaterThan(0);
  });

  it("教案「对应」列引用的 `## 小节` 都真实存在", () => {
    const issues = findAnchorIssues(notes);
    expect(
      issues,
      `以下教案引用了不存在的正文小节（按正文改教案，不是反过来）：\n${issues
        .map((i) => `${i.file} -> ## ${i.anchor}`)
        .join("\n")}`
    ).toEqual([]);
  });

  describe("对抗样本（确认注错时会红，不是真空绿灯）", () => {
    it("引用正文里没有、教案里也没有的小节：报出", () => {
      const issues = findAnchorIssues([
        {
          relPath: "x/阴阳.教案.md",
          content: "| 1 | 命名 | 例子走完才给词 | `## 先把两个名字挂上去` |",
          sibling: "## 不是好坏\n\n…\n",
        },
      ]);
      expect(issues).toEqual([{ file: "x/阴阳.教案.md", anchor: "先把两个名字挂上去" }]);
    });

    it("小节只存在于教案自身（`## 待办` 这类自指）：不报", () => {
      const issues = findAnchorIssues([
        {
          relPath: "x/爻位当位.教案.md",
          content: "## 待办\n\n门槛问题见 `## 待办` 第 8 条。",
          sibling: "## 当位不说好坏\n",
        },
      ]);
      expect(issues).toEqual([]);
    });

    it("小节存在于同名正文：不报", () => {
      const issues = findAnchorIssues([
        { relPath: "x/阴阳.教案.md", content: "`## 不是好坏`", sibling: "## 不是好坏\n" },
      ]);
      expect(issues).toEqual([]);
    });

    it("正文缺席时只认教案自身标题（孤儿判定归 wiki-content.test.ts，不在这里报）", () => {
      const issues = findAnchorIssues([
        { relPath: "x/孤儿.教案.md", content: "## 待办\n\n见 `## 待办`。", sibling: null },
      ]);
      expect(issues).toEqual([]);
    });

    it("同一锚点出现两次：报两次（不做去重掩盖）", () => {
      const issues = findAnchorIssues([
        { relPath: "x/a.教案.md", content: "`## 幽灵` 与 `## 幽灵`", sibling: "" },
      ]);
      expect(issues.length).toBe(2);
    });
  });
});
