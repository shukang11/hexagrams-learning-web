/**
 * 学习内容聚合（构建期）。
 *
 * 从 `gua/01_基础概念/` 读取概念类文章，解析 frontmatter → 供 /learn 与 /learn/[slug] 消费。
 * 真源是 `gua/` Markdown（见 docs/topics/knowledge-model/content-map.md），本模块不持有内容副本。
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname, basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "../../../../packages/data/scripts/frontmatter";

/**
 * 仓库根定位：从当前文件向上找同时含 `gua/01_基础概念/` 与 `package.json` 的目录。
 * 不能用固定 `../..` 层数——Astro 构建时该模块落在 dist/ 下，层数会变；
 * 也不能只找名为 `gua` 的目录——`apps/web/dist/pages/gua/` 会误命中。
 */
function findRepoRoot(start: string): string {
  let dir = start;
  for (let i = 0; i < 12; i++) {
    const concept = join(dir, "gua", "01_基础概念");
    const isRoot =
      existsSync(concept) &&
      readdirSync(concept).some((f) => f.endsWith(".md")) &&
      existsSync(join(dir, "packages", "data"));
    if (isRoot) return dir;
    const parent = resolve(dir, "..");
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`无法定位仓库根（未找到含 gua/01_基础概念 与 packages/data 的目录），起点：${start}`);
}

const CONCEPT_DIR = join(findRepoRoot(dirname(fileURLToPath(import.meta.url))), "gua", "01_基础概念");

export interface LearnArticle {
  slug: string;
  title: string;
  summary: string;
  cluster?: string;
  order: number;
  kind?: string;
  /** 是否已按规范就绪（有 frontmatter + slug + kind）；未就绪不生成页面 */
  published: boolean;
  body: string;
  sections: { id: string; title: string }[];
}

/** 从正文提取「一句话概述」（`> ...`）与正文第一个 `#` 标题。 */
function extractMeta(body: string, fallbackTitle: string): { title: string; summary: string } {
  const h1 = /^#\s+(.+)$/m.exec(body);
  const quote = /^>\s+(.+)$/m.exec(body);
  return {
    title: (h1?.[1] ?? fallbackTitle).trim(),
    summary: (quote?.[1] ?? "").trim(),
  };
}

/** 提取 `## 小节` 作为目录；跳过末尾的导航类小节。 */
function extractSections(body: string): { id: string; title: string }[] {
  const out: { id: string; title: string }[] = [];
  for (const m of body.matchAll(/^##\s+(.+)$/gm)) {
    const title = m[1].trim();
    if (title === "下一站") continue;
    out.push({ id: slugify(title), title });
  }
  return out;
}

/** 中文标题 → 锚点 id（保留汉字，其余转 `-`）。 */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{Script=Han}\w]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

function parseArticle(filePath: string): LearnArticle {
  const raw = readFileSync(filePath, "utf8");
  const { data, body } = parseFrontmatter(raw);
  const fallbackSlug = basename(filePath, ".md");
  const meta = extractMeta(body, fallbackSlug);
  const str = (k: string, fb = "") => (typeof data[k] === "string" ? (data[k] as string) : fb);

  // 去掉正文开头的 `# 标题` 与「向上」导航行（页面自行渲染标题）
  // 并去掉「一句话概述」引用行（已由页面以 article-lead 渲染，避免重复）
  const cleaned = body
    .replace(/^#\s+.+\n/, "")
    .replace(/^\*\*向上\*\*.*$/gm, "")
    .replace(/^>\s+.+$/m, "")
    .trim();

  return {
    slug: str("slug", fallbackSlug),
    title: str("title", meta.title),
    summary: meta.summary,
    cluster: data.cluster ? (data.cluster as string) : undefined,
    order: Number(str("order", "999")),
    kind: data.kind ? (data.kind as string) : undefined,
    published: Boolean(data.slug) && Boolean(data.kind),
    body: cleaned,
    sections: extractSections(cleaned),
  };
}

/**
 * 已上线的概念类文章（按 order 升序）。
 *
 * 上线门槛：必须有 frontmatter 且声明 `slug` + `kind`。
 * 未声明者视为未就绪（README 等导航壳天然被排除），不生成页面——
 * 避免内容未按规范整理就先上线（见 docs/topics/knowledge-model/content-standards.md）。
 */
export function listLearnArticles(): LearnArticle[] {
  return readdirSync(CONCEPT_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => join(CONCEPT_DIR, f))
    .map(parseArticle)
    .filter((a) => a.published)
    .sort((a, b) => a.order - b.order);
}

export function getLearnArticle(slug: string): LearnArticle | null {
  return listLearnArticles().find((a) => a.slug === slug) ?? null;
}
