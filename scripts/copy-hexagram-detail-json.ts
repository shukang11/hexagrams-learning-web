/**
 * 构建前：将 packages/data 生成的单卦详情复制到 apps/web public，
 * 供浏览器按需 fetch `/data/hexagrams/{id}.json`（与 Astro 站契约一致）。
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(repoRoot, "packages", "data", "generated", "detail");
const destDir = join(repoRoot, "apps", "web", "public", "data", "hexagrams");

mkdirSync(destDir, { recursive: true });

for (let id = 1; id <= 64; id++) {
  const src = join(srcDir, `${id}.generated.json`);
  const dest = join(destDir, `${id}.json`);
  if (!existsSync(src)) {
    throw new Error(`缺少生成物：${src}（请先 bun run --cwd packages/data gen）`);
  }
  copyFileSync(src, dest);
}

console.log(`已复制 64 个单卦 JSON → apps/web/public/data/hexagrams/`);
