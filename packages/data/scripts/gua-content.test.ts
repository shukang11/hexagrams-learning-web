import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, resolve, relative, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import baseline from "../legacy-obsidian-baseline.json";

// 内容规范守护测试：`gua/` 禁止 Obsidian `[[]]` 链接。
// 契约见 docs/topics/knowledge-model/content-standards.md。
//
// 存在存量违规（98 篇中 97 篇未正规化），故采用「基线白名单」策略：
//   - `packages/data/legacy-obsidian-baseline.json` 内的文件：暂允许，随精修逐步移除；
//   - 基线外的文件（即新增内容）：必须干净，违反即失败。
// 这样 gate 从建立之日起就能挡住「新增违规」，同时不阻塞存量迁移。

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
if (!Array.isArray((baseline as any).legacyObsidianLinkedFiles)) {
  throw new Error("legacy-obsidian-baseline.json 缺少 legacyObsidianLinkedFiles 数组字段！");
}
const LEGACY: Set<string> = new Set((baseline as any).legacyObsidianLinkedFiles);

function isGuaArticle(name: string): boolean {
  return name.endsWith(".md") || name.endsWith(".mdx");
}

function articleStem(relPath: string): string {
  return basename(relPath).replace(/\.(mdx|md)$/, "");
}

/** 递归列出 gua/ 下所有 .md / .mdx 的相对路径（POSIX 分隔符）。 */
function listGuaMarkdown(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (isGuaArticle(entry.name)) out.push(relative(GUA_DIR, full).split("\\").join("/"));
    }
  };
  walk(GUA_DIR);
  return out.sort();
}

/** 检测 Obsidian `[[]]` 链接（含 `[[target|alias]]` 形态）。 */
export function findObsidianLinks(content: string): string[] {
  return [...content.matchAll(/\[\[[^\]]*\]\]/g)].map((m) => m[0]);
}

export interface DeadLinkIssue {
  file: string;
  link: string;
  reason: "not_found" | "ambiguous_bare_name";
}

/**
 * 纯函数：死链检测算法
 * 规则：
 * 1. 目标含 `/`：必须精确命中相对/绝对物理路径，严禁 basename 回落！
 * 2. 目标为裸名（无 `/`）：要求 basename 全局唯一才通过；≥2 个视为 ambiguous 报错。
 */
export function findDeadLinks(
  filesToCheck: { relPath: string; content: string }[],
  allExistingRelPaths: string[]
): DeadLinkIssue[] {
  const fileRelPaths = new Set(allExistingRelPaths);
  const basenameCounts = new Map<string, number>();

  for (const f of allExistingRelPaths) {
    const base = articleStem(f);
    basenameCounts.set(base, (basenameCounts.get(base) ?? 0) + 1);
  }

  const issues: DeadLinkIssue[] = [];

  for (const { relPath, content } of filesToCheck) {
    const links = findObsidianLinks(content);
    for (const link of links) {
      const raw = link.slice(2, -2).trim();
      const target = raw.split("|")[0].trim().replace(/\.(mdx|md)$/, "");
      if (!target) continue;

      if (target.includes("/")) {
        // 含路径：严格按路径解析，绝不 fallback 到 basename
        const fromDir = dirname(relPath);
        const resolvedRel = join(fromDir, target).split("\\").join("/");
        const isHit =
          fileRelPaths.has(target) ||
          fileRelPaths.has(`${target}.md`) ||
          fileRelPaths.has(`${target}.mdx`) ||
          fileRelPaths.has(resolvedRel) ||
          fileRelPaths.has(`${resolvedRel}.md`) ||
          fileRelPaths.has(`${resolvedRel}.mdx`);

        if (!isHit) {
          issues.push({ file: relPath, link, reason: "not_found" });
        }
      } else {
        // 裸名（无 /）：
        // a. 同级优先（同级有对应文件则确定解析）
        const fromDir = dirname(relPath);
        const siblingPath = join(fromDir, target).split("\\").join("/");
        if (
          fileRelPaths.has(siblingPath) ||
          fileRelPaths.has(`${siblingPath}.md`) ||
          fileRelPaths.has(`${siblingPath}.mdx`)
        ) {
          continue;
        }

        // b. 跨目录引用：要求 basename 全局唯一才通过；≥2 个视为 ambiguous 报错
        const count = basenameCounts.get(target) ?? 0;
        if (count === 0) {
          issues.push({ file: relPath, link, reason: "not_found" });
        } else if (count > 1) {
          issues.push({ file: relPath, link, reason: "ambiguous_bare_name" });
        }
      }
    }
  }

  return issues;
}

describe("gua/ 内容规范 gate", () => {
  const files = listGuaMarkdown();

  it("能枚举到 gua/ 下的 markdown 文件", () => {
    expect(files.length).toBeGreaterThan(90);
  });

  it("基线外的文件不得含 Obsidian [[]] 链接（新增内容必须干净）", () => {
    const violations: string[] = [];
    for (const rel of files) {
      if (LEGACY.has(rel)) continue;
      const links = findObsidianLinks(readFileSync(join(GUA_DIR, rel), "utf8"));
      if (links.length > 0) {
        const shown = links.slice(0, 3).join(" ");
        violations.push(`${rel}: ${shown}${links.length > 3 ? ` …共 ${links.length} 处` : ""}`);
      }
    }
    expect(violations, `以下文件含 [[]]（契约禁止，见 content-standards.md）：\n${violations.join("\n")}`).toEqual([]);
  });

  it("基线只应包含仍含 [[]] 的文件（防僵尸条目、防基线膨胀）", () => {
    const stale: string[] = [];
    for (const rel of LEGACY) {
      let content: string;
      try {
        content = readFileSync(join(GUA_DIR, rel), "utf8");
      } catch {
        stale.push(`${rel}（文件不存在）`);
        continue;
      }
      if (findObsidianLinks(content).length === 0) {
        stale.push(`${rel}（已无 [[]]，请从 baseline 移除）`);
      }
    }
    expect(stale, `基线需清理：\n${stale.join("\n")}`).toEqual([]);
  });

  it("已正规化内容（含 frontmatter）必须干净——不享受基线豁免", () => {
    const violations: string[] = [];
    for (const rel of files) {
      const content = readFileSync(join(GUA_DIR, rel), "utf8");
      if (!/^---\n/.test(content)) continue; // 仅检查已带 frontmatter 的文件
      const links = findObsidianLinks(content);
      if (links.length > 0) violations.push(`${rel}: ${links.slice(0, 3).join(" ")}`);
    }
    expect(violations, `已带 frontmatter 的文件不得含 [[]]：\n${violations.join("\n")}`).toEqual([]);
  });

  it("基线不得收录已带 frontmatter 的文件（正规化即须脱离基线）", () => {
    const wrong: string[] = [];
    for (const rel of LEGACY) {
      const content = readFileSync(join(GUA_DIR, rel), "utf8");
      if (/^---\n/.test(content)) wrong.push(rel);
    }
    expect(wrong, `以下文件已带 frontmatter，应从 baseline 移除：\n${wrong.join("\n")}`).toEqual([]);
  });

  it("存量 [[]] 链接目标不得坏死（死链检测：严禁 basename 逃逸，裸名须唯一）", () => {
    const allGuaFiles = listGuaMarkdown();
    const filesToCheck = Array.from(LEGACY)
      .filter((rel) => existsSync(join(GUA_DIR, rel)))
      .map((rel) => ({
        relPath: rel,
        content: readFileSync(join(GUA_DIR, rel), "utf8"),
      }));

    const issues = findDeadLinks(filesToCheck, allGuaFiles);
    expect(
      issues,
      `存在坏链/歧义链接：\n${issues.map((i) => `${i.file} -> ${i.link} (${i.reason})`).join("\n")}`
    ).toEqual([]);
  });

  describe("findDeadLinks 纯函数防御性测试（对抗样本与变异测试）", () => {
    const mockExisting = [
      "01_周易本体/六十四卦/01_乾.md",
      "01_周易本体/六十四卦/02_坤.md",
      "01_周易本体/README.md",
      "03_推演系统/六爻预测/README.md",
    ];

    it("精准命中合法路径与唯一裸名", () => {
      const input = [
        {
          relPath: "01_周易本体/六十四卦/01_乾.md",
          content: "参考 [[02_坤]] 和 [[../README]] 以及 [[03_推演系统/六爻预测/README]]",
        },
      ];
      const issues = findDeadLinks(input, mockExisting);
      expect(issues).toEqual([]);
    });

    it("必杀技测试：前缀已死但 basename 命中的路径必报 not_found（防 basename 逃逸）", () => {
      const input = [
        {
          relPath: "some/file.md",
          content: "死链：[[01_基础概念/README]] 与 [[05_实践记录/README]] 与 [[99_虚构/01_乾]]",
        },
      ];
      const issues = findDeadLinks(input, mockExisting);
      expect(issues.length).toBe(3);
      expect(issues.every((i) => i.reason === "not_found")).toBe(true);
    });

    it("裸名重复时必报 ambiguous_bare_name（禁止歧义）", () => {
      const input = [
        {
          relPath: "some/file.md",
          content: "歧义链接：[[README]]",
        },
      ];
      const issues = findDeadLinks(input, mockExisting);
      expect(issues.length).toBe(1);
      expect(issues[0].reason).toBe("ambiguous_bare_name");
    });
  });
});
