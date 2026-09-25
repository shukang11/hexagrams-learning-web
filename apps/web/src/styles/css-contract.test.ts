import { readFileSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import { describe, expect, it } from "bun:test";

/**
 * 生产端 CSS 契约门禁 —— 把 DESIGN.md §1.2 / §2.3 / §3.1 与 apps/web/AGENTS.md 的
 * 样式约定，从「散文规则」固化为机器可校验的断言。
 *
 * 为什么需要它：apps/web 此前发生过三类静默失效，`bun test` 与 `bun run check` 全绿，
 * 却在浏览器里成片失效（详见 .agents/notes/proposed/2026-09-25-web-style-contract-gap.md）：
 *
 *   1. **类名无定义**：Card/Button/Badge 输出 `sa-card`/`sa-btn--primary`/`sa-badge--moving`，
 *      但 apps/web 从未定义这些类，于是全站卡片、按钮、徽章都是裸元素。
 *   2. **token 名写错**：页面消费 `--sa-text-muted` 等 15 个从未定义的名字，
 *      `var()` 无 fallback 时整条声明作废（字号回落继承、动效归零、高亮失效）。
 *   3. **声明语法破损**：`var(--sa-accent-soft))` 多一个右括号，整条声明被丢弃。
 *
 * 本测试逐个源码文件重算这三项，任何一处回潮都会失败。
 */

const srcDir = join(import.meta.dir, "..");
const repoRoot = join(srcDir, "..", "..", "..");

/** 递归收集源码；跳过测试自身与 node_modules。 */
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

const allFiles = walk(srcDir);
const styleFiles = allFiles.filter(
  (f) => [".astro", ".css"].includes(extname(f)) && !f.endsWith(".test.ts"),
);
const templateFiles = allFiles.filter((f) => [".astro", ".ts"].includes(extname(f)) && !f.endsWith(".test.ts"));

const rel = (p: string) => p.replace(srcDir, "src").replace(/\\/g, "/");

/** .astro 取 <style> 块，.css 取全文。 */
function styleText(file: string): string {
  const raw = readFileSync(file, "utf8");
  if (file.endsWith(".css")) return raw;
  return [...raw.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
}

const styles = new Map(styleFiles.map((f) => [f, styleText(f)]));

/** 全仓库定义过的自定义属性名（CSS 声明、行内 style、JS setProperty 都算）。 */
const definedProps = new Set<string>();
for (const [file, css] of styles) {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of noComments.matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:/gm)) definedProps.add(m[1]);
  for (const m of readFileSync(file, "utf8").matchAll(/style="[^"]*?(--[\w-]+)\s*:/g)) definedProps.add(m[1]);
}
for (const file of templateFiles.filter((f) => f.endsWith(".ts"))) {
  for (const m of readFileSync(file, "utf8").matchAll(/setProperty\(\s*["'](--[\w-]+)["']/g)) {
    definedProps.add(m[1]);
  }
}

/** 全仓库定义过的 class 名。 */
const definedClasses = new Set<string>();
for (const css of styles.values()) {
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
    definedClasses.add(m[1]);
  }
}

/**
 * JS 钩子类名豁免约定：以 `js-` 前缀命名、且只作 querySelector/classList 锚点、
 * 不承载任何视觉语义。例如 `js-meta-pill`、`js-sample-tag`。
 * 新增豁免必须在类名上带 `js-` 前缀，不允许在此列表里堆业务类名。
 */
const JS_HOOK_PREFIX = /^js-/;

/**
 * 已立项但未修的缺口：**唯一**允许「用了但无定义」的类名清单。
 *
 * 当前为空 —— `/result` 半迁移原型页已按 docs/architecture.md §3 主链路整体重建
 * （模板与 `<script>` 对齐、六爻排盘随起卦变化、无 alert/原型死链），
 * 原有的 10 个无定义类名已随重建补上样式或改名。
 *
 * 注意：该清单是临时登记，**不是永久豁免**。新增条目必须在
 * .agents/notes/ 有对应的立项记录，并在下一条自检里保持「在用」状态。
 */
const KNOWN_UNSTYLED = new Set<string>([]);

/** 把源码里的 `${ ... }` 插值挖空（含嵌套花括号与内部引号），使 class="..." 变成静态可解析。 */
function blankInterpolations(source: string): string {
  let out = "";
  for (let i = 0; i < source.length; i++) {
    if (source[i] === "$" && source[i + 1] === "{") {
      let depth = 1;
      let j = i + 2;
      let quote: string | null = null;
      for (; j < source.length && depth > 0; j++) {
        const ch = source[j]!;
        if (quote) {
          if (ch === "\\") j++;
          else if (ch === quote) quote = null;
          continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") quote = ch;
        else if (ch === "{") depth++;
        else if (ch === "}") depth--;
      }
      out += " ";
      i = j - 1;
      continue;
    }
    out += source[i];
  }
  return out;
}

/** 从模板/脚本中提取被使用的 class 名。 */
function usedClasses(source: string): Set<string> {
  const found = new Set<string>();
  const add = (value: string) => {
    for (const token of value.split(/\s+/)) if (/^-?[_a-zA-Z][\w-]*$/.test(token)) found.add(token);
  };
  const blanked = blankInterpolations(source);

  for (const m of blanked.matchAll(/class="([^"]*)"/g)) add(m[1]);
  for (const m of source.matchAll(/class:list=\{\[([\s\S]*?)\]\}/g)) {
    for (const lit of m[1].matchAll(/"([^"]*)"/g)) add(lit[1]);
  }
  for (const m of source.matchAll(
    /(?:classList\.(?:add|remove|toggle)|querySelector|querySelectorAll|getElementsByClassName)\(\s*["']\.?([\w-]+)["']/g,
  )) {
    found.add(m[1]);
  }
  return found;
}

const usedByFile = new Map<string, Set<string>>();
for (const file of templateFiles) {
  const used = usedClasses(readFileSync(file, "utf8"));
  if (used.size) usedByFile.set(file, used);
}

/**
 * 硬编码颜色的已知豁免：`start.astro` 的三枚铜钱是全站唯一刻意保留的写实拟物，
 * 其金属高光/阴面需要**非语义的明暗阶**（不能被主题翻转），由 owner 裁决保留。
 *
 * 豁免按「文件 + 选择器块」精确登记（不是全局放行）：
 * 铜钱块之外的任何新增硬编码仍会被拦下。
 * 背景：.agents/notes/proposed/2026-09-25-web-style-contract-gap.md（已落地修复第 8 条）。
 */
const HARDCODED_COLOR_EXEMPT_BLOCKS: { file: string; selector: RegExp }[] = [
  { file: "src/pages/start.astro", selector: /\.coin-(?:item|inner|char|hole|face|edge)\b/ },
];

/** 该硬编码色是否落在已登记的豁免选择器块内。`offset` 为该色值在 `css` 中的确切位置。 */
function isExemptHardcodedColor(relFile: string, css: string, offset: number): boolean {
  const rules = HARDCODED_COLOR_EXEMPT_BLOCKS.filter((e) => e.file === relFile);
  if (!rules.length) return false;
  // 定位该色值所在声明块的选择器头：块起始 `{` 与前一个 `}`（或文本开头）之间即选择器。
  const head = css.slice(0, offset);
  const openBrace = head.lastIndexOf("{");
  const prevClose = head.lastIndexOf("}");
  // 该 hex 必须处于某条声明内部才能归属选择器；否则交给调用方报错。
  if (openBrace === -1 || openBrace < prevClose) return false;
  const selector = head.slice(prevClose + 1, openBrace);
  return rules.some((e) => e.selector.test(selector));
}

/** 每一行起始字符的下标（用于把字符偏移换算成行号与行文本）。 */
function lineStartOffsets(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === "\n") starts.push(i + 1);
  return starts;
}

/** 由行起始表二分定位偏移量所在行号（1-based）。 */
function lineOf(starts: number[], offset: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (starts[mid]! <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

describe("生产端 CSS 契约（DESIGN.md §1.2 / §2.3 / §3.1）", () => {
  it("不存在「使用了但全仓库未定义且无 fallback」的自定义属性", () => {
    const offenders: string[] = [];
    for (const [file, css] of styles) {
      const lines = css.replace(/\r\n/g, "\n").split("\n");
      lines.forEach((line, idx) => {
        for (const m of line.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) {
          if (m[2]) continue; // 显式 fallback 允许（但见下一条断言）
          if (definedProps.has(m[1])) continue;
          offenders.push(`${rel(file)}:${idx + 1}  ${m[1]}`);
        }
      });
    }
    expect(offenders, `未定义且无 fallback 的 token：\n${offenders.join("\n")}`).toEqual([]);
  });

  it("不存在「使用了但没有 CSS 定义」的 class（js- 前缀 JS 钩子与已知缺口除外）", () => {
    const offenders: string[] = [];
    for (const [file, used] of usedByFile) {
      for (const cls of [...used].sort()) {
        if (definedClasses.has(cls) || JS_HOOK_PREFIX.test(cls) || KNOWN_UNSTYLED.has(cls)) continue;
        offenders.push(`${rel(file)}  .${cls}`);
      }
    }
    expect(
      offenders,
      `使用了但无定义的 class（应为它补样式，或把纯 JS 钩子改名为 js-* 前缀）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("已知缺口清单没有变成陈货（result.astro 重建后必须清空）", () => {
    const stillUsed = new Set<string>();
    for (const used of usedByFile.values()) for (const cls of used) if (KNOWN_UNSTYLED.has(cls)) stillUsed.add(cls);
    expect(
      [...KNOWN_UNSTYLED].filter((cls) => !stillUsed.has(cls)).sort(),
      "这些类名已不再被使用，请从 KNOWN_UNSTYLED 中移除",
    ).toEqual([]);
  });

  it("页面不存在 alert() 与内联事件处理器（文案与交互必须走 §4 / addEventListener）", () => {
    const offenders: string[] = [];
    for (const file of templateFiles) {
      const raw = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
      // 剔除注释（源码注释里提到 alert/onclick 属文档说明，不是可执行代码）
      const stripped = raw
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(^|[^:])\/\/[^\n]*/g, "$1")
        .replace(/<!--[\s\S]*?-->/g, "");
      stripped.split("\n").forEach((line, idx) => {
        if (/\balert\s*\(/.test(line)) offenders.push(`${rel(file)}:${idx + 1}  alert() 阻塞式弹窗`);
        if (/\son(?:click|change|input|submit|load)=/.test(line)) {
          offenders.push(`${rel(file)}:${idx + 1}  内联事件处理器`);
        }
      });
    }
    expect(offenders, `以下位置需改为 toast 提示与 addEventListener：\n${offenders.join("\n")}`).toEqual([]);
  });

  it("页面样式不硬编码十六进制颜色（DESIGN.md §1.2 一律用 var()）", () => {
    const offenders: string[] = [];
    for (const [file, css] of styles) {
      // 真源文件豁免：令牌就在这里定义，色值本身必须写死。
      if (file.endsWith("tokens.css")) continue;
      const relFile = rel(file).replace(/\\/g, "/");
      const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
      const lineStarts = lineStartOffsets(noComments);

      for (const m of noComments.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
        const offset = m.index;
        const lineNo = lineOf(lineStarts, offset);
        const line = noComments.slice(lineStarts[lineNo - 1], lineStarts[lineNo] ?? noComments.length);
        // 只拦颜色上下文（color/background/border/fill/stroke/shadow 等），
        // 不拦 % 宽度、z-index 等非颜色数字。
        if (!/(?:color|background|border|outline|fill|stroke|shadow|gradient|caret|accent)/i.test(line)) continue;
        if (isExemptHardcodedColor(relFile, noComments, offset)) continue;
        offenders.push(`${relFile}:${lineNo}  ${m[0]}  ← 请改用 var(--sa-*)/var(--theme-*)`);
      }
    }
    expect(
      offenders,
      `硬编码颜色（暗色主题下不会翻转，无法反色适配）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("不存在括号不平衡的 CSS 声明（防止 var(--x)) 之类静默丢弃整条声明）", () => {
    const offenders: string[] = [];
    for (const [file, css] of styles) {
      const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
      // 只按 ; { } 切分，保留跨行的值；据此得到「单条声明」片段。
      for (const fragment of noComments.split(/[;{}]/)) {
        if (!/^\s*[-_a-zA-Z][\w-]*\s*:/.test(fragment)) continue;
        const open = (fragment.match(/\(/g) ?? []).length;
        const close = (fragment.match(/\)/g) ?? []).length;
        if (open === close) continue;
        offenders.push(`${rel(file)}  ${fragment.trim().replace(/\s+/g, " ").slice(0, 90)}`);
      }
    }
    expect(offenders, `括号不平衡的声明：\n${offenders.join("\n")}`).toEqual([]);
  });

  it("不存在冗余的 hex fallback（掩盖真实 token 名写错）", () => {
    const offenders: string[] = [];
    for (const [file, css] of styles) {
      const lines = css.replace(/\r\n/g, "\n").split("\n");
      lines.forEach((line, idx) => {
        for (const m of line.matchAll(/var\(\s*(--[\w-]+)\s*,\s*(#[0-9a-fA-F]{3,8})\b\)/g)) {
          if (!definedProps.has(m[1])) continue; // token 不存在时 fallback 是必要的
          offenders.push(`${rel(file)}:${idx + 1}  var(${m[1]}, ${m[2]})`);
        }
      });
    }
    expect(offenders, `token 已定义，fallback 冗余：\n${offenders.join("\n")}`).toEqual([]);
  });

  it("断点只有 900 / 640 / 560 三档（DESIGN.md §9.1）", () => {
    const offenders: string[] = [];
    for (const [file, css] of styles) {
      const lines = css.replace(/\r\n/g, "\n").split("\n");
      lines.forEach((line, idx) => {
        for (const m of line.matchAll(/\(max-width:\s*(\d+)px\)/g)) {
          const width = Number(m[1]);
          if ([900, 640, 560].includes(width)) continue;
          offenders.push(`${rel(file)}:${idx + 1}  max-width: ${width}px`);
        }
      });
    }
    expect(offenders, `越档断点：\n${offenders.join("\n")}`).toEqual([]);
  });

  it("页面样式不新增 --theme-* 变量真源（真源只在 tokens.css）", () => {
    const offenders: string[] = [];
    for (const [file, css] of styles) {
      if (file.endsWith("tokens.css")) continue;
      const lines = css.replace(/\r\n/g, "\n").split("\n");
      lines.forEach((line, idx) => {
        if (/^\s*--theme-[\w-]+\s*:/.test(line)) offenders.push(`${rel(file)}:${idx + 1}  ${line.trim()}`);
      });
    }
    expect(offenders, `页内重复定义主题变量（双源漂移风险）：\n${offenders.join("\n")}`).toEqual([]);
  });

  it("设计令牌真源与原型同源（DESIGN.md §1.3 双主题唯一性）", () => {
    const tokens = readFileSync(join(srcDir, "styles", "tokens.css"), "utf8");
    const protoVars = readFileSync(join(repoRoot, "prototypes", "styles", "tokens-vars.css"), "utf8");
    // 颜色/间距/圆角等基础档位必须两边一致；只在原型或只在生产端出现的都是漂移。
    const keys = (text: string, pattern: RegExp) =>
      new Set([...text.matchAll(pattern)].map((m) => m[1]));
    const core = /^\s*(--sa-(?:bg|surface|text|muted|accent|line|ok|warn|danger|space-\d|radius-\w+|tap-target|container-max-width)):/gm;
    const webKeys = keys(tokens, core);
    const protoKeys = keys(protoVars, core);
    const onlyProto = [...protoKeys].filter((k) => !webKeys.has(k)).sort();
    const onlyWeb = [...webKeys].filter((k) => !protoKeys.has(k)).sort();
    expect({ onlyProto, onlyWeb }, "生产端与原型的基础令牌必须一致").toEqual({ onlyProto: [], onlyWeb: [] });
  });
});
