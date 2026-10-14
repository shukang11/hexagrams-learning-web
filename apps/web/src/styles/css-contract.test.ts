import { readFileSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import { describe, expect, it } from "bun:test";

/**
 * 生产端 CSS 契约门禁 —— 把 DESIGN.md §1.2 / §2.3 / §3.1 与 apps/web/AGENTS.md 的
 * 样式约定，从「散文规则」固化为机器可校验的断言。
 *
 * 为什么需要它：历史 Astro 站曾发生过三类静默失效，`bun test` 与 `bun run check` 全绿，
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

/** 递归收集源码；跳过测试自身、node_modules 与归档目录。 */
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;
    // 归档目录（pages-archived/ 等）：其中的页面已不生成路由、不进构建产物，
    // 故不属生产端契约管辖。若一并扫描，它们会以**同名类**命中生产页的 DOM 事实
    // （如 .filter-btn 在 /gua 与归档页上都存在，parentOf 是全局类名映射），
    // 产生指向已下线文件的假阳性。
    if (entry.name.endsWith("-archived")) continue;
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
const templateFiles = allFiles.filter((f) => {
  if (![".astro", ".ts", ".tsx"].includes(extname(f)) || f.endsWith(".test.ts")) return false;
  // 脚本通过 querySelector 操纵 legacy 片段内的类名，样式随片段或页级 CSS 提供，不在 TS 里定义。
  if (f.includes("/scripts/") || f.includes("\\scripts\\")) return false;
  if (f.endsWith("markdown.ts") || f.endsWith("remark-inline-note.ts")) return false;
  return true;
});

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

/** next-themes / 变体枚举等：出现在 cn() 比较式里，不是 DOM class。 */
const NON_DOM_CLASS_TOKENS = new Set(["light", "zen-dark", "default", "prompt", "text", "json"]);

/** 从模板/脚本中提取被使用的 class 名。 */
function usedClasses(source: string, file = ""): Set<string> {
  const found = new Set<string>();
  const add = (value: string) => {
    for (const token of value.split(/\s+/)) {
      if (!/^-?[_a-zA-Z][\w-]*$/.test(token)) continue;
      // `foo--${bar}` 插值挖空后的残片，不是真实 class 名
      if (token.endsWith("--")) continue;
      found.add(token);
    }
  };
  const blanked = blankInterpolations(source);
  const isTsx = file.endsWith(".tsx");
  const isShadcnUi = /[/\\]components[/\\]ui[/\\]/.test(file);

  for (const m of blanked.matchAll(/class="([^"]*)"/g)) add(m[1]);
  if (isTsx && !isShadcnUi) {
    for (const m of blanked.matchAll(/className="([^"]*)"/g)) add(m[1]);
    for (const m of blanked.matchAll(/className='([^']*)'/g)) add(m[1]);
    for (const m of blanked.matchAll(/className=\{`([^`]+)`\}/g)) {
      add(m[1].replace(/\$\{[^}]+\}/g, " "));
    }
    for (const m of blanked.matchAll(/className=\{"([^"]+)"\}/g)) add(m[1]);
    for (const m of blanked.matchAll(/className=\{'([^']+)'\}/g)) add(m[1]);
    for (const m of blanked.matchAll(/className=\{cn\(([\s\S]*?)\)\}/g)) {
      const inner = m[1];
      for (const lit of inner.matchAll(/"([^"]+)"/g)) {
        if (!NON_DOM_CLASS_TOKENS.has(lit[1])) add(lit[1]);
      }
      for (const lit of inner.matchAll(/'([^']+)'/g)) {
        if (!NON_DOM_CLASS_TOKENS.has(lit[1])) add(lit[1]);
      }
      for (const lit of inner.matchAll(/`([^`]+)`/g)) {
        add(lit[1].replace(/\$\{[^}]+\}/g, " "));
      }
    }
  }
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
  const used = usedClasses(readFileSync(file, "utf8"), file);
  if (used.size) usedByFile.set(file, used);
}

/**
 * 硬编码颜色的已知豁免：`start.astro` 的三枚铜钱是全站唯一刻意保留的写实拟物，
 * 其金属高光/阴面需要**非语义的明暗阶**（不能被主题翻转），由 owner 裁决保留。
 *
 * 豁免按「文件 + 选择器块」精确登记（不是全局放行）：
 * 铜钱块之外的任何新增硬编码仍会被拦下。
 * 背景：.agents/notes/proposed/2026-09-25-web-style-contract-gap.md（已落地修复第 8 条）。
 *
 * 铜钱样式已从 pages/start.astro 的 <style> 抽到 styles/start-coins.css
 * （见 .agents/notes/implemented/2026-09-27-page-and-style-splits.md），
 * 故登记项随之迁址——**该块再次迁址时必须同步改这里**，否则此豁免静默失效。
 */
const HARDCODED_COLOR_EXEMPT_BLOCKS: { file: string; selector: RegExp }[] = [
  { file: "src/styles/start-coins.css", selector: /\.coin-(?:item|inner|char|hole|face|edge)\b/ },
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

  it("卦象图 .hexagram-figure 不得使用 width:min(100%,…)（flex 列内会坍缩为 0 宽爻段）", () => {
    const paths = [
      join(srcDir, "styles", "hexagram-figure.css"),
      join(srcDir, "styles", "global", "10-hexagram-figure.css"),
    ];
    const offenders: string[] = [];
    for (const p of paths) {
      const css = readFileSync(p, "utf8");
      if (/\.hexagram-figure[\s\S]*?width:\s*min\s*\(\s*100%/m.test(css)) {
        offenders.push(rel(p));
      }
    }
    expect(offenders, offenders.join("\n")).toEqual([]);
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

  it("独立 .css 资产内不得出现 :global()（Astro 不会剥离，产物成为非法选择器）", () => {
    // `:global()` 是 Astro 编译期语法，只在 .astro 的 <style> 块内被剥离并作用域化。
    // 一旦样式被抽到 src/styles/*.css 并用 frontmatter `import` 加载，Astro 视其为
    // 纯全局 CSS 资产，原样透传，产物里出现 `:global(.x){...}`：浏览器无法解析该
    // 伪类，整条规则被静默丢弃。本文件本就是全局作用域，写裸类名即可。
    //
    // 为什么必须机器拦：这类失效在源码层面完全合法（源码是合法 Astro 语法、
    // 类名/token/括号检查全部通过），bun test 与 astro build 全绿，
    // 只有浏览器渲染时才成片失效。2026-09-27 起卦台拆分即因此丢掉 5 条规则，
    // 导致 /start 四个模式的卦象预览爻线全部塌陷（只剩卦名文字）。
    // 同时断言产物：见本文件 css-contract 之外，已用探针实测 Astro 5.17 行为。
    const offenders: string[] = [];
    for (const [file, css] of styles) {
      if (!file.endsWith(".css")) continue; // .astro 的 <style> 块内合法，由 Astro 剥离
      const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
      const lineStarts = lineStartOffsets(noComments);
      for (const m of noComments.matchAll(/:global\s*\(/g)) {
        offenders.push(`${rel(file)}:${lineOf(lineStarts, m.index)}`);
      }
    }
    expect(
      offenders,
      `独立 .css 资产中出现 :global()（应改为裸选择器，否则产物中整条规则被浏览器丢弃）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("吸顶元素不得写死 top 偏移：必须消费 --sa-navbar-height", () => {
    // 吸顶导航高度由内容决定且随视口变（实测：≥901px=71px，≤900px=140px，≤640px=192px）。
    // 任何「吸附在导航下方」的元素（如 /gua/[slug] 的吸顶 TAB）若写死 top 数值，
    // 会在窄屏把元素大半埋进导航里（2026-09-27 实测：写死 57px 时被遮 14/83/135px）。
    // 故一律消费 --sa-navbar-height（真源在 Layout.astro，随断点覆写）。
    //
    // 为什么必须机器拦：这类失效在源码、构建、令牌与类名检查上全部合法，
    // 只有真实浏览器里才看得出来，且只在特定视口宽度下才显形。
    const offenders: string[] = [];
    for (const [file, css] of styles) {
      const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
      const lineStarts = lineStartOffsets(noComments);
      for (const m of noComments.matchAll(/position:\s*sticky\b[^}]*?\btop:\s*(\d+(?:\.\d+)?)px/g)) {
        const px = Number(m[1]);
        if (px === 0) continue; // top:0 即吸附到视口顶，不需要导航高度
        offenders.push(`${rel(file)}:${lineOf(lineStarts, m.index)}  top: ${px}px`);
      }
      // 响应式覆写也是常见漏点：媒体查询里的裸 `top: 60px` 与 sticky 声明不在同一块，
      // 上面的正则抓不到。但只拦「大到可当成导航偏移」的值（≥40px）——
      // CSS 里大量 `top: 1px/2px/4px` 是图标微对齐与描边偏移，全部报会变成假阳性噪声，
      // 反而让人把门禁关掉。
      for (const m of noComments.matchAll(/\btop:\s*(\d+(?:\.\d+)?)px/g)) {
        const px = Number(m[1]);
        if (px < 40) continue;
        const line = lineOf(lineStarts, m.index);
        if (offenders.some((o) => o.includes(`${rel(file)}:${line}`))) continue; // 去重
        offenders.push(`${rel(file)}:${line}  top: ${px}px`);
      }
      // 锚点跳转的避让量同样是「导航高度」的硬编码副本，一并拦下
      for (const m of noComments.matchAll(/scroll-margin-top:\s*(\d+(?:\.\d+)?)px/g)) {
        const line = lineOf(lineStarts, m.index);
        if (!offenders.some((o) => o.includes(`${rel(file)}:${line}`))) {
          offenders.push(`${rel(file)}:${line}  scroll-margin-top: ${m[1]}px`);
        }
      }
    }
    expect(
      offenders,
      `吸顶元素写死了 top 偏移（应改用 var(--sa-navbar-height)，否则窄屏下会被吸顶导航遮挡）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("横向排列的交互项不得改字重/字号：会在中文下变宽并推动邻居", () => {
    // 中文加粗/放大会变宽。在**横向**排列（flex row 且非最后一列）里，
    // 交互态（:hover/:active/.is-*）改 font-weight/font-size 会推动邻居。
    // 实测：/start 等页切换导航项时「64卦速查」宽 81.88→82.86px，
    // 因 .app-nav-links 在剩余空间居中，整组变宽 0.98px 导致全体项左移 0.49px
    // —— 即用户反馈的「切换导航项时左右偏移」。
    //
    // 为何限定横向：已实测验证 WikiTree / WikiToc / sa-stepper 等**纵向**堆叠里的
    // 交互态加粗不会造成任何位移（Δx=Δy=0，且它们本来就不因此变宽），
    // 一并拦下只会产生假阳性噪声——噪声会让门禁被关掉。故只查横向 flex 容器的子级。
    //
    // 父子关系来源：从**构建产物 HTML** 里实际解析，而不是猜 CSS 文本。
    // 因为 `display:flex` 声明在父类上、`font-weight` 声明在子类上的写法里，
    // 二者之间往往没有任何 CSS 关系（如 .theme-toggle-group / .theme-toggle-btn），
    // 单看 CSS 无法判定“谁是谁的子级”；而 HTML 是权威事实。
    const parentOf = new Map<string, string>(); // 子类名 -> 父类名
    const distDir = join(repoRoot, "apps", "web", "dist");
    const htmlFiles: string[] = [];
    const collectHtml = (dir: string): void => {
      let entries: { name: string; isDirectory(): boolean }[];
      try {
        entries = readdirSync(dir, { withFileTypes: true }) as never;
      } catch {
        return; // dist 不存在（未先 build）：本断言退化为只查 CSS 并列关系
      }
      for (const e of entries) {
        const p = join(dir, e.name);
        if (e.isDirectory()) collectHtml(p);
        else if (e.name.endsWith(".html")) htmlFiles.push(p);
      }
    };
    collectHtml(distDir);
    for (const f of htmlFiles) {
      const html = readFileSync(f, "utf8");
      // 极简标签栈：只需拿到「class 为 X 的元素，其最近的带 class 祖先 Y」
      const stack: string[] = [];
      for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g)) {
        const closing = m[1] === "/";
        const tag = m[2].toLowerCase();
        if (["br", "img", "input", "hr", "meta", "link", "source", "path", "use"].includes(tag)) continue;
        if (closing) {
          stack.pop();
          continue;
        }
        const cls = /class="([^"]*)"/.exec(m[3])?.[1] ?? "";
        const parentCls = [...stack].reverse().find((c) => c !== "");
        if (cls && parentCls) {
          for (const child of cls.split(/\s+/)) {
            if (child && !parentOf.has(child)) parentOf.set(child, parentCls);
          }
        }
        stack.push(cls);
      }
    }

    // 已登记豁免：经真实浏览器实测确认**不会**造成位移的情形。
    // 必须逐条附实测依据，不得堆业务类名。
    //
    // 共同原因：这些控件都是**带内边距、有富余空间**的按钮/chip，
    // 加粗虽使文字变宽（如 .filter-chip 56.89→57.84px），但元素自身宽度不变、
    // 邻居 x 也不变（实测 Δx=Δy=Δ宽=0）。
    // 与导航不同（那里 `.app-nav-links a` 是 content-sized 的 inline-flex，
    // 加粗直接改变元素宽度 81.88→82.86px，并因整组居中而推动全体 0.49px），
    // 故这些是真无害，不是漏网。
    const KNOWN_NO_SHIFT: { file: string; selector: string }[] = [
      { file: "src/styles/site-shell.css", selector: ".theme-toggle-btn" }, // 两标签等宽，Δ=0
      // 2026-09-27：/gua 页 <style> 已抽到 styles/gua-index.css（见
      // .agents/notes/implemented/2026-09-27-page-and-style-splits.md），故这三条随之迁址。
      // ⚠️ 该文件再次改名/迁址时必须同步改这里，否则豁免静默失效。
      { file: "src/styles/gua-index.css", selector: ".lens-tab-btn" },
      { file: "src/styles/gua-index.css", selector: ".filter-chip" },
      { file: "src/styles/gua-index.css", selector: ".advanced-toggle-label" }, // 所在 row 的唯一子元素
      { file: "src/styles/gua-index-views.css", selector: ".song-chunk" },
    ];
    const isExempt = (file: string, selector: string): boolean =>
      KNOWN_NO_SHIFT.some((e) => rel(file) === e.file && selector.startsWith(e.selector));

    const offenders: string[] = [];
    for (const [file, css] of styles) {
      const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
      const lineStarts = lineStartOffsets(noComments);

      // 本文件内声明为「横向 flex 容器」的类（未声明 flex-direction: column）
      const rowParents = new Set<string>();
      for (const m of noComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const body = m[2];
        if (!/display:\s*(?:inline-)?flex/.test(body)) continue;
        if (/flex-direction:\s*column/.test(body)) continue;
        for (const raw of m[1].split(",")) {
          const sel = raw.trim();
          if (/^\.[\w-]+$/.test(sel)) rowParents.add(sel.slice(1));
        }
      }

      /**
       * 把选择器末段展开为**候选标识符**列表（从具体到宽泛），用于在 DOM 里定位该元素。
       *
       * 为何要多个候选：CSS 里常写 `.app-nav-links a.active`（裸标签 + 状态类），
       * 而构建产物 HTML 是 `<a class="active" …>`。
       * 于是只能靠状态类 `active` 反查到它的父级 `.app-nav-links`，
       * 所以状态类必须**排在最前**（最具体），而非被过滤掉。
       */
      const ownerCandidates = (selector: string): string[] => {
        const last = selector.split(/\s+/).pop() ?? "";
        const bare = last.replace(/::?[a-z-]+(?:\([^)]*\))?/gi, "");
        const out: string[] = [];
        // 1) 全部类名，原序（含 active/current 这类状态类）
        for (const p of bare.split(".").filter(Boolean)) out.push(p);
        // 2) 标签名
        const tag = bare.match(/^[a-z][\w-]*/i);
        if (tag) out.push(tag[0]);
        return [...new Set(out)];
      };

      /** 该状态选择器挂靠的元素，其祖先链上是否出现横向 flex 容器。 */
      const isInRow = (selector: string): boolean => {
        for (const start of ownerCandidates(selector)) {
          let cur: string | undefined = start;
          const seen = new Set<string>();
          while (cur && !seen.has(cur)) {
            seen.add(cur);
            const par = parentOf.get(cur);
            if (!par) break;
            for (const p of par.split(/\s+/)) if (rowParents.has(p)) return true;
            cur = par.split(/\s+/)[0];
          }
        }
        return false;
      };

      for (const m of noComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        // 选择器可能是逗号列表（`.a:hover, .a.active`），必须逐条判定，
        // 否则“取最后一段”会把第二条粘在第一条尾部而永远匹配不上。
        for (const one of m[1].split(",")) {
          const selector = one.trim();
          if (!selector) continue;
          const body = m[2];
          // 交互态 = 伪类（:hover/:active/…）或状态类。
          // 状态类必须包含**裸名**形式（.active/.current/.selected/.open…）——
          // 只认 `.is-*`/`.has-*` 会漏掉 `.app-nav-links a.active` 这种最普通的写法，
          // 而本次要拦的导航偏移恰恰就是它。
          const isInteractiveState =
            /:(?:hover|active|focus|checked|target|focus-visible|focus-within)\b/.test(selector) ||
            /\.(?:is|has)-[\w-]+/.test(selector) ||
            /\.(?:active|current|selected|open|expanded|highlighted|on|checked|disabled)\b/.test(selector);
          if (!isInteractiveState) continue;
          const decls = [...body.matchAll(/\b(font-weight|font-size)\s*:\s*([^;]+)/g)].map((d) => `${d[1]}: ${d[2].trim()}`);
          if (!decls.length) continue;
          if (!isInRow(selector)) continue;
          if (isExempt(file, selector)) continue;
          offenders.push(`${rel(file)}:${lineOf(lineStarts, m.index)}  ${selector.slice(0, 46)} → ${decls.join("; ")}`);
        }
      }
    }
    expect(
      offenders,
      `横向排列的交互项改变了字重/字号（中文下会变宽并推动邻居，造成切换时位移；请改用颜色/背景/描边，或预留宽度）：\n${offenders.join("\n")}`,
    ).toEqual([]);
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
