/**
 * 知识库内容聚合（构建期）。**不认识"分组"。**
 *
 * 职责只有一个：把 `gua/` 下「由知识页渲染」的篇目读完，筛出已上线篇目。
 * 分组、组名、组顺序、通关目标全部在 wiki-catalog.ts —— 调整分组不必碰本文件。
 *
 * **不读物理目录做任何判定**：扫描 `gua/` 全库，用 `kind` 决定由哪个渲染器承载。
 * 目录怎么摆只服务写作者，移动/改名不影响站点（见 docs/topics/learning-path/00-index.md）。
 *
 * 真源是 `gua/` Markdown（见 docs/topics/knowledge-model/content-map.md），本模块不持有内容副本。
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname, basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "../../data/scripts/frontmatter";

/**
 * 仓库根定位：从当前文件向上找同时含 `gua/`、`packages/data/` 与 `package.json` 的目录。
 *
 * 不能用固定 `../..` 层数——Astro 构建时该模块落在 dist/ 下，层数会变；
 * 也不能认任何具体子目录——内容目录可自由移动，认了就把它焊死。
 */
function findRepoRoot(start: string): string {
  let dir = start;
  for (let i = 0; i < 12; i++) {
    const isRoot =
      existsSync(join(dir, "gua")) &&
      existsSync(join(dir, "packages", "data")) &&
      existsSync(join(dir, "package.json"));
    if (isRoot) return dir;
    const parent = resolve(dir, "..");
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`无法定位仓库根（未找到同时含 gua/、packages/data/ 与 package.json 的目录），起点：${start}`);
}

const GUA_DIR = join(findRepoRoot(dirname(fileURLToPath(import.meta.url))), "gua");

/**
 * 有专用页面、**不**由知识页渲染的 `kind`。
 *
 * 其余 `kind` 一律由 `/wiki/[slug]` 通用页渲染（fail-open）：
 * 新出现的 kind 不会静默不上站；若它没有树归属，wiki-catalog 的 gate 会报错要求给出决策。
 * `kind` 的语义是"这篇长什么形状 → 用哪个渲染器"（见 docs/topics/knowledge-model/nodes-and-links.md）。
 */
export const KINDS_WITH_DEDICATED_PAGE = ["hexagram"];

export interface WikiArticle {
  slug: string;
  title: string;
  summary: string;
  cluster?: string;
  /** 显式声明的树分组键（可多个）；缺省时由 wiki-catalog 回落到 `cluster` */
  tree?: string[];
  /** 相对 `gua/` 的路径；**仅供报错定位，不参与任何判定** */
  path: string;
  /** 文件扩展名：'md'（走轻量自研渲染器）或 'mdx'（走 Astro MDX 组件集成） */
  ext: "md" | "mdx";
  order: number;
  kind?: string;
  /** 预计完成时间（分钟，含动手与消化）；见 docs/topics/learning-path/lesson-format.md */
  estimatedMinutes?: number;
  /** 难度：intro | advanced | applied，渲染为 ●◐○ */
  difficulty?: string;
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

/** 把 frontmatter 的 `tree` 归一为字符串数组：标量与行内数组都接受。 */
function normalizeTree(value: unknown): string[] | undefined {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return undefined;
}

function parseArticle(filePath: string, path: string): WikiArticle {
  const raw = readFileSync(filePath, "utf8");
  const { data, body } = parseFrontmatter(raw);
  const ext = (filePath.endsWith(".mdx") ? "mdx" : "md") as "md" | "mdx";
  const fallbackSlug = basename(filePath, ext === "mdx" ? ".mdx" : ".md");
  const meta = extractMeta(body, fallbackSlug);
  const str = (k: string, fb = "") => (typeof data[k] === "string" ? (data[k] as string) : fb);
  const minutes = Number(data.estimatedMinutes);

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
    tree: normalizeTree(data.tree),
    path,
    ext,
    order: Number(str("order", "999")),
    kind: data.kind ? (data.kind as string) : undefined,
    estimatedMinutes: Number.isFinite(minutes) && minutes > 0 ? minutes : undefined,
    difficulty: data.difficulty ? (data.difficulty as string) : undefined,
    published: Boolean(data.slug) && Boolean(data.kind),
    body: cleaned,
    sections: extractSections(cleaned),
  };
}

/**
 * 作者旁注文件的后缀：`<篇名>.教案.md`。
 *
 * 旁注存放该篇的教学目标、讲解动作与分语言素材表，与正文同级同目录。
 * 它是**写作工件，不是内容真源**：不渲染、不进左树、不出现在站上任何地方。
 *
 * 在扫描阶段就剔除，而不是靠「没写 slug+kind 所以 published=false」——
 * 后者是约定，谁补一次 frontmatter 就会把旁注推到线上。
 * 约定与守卫见 docs/topics/learning-path/lesson-format.md 与 wiki-content.test.ts。
 */
export const AUTHOR_NOTE_SUFFIX = ".教案.md";

export function isAuthorNote(name: string): boolean {
  return name.endsWith(AUTHOR_NOTE_SUFFIX);
}

/** 递归列出 `gua/` 下所有 .md 与 .mdx 的相对路径（POSIX 分隔符），剔除作者旁注。 */
function listMarkdown(dir: string, prefix = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return listMarkdown(join(dir, entry.name), rel);
    if (isAuthorNote(entry.name)) return [];
    return entry.name.endsWith(".md") || entry.name.endsWith(".mdx") ? [rel] : [];
  });
}

/**
 * 已上线的知识篇目（按 order 升序）。
 *
 * 上线门槛：frontmatter 声明了 `slug` + `kind`，且该 `kind` 不由专用页面承载。
 * 未声明者视为未就绪（README 等导航壳天然被排除），不生成页面——
 * 避免内容未按规范整理就先上线（见 docs/topics/knowledge-model/content-standards.md）。
 *
 * 「有没有篇目漏掉没被分组」是另一件事，由 wiki-catalog 的 gate 负责，
 * 不在本函数里抛错——读取与分组解耦。
 */
export function listWikiArticles(): WikiArticle[] {
  return listMarkdown(GUA_DIR)
    .map((path) => parseArticle(join(GUA_DIR, path), path))
    .filter((a) => a.published && a.kind && !KINDS_WITH_DEDICATED_PAGE.includes(a.kind))
    .sort((a, b) => a.order - b.order);
}

export function getWikiArticle(slug: string): WikiArticle | null {
  return listWikiArticles().find((a) => a.slug === slug) ?? null;
}
