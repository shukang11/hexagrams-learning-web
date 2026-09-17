import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, relative, dirname } from "node:path";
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
      if (statSync(join(dir, "gua", "01_基础概念")).isDirectory()) return dir;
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
const LEGACY: Set<string> = new Set(baseline.files);

/** 递归列出 gua/ 下所有 .md 的相对路径（POSIX 分隔符）。 */
function listGuaMarkdown(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".md")) out.push(relative(GUA_DIR, full).split("\\").join("/"));
    }
  };
  walk(GUA_DIR);
  return out.sort();
}

/** 检测 Obsidian `[[]]` 链接（含 `[[target|alias]]` 形态）。 */
function findObsidianLinks(content: string): string[] {
  return [...content.matchAll(/\[\[[^\]]*\]\]/g)].map((m) => m[0]);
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
});
