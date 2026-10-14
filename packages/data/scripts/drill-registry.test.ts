import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DRILLS } from "@hlw/core";

/**
 * 练习引用门禁：`gua/` 正文里 `drill="<id>"` 引用的题组，必须在 `@hlw/core` 的注册表里存在。
 *
 * 契约见 docs/topics/learning-path/drills.md §2（没有题库文件，内容真源是代码）与 §6
 * （「正文引用的题组拼错无门禁」是已知缺口，等第一个 drill 落地时同步建）。
 * 本文件就是那一条：第一个 drill（`yao-dangwei`，对应教学节 3.5）落地时一起建的。
 *
 * **本门禁管不到的事**：正文引用的题组是否真的由 core 现算答案。那件事无法机械校验
 * （见 drills.md §6），只能靠注册项的类型签名——注册工厂必须收下 core 函数才能工作
 * （`packages/core/src/drills.ts` 的 `createYaoDangWeiDrill(core)`）。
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

/** 递归列出 gua/ 下的正文文件（POSIX 分隔符），剔除作者旁注。 */
function listBodyFiles(): string[] {
  const out: string[] = [];
  const walk = (dir: string, prefix = "") => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(join(dir, entry.name), rel);
      else if (!entry.name.endsWith(".教案.md") && /\.mdx?$/.test(entry.name)) out.push(rel);
    }
  };
  walk(GUA_DIR);
  return out.sort();
}

/** 正文里所有 `drill="<id>"` 的引用（题组 id 与出处）。 */
function referencedDrills(): { file: string; id: string }[] {
  const out: { file: string; id: string }[] = [];
  for (const rel of listBodyFiles()) {
    const text = readFileSync(join(GUA_DIR, rel), "utf8");
    for (const m of text.matchAll(/\bdrill\s*=\s*["']([^"']+)["']/g)) {
      out.push({ file: rel, id: m[1]! });
    }
  }
  return out;
}

describe("练习引用门禁（正文 drill=\"<id>\" ↔ @hlw/core 注册表）", () => {
  it("正文引用的每个题组都在注册表里存在", () => {
    const missing = referencedDrills().filter((ref) => !(ref.id in DRILLS));
    expect(
      missing.map((ref) => `${ref.file} 引用了未登记的题组 "${ref.id}"`),
      `注册表现有题组：${Object.keys(DRILLS).join(", ")}\n` +
        "契约见 docs/topics/learning-path/drills.md §2（题组注册表在 packages/core/src/drills.ts）",
    ).toEqual([]);
  });

  it("守卫不得空转：正文里确实有题组引用", () => {
    const refs = referencedDrills();
    expect(refs.length, "没有任何正文引用题组时本门禁无意义").toBeGreaterThan(0);
  });

  it("注册表不得为空，且每一项都能自证 id", () => {
    const ids = Object.keys(DRILLS);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(DRILLS[id]!.id).toBe(id);
  });
});
