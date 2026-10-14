#!/usr/bin/env bun
/**
 * from-gua — 从 Markdown 真源 `gua/` 解析生成站点数据 JSON（构建期产物）。
 *
 * 契约见 docs/topics/knowledge-model/data-pipeline.md
 * 决策见 .agents/notes/implemented/2026-08-31-md-data-architecture.md
 *
 * 职责：
 *   1. 遍历 64 卦与 8 卦卡片（优先支持 gua/01_周易本体/六十四卦/*.md 与 gua/01_周易本体/八卦/*.md）。
 *   2. 解析 frontmatter（若有）或回退解析正文表格/经文。
 *   3. 校验（cluster 枚举、slug 冲突、id 缺失、依赖指向等）。
 *   3. 生成：
 *        packages/data/generated/hexagrams.generated.json   全量 64 卦详情
 *        packages/data/generated/hexagrams.summary.generated.json     薄索引（可进 bundle）
 *        packages/data/generated/detail/{id}.generated.json  单卦按需文件（id=1..64，公开静态资产数据源）
 *        packages/data/generated/trigrams.generated.json     八卦象意 8 条（薄，可进 bundle）
 *   4. size gate：全量 + 单卦双阈值，超过阈值告警/失败。
 *
 * 运行：bun run scripts/from-gua.ts
 */

import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "./frontmatter";

/** CLI 可选参数 */
const SIZE_LIMIT_MB = Number(process.env.FROM_GUA_SIZE_LIMIT_MB ?? 1); // size gate 默认 1MB
const SINGLE_LIMIT_KB = Number(process.env.FROM_GUA_SINGLE_LIMIT_KB ?? 256); // 单卦文件默认 256KB
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", ".."); // 包内向上到仓库根

function findHexagramsDir(root: string): string {
  const dir = join(root, "gua", "01_周易本体", "六十四卦");
  if (!existsSync(dir)) {
    throw new Error(`64卦真源目录不存在: ${dir}`);
  }
  return dir;
}

function findTrigramsDir(root: string): string {
  const dir = join(root, "gua", "01_周易本体", "八卦");
  if (!existsSync(dir)) {
    throw new Error(`八卦真源目录不存在: ${dir}`);
  }
  return dir;
}

const GUA_64_DIR = findHexagramsDir(ROOT);
const GUA_BI_DIR = findTrigramsDir(ROOT);
const OUT_DIR = join(ROOT, "packages", "data", "generated");

/** 64 卦（文王卦序）基准：id / 卦名 / 拼音 slug。源自 hexagrams.json（待 frontmatter 阶段收敛唯一性）。 */
const HEXAGRAM_SEQ: { id: number; name: string; slug: string }[] = [
  { id: 1, name: "乾", slug: "01-qian" }, { id: 2, name: "坤", slug: "02-kun" },
  { id: 3, name: "屯", slug: "03-zhun" }, { id: 4, name: "蒙", slug: "04-meng" },
  { id: 5, name: "需", slug: "05-xu" }, { id: 6, name: "讼", slug: "06-song" },
  { id: 7, name: "师", slug: "07-shi" }, { id: 8, name: "比", slug: "08-bi" },
  { id: 9, name: "小畜", slug: "09-xiaoxu" }, { id: 10, name: "履", slug: "10-lv" },
  { id: 11, name: "泰", slug: "11-tai" }, { id: 12, name: "否", slug: "12-pi" },
  { id: 13, name: "同人", slug: "13-tongren" }, { id: 14, name: "大有", slug: "14-dayou" },
  { id: 15, name: "谦", slug: "15-qian" }, { id: 16, name: "豫", slug: "16-yu" },
  { id: 17, name: "随", slug: "17-sui" }, { id: 18, name: "蛊", slug: "18-gu" },
  { id: 19, name: "临", slug: "19-lin" }, { id: 20, name: "观", slug: "20-guan" },
  { id: 21, name: "噬嗑", slug: "21-shike" }, { id: 22, name: "贲", slug: "22-bi" },
  { id: 23, name: "剥", slug: "23-bo" }, { id: 24, name: "复", slug: "24-fu" },
  { id: 25, name: "无妄", slug: "25-wangwu" }, { id: 26, name: "大畜", slug: "26-daxu" },
  { id: 27, name: "颐", slug: "27-yi" }, { id: 28, name: "大过", slug: "28-daguo" },
  { id: 29, name: "坎", slug: "29-kan" }, { id: 30, name: "离", slug: "30-li" },
  { id: 31, name: "咸", slug: "31-xian" }, { id: 32, name: "恒", slug: "32-heng" },
  { id: 33, name: "遁", slug: "33-dun" }, { id: 34, name: "大壮", slug: "34-dazhuang" },
  { id: 35, name: "晋", slug: "35-jin" }, { id: 36, name: "明夷", slug: "36-mingyi" },
  { id: 37, name: "家人", slug: "37-jiaren" }, { id: 38, name: "睽", slug: "38-kui" },
  { id: 39, name: "蹇", slug: "39-jian" }, { id: 40, name: "解", slug: "40-xie" },
  { id: 41, name: "损", slug: "41-sun" }, { id: 42, name: "益", slug: "42-yi" },
  { id: 43, name: "夬", slug: "43-guai" }, { id: 44, name: "姤", slug: "44-gou" },
  { id: 45, name: "萃", slug: "45-cui" }, { id: 46, name: "升", slug: "46-sheng" },
  { id: 47, name: "困", slug: "47-kun" }, { id: 48, name: "井", slug: "48-jing" },
  { id: 49, name: "革", slug: "49-ge" }, { id: 50, name: "鼎", slug: "50-ding" },
  { id: 51, name: "震", slug: "51-zhen" }, { id: 52, name: "艮", slug: "52-gen" },
  { id: 53, name: "渐", slug: "53-jian" }, { id: 54, name: "归妹", slug: "54-guimei" },
  { id: 55, name: "丰", slug: "55-feng" }, { id: 56, name: "旅", slug: "56-lv" },
  { id: 57, name: "巽", slug: "57-xun" }, { id: 58, name: "兑", slug: "58-dui" },
  { id: 59, name: "涣", slug: "59-huan" }, { id: 60, name: "节", slug: "60-jie" },
  { id: 61, name: "中孚", slug: "61-zhongfu" }, { id: 62, name: "小过", slug: "62-xiaoguo" },
  { id: 63, name: "既济", slug: "63-jiji" }, { id: 64, name: "未济", slug: "64-weiji" },
];

/** cluster 合法枚举（来自 docs knowledge-model clusters.md） */
const VALID_CLUSTERS = new Set(["philosophy", "symbol", "space-time", "text", "application", "practice"]);

/**
 * kind 类型登记表（来自 docs knowledge-model nodes-and-links.md）。
 * 每类登记「专有字段集」与「推荐小节集」；写在类型定义处而非每篇 frontmatter，
 * 避免同一约束在数十篇中重复维护。
 */
interface KindSpec {
  /** 该类文章特有的 frontmatter 字段（机器读） */
  fields?: string[];
  /** 推荐小节名（人与渲染器读）；推荐不是强制，同类可加自由小节 */
  sections?: string[];
}

const KINDS: Record<string, KindSpec> = {
  concept: {
    sections: ["核心定义", "应用要点", "常见误区", "简短示例"],
  },
  trigram: {
    fields: ["nature", "wuxing", "direction", "family", "yaoxing"],
    sections: ["卦象信息", "核心象义", "类象扩展", "应用提示", "常见误区", "简短示例"],
  },
  hexagram: {
    fields: ["id", "upperTrigram", "lowerTrigram", "guaci", "yaoci"],
    sections: ["卦辞", "爻辞", "彖传", "象传", "卦义要点", "象义扩展", "断卦提示", "常见误区", "简短示例"],
  },
  method: {
    sections: ["方法概览", "流程", "选用建议", "常见误区"],
  },
};

// ---------- 文本工具 ---------- //

/** 从文件名提取卦序号，如 `01_乾.md` → 1；非卦文件返回 null。 */
function seqFromFilename(name: string): number | null {
  const m = /^(\d{1,3})_/.exec(name);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 64 ? n : null;
}

/** 把正文按 `## 小节` 切分成 { 小节名: 内容 }（含标题行后的文本）。 */
function splitSections(body: string): Map<string, string> {
  const map = new Map<string, string>();
  const lines = body.split(/\r?\n/);
  let current = "";
  let buf: string[] = [];
  for (const line of lines) {
    const h = /^##\s+(.+)$/.exec(line);
    const isHr = /^---+\s*$/.test(line.trim());
    if (h) {
      if (current) map.set(current, buf.join("\n").trim());
      current = h[1].trim();
      buf = [];
    } else if (!isHr) {
      buf.push(line);
    }
  }
  if (current) map.set(current, buf.join("\n").trim());
  return map;
}

/** 从 `## 卦象信息` 表格提取 { 卦序, 上卦, 下卦, 五行, 关键词 } */
function parseInfoTable(section: string): { seq?: number; upper?: string; lower?: string; wuxing?: string; keywords?: string[] } {
  const out: { seq?: number; upper?: string; lower?: string; wuxing?: string; keywords?: string[] } = {};
  for (const line of section.split(/\r?\n/)) {
    const t = /^\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|/.exec(line);
    if (!t) continue;
    const [, k, v] = t;
    const key = k.trim();
    const val = v.trim().replace(/[☰☱☲☳☴☵☶☷]/g, "").trim();
    if (key === "卦序") out.seq = Number(val);
    else if (key === "上卦") out.upper = val;
    else if (key === "下卦") out.lower = val;
    else if (key === "五行") out.wuxing = val;
    else if (key === "关键词") out.keywords = val.split(/[、，,]/).map((s) => s.trim()).filter(Boolean);
  }
  return out;
}

/** 从 `## 经文` 提取 { guaci, yaoci }：`**卦辞**：…` / `**爻辞**：` 后列表 */
function parseJingwen(section: string): { guaci: string; yaoci: string[] } {
  let guaci = "";
  let yaoci: string[] = [];
  const mGuaci = /\*\*卦辞\*\*\s*[:：]\s*([^\n]+)/.exec(section);
  if (mGuaci) guaci = mGuaci[1].trim();
  const mYaociBlock = /\*\*爻辞\*\*\s*[:：]\s*\n([\s\S]*)/.exec(section);
  if (mYaociBlock) {
    yaoci = mYaociBlock[1]
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-*]\s+/, "").trim())
      .filter((s) => s.length > 0 && !s.startsWith("#") && !s.startsWith("|"));
  }
  return { guaci, yaoci };
}

/** 小节「列表项」→ 字符串数组 */
function linesList(section: string): string[] {
  return section
    .split(/\r?\n/)
    .map((s) => s.replace(/^[-*]\s+/, "").trim())
    .filter((s) => s.length > 0 && !s.startsWith("#") && !s.startsWith("|"));
}

/** 去掉 Obsidian `[[链接|显示]]` 与 `**向上**` 导航行等装饰 */
function cleanNav(raw: string): string {
  return raw.replace(/\*\*向上\*\*.*/g, "").trim();
}

// ---------- 八卦象意解析 ---------- //

interface TrigramRaw {
  name: string;
  nature: string;
  wuxing: string;
  direction: string;
  family: string;
  yaoxing: string;
  symbols: string[];
  categories: Record<string, string>;
}

/** 八卦「卦象信息」表：键为 卦象/自然/五行/方位（后天）/家人/爻性 */
function parseTrigramInfo(section: string): { nature?: string; wuxing?: string; direction?: string; family?: string; yaoxing?: string } {
  const out: { nature?: string; wuxing?: string; direction?: string; family?: string; yaoxing?: string } = {};
  for (const line of section.split(/\r?\n/)) {
    const t = /^\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|/.exec(line);
    if (!t) continue;
    const key = t[1].trim();
    const val = t[2].trim().replace(/[☰☱☲☳☴☵☶☷]/g, "").trim();
    if (key === "自然") out.nature = val;
    else if (key === "五行") out.wuxing = val;
    else if (key === "方位（后天）") out.direction = val;
    else if (key === "家人") out.family = val;
    else if (key === "爻性") out.yaoxing = val;
  }
  return out;
}

/** 「类象扩展」：`- 键：值` 行 → Record */
function parseCategories(section: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of section.split(/\r?\n/)) {
    const m = /^[-*]\s*([^:：]+)\s*[:：]\s*(.+)$/.exec(line.trim());
    if (m) out[m[1].trim()] = m[2].trim();
  }
  return out;
}

function parseTrigramFile(filePath: string): TrigramRaw {
  const raw = readFileSync(filePath, "utf8");
  const { body } = parseFrontmatter(raw);
  const sections = splitSections(body);
  const info = parseTrigramInfo(sections.get("卦象信息") ?? "");
  return {
    name: basename(filePath, ".md"),
    nature: info.nature ?? "",
    wuxing: info.wuxing ?? "",
    direction: info.direction ?? "",
    family: info.family ?? "",
    yaoxing: info.yaoxing ?? "",
    symbols: linesList(sections.get("核心象义") ?? ""),
    categories: parseCategories(sections.get("类象扩展") ?? "")
  };
}

// ---------- 主流程 ---------- //

interface ParsedHexagram {
  id: number;
  slug: string;
  name: string;
  seq: number;
  upperTrigram: string;
  lowerTrigram: string;
  wuxing: string;
  keywords: string[];
  guaci: string;
  yaoci: string[];
  tuan?: string;
  xiang?: string;
  essence?: string[];
  symbolism?: string[];
  divinationNote?: string[];
  misconceptions?: string[];
  examples?: string[];
  cluster?: string;
  dependsOn?: string[];
  relatedTo?: string[];
  notes?: string;
}

function parseHexagramFile(filePath: string, seq: number, base: { name: string; slug: string }): ParsedHexagram {
  const raw = readFileSync(filePath, "utf8");
  const { data, body } = parseFrontmatter(raw);
  const sections = splitSections(body);

  const info = parseInfoTable(sections.get("卦象信息") ?? "");
  const jw = parseJingwen(sections.get("经文") ?? "");

  const str = (k: string, fallback = ""): string => (typeof data[k] === "string" ? (data[k] as string) : fallback);
  const arr = (k: string, fb: string[]): string[] => (Array.isArray(data[k]) ? (data[k] as string[]) : fb);

  return {
    id: Number(str("id", String(seq))),
    slug: str("slug", base.slug),
    name: str("name", base.name),
    seq,
    upperTrigram: str("upperTrigram", info.upper ?? ""),
    lowerTrigram: str("lowerTrigram", info.lower ?? ""),
    wuxing: str("wuxing", info.wuxing ?? ""),
    keywords: arr("keywords", info.keywords ?? []),
    guaci: str("guaci", jw.guaci),
    yaoci: jw.yaoci,
    tuan: str("tuan", cleanNav(sections.get("彖传") ?? "")),
    xiang: cleanNav(sections.get("象传") ?? ""),
    essence: linesList(sections.get("卦义要点") ?? ""),
    symbolism: linesList(sections.get("象义扩展") ?? ""),
    divinationNote: linesList(sections.get("断卦提示") ?? ""),
    misconceptions: linesList(sections.get("常见误区") ?? ""),
    examples: linesList(sections.get("简短示例") ?? ""),
    cluster: data.cluster ? (data.cluster as string) : undefined,
    dependsOn: Array.isArray(data.dependsOn) ? (data.dependsOn as string[]) : undefined,
    relatedTo: Array.isArray(data.relatedTo) ? (data.relatedTo as string[]) : undefined,
    notes: data.notes ? (data.notes as string) : undefined,
  };
}

function validate(items: ParsedHexagram[]): string[] {
  const errors: string[] = [];
  const seenId = new Set<number>();
  const slugToId = new Map<string, number>();
  for (const h of items) {
    if (seenId.has(h.id)) errors.push(`id 冲突: ${h.id} (${h.name})`);
    seenId.add(h.id);
    const prev = slugToId.get(h.slug);
    if (prev) errors.push(`slug 冲突: "${h.slug}" 同时用于 id=${prev} 与 id=${h.id}`);
    else slugToId.set(h.slug, h.id);
    if (!h.upperTrigram || !h.lowerTrigram) errors.push(`${h.name}: 缺上下卦`);
    if (!h.guaci) errors.push(`${h.name}: 缺卦辞`);
    if (h.yaoci.length === 0) errors.push(`${h.name}: 缺爻辞`);
    if (h.cluster && !VALID_CLUSTERS.has(h.cluster)) errors.push(`${h.name}: 非法 cluster "${h.cluster}"`);
    if (h.dependsOn) for (const d of h.dependsOn) if (!/\.md$/.test(d)) errors.push(`${h.name}: dependsOn 目标非 .md → ${d}`);
  }
  return errors;
}

function main() {
  const warnings: string[] = [];

  // 只处理 64 卦目录（基础概念/八卦作后续扩展）
  const files = readdirSync(GUA_64_DIR).filter((f) => f.endsWith(".md") && /^\d{2}_/.test(f));
  const items: ParsedHexagram[] = [];

  const names = new Map(HEXAGRAM_SEQ.map((h) => [h.id, h]));
  for (const f of files) {
    const seq = seqFromFilename(f);
    if (seq == null) continue;
    const base = names.get(seq);
    if (!base) {
      warnings.push(`未知卦序文件: ${f}（忽略）`);
      continue;
    }
    items.push(parseHexagramFile(join(GUA_64_DIR, f), seq, { name: base.name, slug: base.slug }));
  }

  // 完整性：缺哪些卦
  const have = new Set(items.map((h) => h.id));
  const missing = HEXAGRAM_SEQ.filter((h) => !have.has(h.id));
  if (missing.length) warnings.push(`缺失卦文件: ${missing.map((m) => `${m.id}_${m.name}`).join(", ")}`);

  // 校验
  const errors = validate(items);
  errors.forEach((e) => console.error(`[ERROR] ${e}`));
  warnings.forEach((w) => console.warn(`[WARN] ${w}`));
  if (errors.length) {
    console.error(`from-gua: 校验失败（${errors.length} 项）。请修复后重跑。`);
    process.exit(1);
  }

  // 生成细节 JSON（含全字段合并且按文王卦序排序）
  items.sort((a, b) => a.id - b.id);
  const detail = items.map(({ seq, ...rest }) => rest);

  // summary：薄索引（可进 bundle 的字段）
  const summary = detail.map(({ id, slug, name, upperTrigram, lowerTrigram, keywords }) => ({
    id, slug, name, upperTrigram, lowerTrigram, keywords,
  }));

  mkdirSync(OUT_DIR, { recursive: true });
  const detailPath = join(OUT_DIR, "hexagrams.generated.json");
  const summaryPath = join(OUT_DIR, "hexagrams.summary.generated.json");
  writeFileSync(detailPath, JSON.stringify(detail, null, 2) + "\n", "utf8");
  writeFileSync(summaryPath, JSON.stringify(summary, null, 2) + "\n", "utf8");

  // 八卦象意：gua/01_周易本体/八卦/*.md → trigrams.generated.json（薄数据，客户端可进 bundle）
  const trigramFiles = readdirSync(GUA_BI_DIR).filter((f) => f.endsWith(".md") && f !== "README.md");
  const trigrams = trigramFiles.map((f) => parseTrigramFile(join(GUA_BI_DIR, f)));
  const EXPECTED_TRIGRAMS = ["乾", "坤", "震", "巽", "坎", "离", "艮", "兑"];
  const haveTri = new Set(trigrams.map((t) => t.name));
  const missingTri = EXPECTED_TRIGRAMS.filter((n) => !haveTri.has(n));
  if (missingTri.length) {
    console.error(`from-gua: 八卦文件缺失: ${missingTri.join(", ")}`);
    process.exit(1);
  }
  const weakTri = trigrams.filter((t) => t.symbols.length === 0 || Object.keys(t.categories).length === 0);
  if (weakTri.length) {
    console.error(`from-gua: 八卦数据不完整（需“核心象义”与“类象扩展”）: ${weakTri.map((t) => t.name).join(", ")}`);
    process.exit(1);
  }
  const trigramPath = join(OUT_DIR, "trigrams.generated.json");
  writeFileSync(trigramPath, JSON.stringify(trigrams, null, 2) + "\n", "utf8");

  // size gate
  const detailBytes = statSync(detailPath).size;
  const limitBytes = Math.round(SIZE_LIMIT_MB * 1024 * 1024);
  console.log(`from-gua: 生成 ${items.length} 卦 → detail ${(detailBytes / 1024).toFixed(1)}KB, summary ${(statSync(summaryPath).size / 1024).toFixed(1)}KB, trigrams ${(statSync(trigramPath).size / 1024).toFixed(1)}KB`);
  if (detailBytes > limitBytes) {
    console.error(`from-gua: size gate 失败 — detail ${(detailBytes / 1024 / 1024).toFixed(2)}MB 超过 ${SIZE_LIMIT_MB}MB 阈值。`);
    process.exit(1);
  }

  // 单卦按需文件：detail/{id}.generated.json（id = 分享协议规范键 1..64，返回体含 slug）
  const DETAIL_DIR = join(OUT_DIR, "detail");
  mkdirSync(DETAIL_DIR, { recursive: true });
  const singleLimitBytes = Math.round(SINGLE_LIMIT_KB * 1024);
  let maxSingle = 0;
  for (const h of detail) {
    const filePath = join(DETAIL_DIR, `${h.id}.generated.json`);
    writeFileSync(filePath, JSON.stringify(h, null, 2) + "\n", "utf8");
    const bytes = statSync(filePath).size;
    if (bytes > maxSingle) maxSingle = bytes;
    if (bytes > singleLimitBytes) {
      console.error(`from-gua: 单卦 size gate 失败 — ${h.id}_${h.name} ${(bytes / 1024).toFixed(1)}KB 超过 ${SINGLE_LIMIT_KB}KB 阈值。`);
      process.exit(1);
    }
  }
  console.log(`from-gua: 单卦文件 ${detail.length}/64，最大 ${(maxSingle / 1024).toFixed(1)}KB（gate ${SINGLE_LIMIT_KB}KB）`);
  console.log(`from-gua: OK（${items.length}/64 卦，size gate 通过）`);
}

main();
